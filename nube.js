// nube.js: copia en la nube opcional (Firebase, entrada con Google). Sin configuración o sin entrar, la app es solo local.
// Todo vive en localStorage; aquí se trocea, se compara por huella y se sube o baja lo que haya cambiado.
// usuarios/{uid}/datos/{clave}: { v: texto JSON, h: huella, t: momento }
//   base              fichas, pesos, alimentos y material
//   e.{persona}       entrenos
//   d.{persona}.{mes} comidas, tipos de día y descanso de ese mes
//   ejs               ejercicios propios
//   f.{ejercicio}     sus fotos
'use strict';
const crearNube = ({ config, almacen, leer, aplicar, avisar, cargar, espera = 1500 }) => {
  const SDK = 'https://www.gstatic.com/firebasejs/12.19.0/', META = 'kilo.nube';
  const N = { estado: 'apagada', error: '', correo: '', ultima: null, hay: () => !!(config && config.apiKey) };
  let fb = null, auth = null, bd = null, uid = null, corta = null, remoto = null, reloj = null;
  const vuelo = new Set(), repuesto = {};
  let meta = { uid: null, h: {} };
  try { meta = { ...meta, ...JSON.parse(almacen.getItem(META) || '{}') }; } catch { }
  const guardaMeta = () => { try { almacen.setItem(META, JSON.stringify(meta)); } catch { } };
  const di = (e, err = '') => { N.estado = e; N.error = err; avisar(); };

  /* ---------- Trocear y juntar ---------- */
  const huella = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const deEjemplo = p => /^ej\d$/.test(p.id);
  const partir = d => {
    const r = new Map(), ps = d.perfiles.filter(p => !deEjemplo(p));
    if (!ps.length) return r;
    r.set('base', { material: d.material, alimentos: d.alimentos, perfiles: ps.map(({ diario, dias, entrenos, chk, ...x }) => x) });
    if (d.ejercicios?.length) r.set('ejs', d.ejercicios);
    for (const id in d.fotos || {}) r.set('f.' + id, d.fotos[id]);
    for (const p of ps) {
      if (p.entrenos.length) r.set('e.' + p.id, p.entrenos);
      const pon = (campo, f, v) => { const k = `d.${p.id}.${f.slice(0, 7)}`; if (!r.has(k)) r.set(k, { diario: {}, dias: {} }); (r.get(k)[campo] ||= {})[f] = v; }; // chk solo si hay: así un mes sin descanso apuntado es igual que en la versión anterior
      for (const f of Object.keys(p.diario || {}).sort()) if (p.diario[f].length) pon('diario', f, p.diario[f]);
      for (const f of Object.keys(p.dias || {}).sort()) pon('dias', f, p.dias[f]);
      for (const f of Object.keys(p.chk || {}).sort()) pon('chk', f, p.chk[f]);
    }
    return r;
  };
  const juntar = (partes, d) => {
    const b = partes.get('base'); if (!b) return d;
    const perfiles = b.perfiles.map(p => {
      const q = { ...p, diario: {}, dias: {}, chk: {}, entrenos: partes.get('e.' + p.id) || [] };
      for (const [k, v] of partes) if (k.startsWith(`d.${p.id}.`)) { Object.assign(q.diario, v.diario); Object.assign(q.dias, v.dias); Object.assign(q.chk, v.chk || {}); }
      return q;
    });
    const fotos = {}; for (const [k, v] of partes) if (k.startsWith('f.')) fotos[k.slice(2)] = v;
    return { ...d, ejercicios: partes.get('ejs') || [], fotos, material: b.material, alimentos: b.alimentos, perfiles, activo: perfiles.some(p => p.id === d.activo) ? d.activo : perfiles[0]?.id || null };
  };
  const unir = (r = [], l = [], k = 'id') => { const m = new Map(r.map(x => [x[k], x])); for (const x of l) m.set(x[k], x); return [...m.values()]; };
  // Si los dos lados han cambiado lo mismo a la vez, no se pierde nada: se suman, y en lo que choca manda este móvil
  const mezclar = (k, l, r) => {
    if (k[0] === 'f') return l;
    if (k === 'ejs') return unir(r, l);
    if (k[0] === 'e') return unir(r, l).sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0);
    if (k[0] === 'd') { const o = { diario: {}, dias: {} }; for (const f of [...new Set([...Object.keys(r.diario), ...Object.keys(l.diario)])].sort()) o.diario[f] = unir(r.diario[f], l.diario[f]); const ds = { ...r.dias, ...l.dias }; for (const f of Object.keys(ds).sort()) o.dias[f] = ds[f]; const cs = { ...r.chk, ...l.chk }; for (const f of Object.keys(cs).sort()) (o.chk ||= {})[f] = cs[f]; return o; }
    const rp = new Map(r.perfiles.map(p => [p.id, p]));
    const ps = l.perfiles.map(p => { const q = rp.get(p.id); if (!q) return p; rp.delete(p.id); const g = (q.tm || 0) > (p.tm || 0) ? q : p; return { ...g, sesiones: unir(q.sesiones, p.sesiones), pruebas: [...new Map([...(q.pruebas || []), ...(p.pruebas || [])].map(x => [x.id + x.f, x])).values()], pesos: unir(q.pesos, p.pesos, 'f').sort((a, b) => a.f < b.f ? -1 : 1) }; });
    return { material: l.material, alimentos: unir(r.alimentos, l.alimentos), perfiles: [...ps, ...rp.values()] };
  };

  /* ---------- Casar lo de aquí con lo de la nube ---------- */
  const casar = () => {
    if (!uid || !remoto) return;
    const local = partir(leer()), vacio = !local.size, sube = [], borra = [];
    if (!remoto.size && Object.keys(meta.h).length) { meta = { uid: null, h: {} }; guardaMeta(); salir('La copia en la nube se borró desde otro móvil. Tus datos siguen en este.'); return; }
    let cambia = false;
    // Un móvil con la versión anterior abierta borra lo que no conoce (ejercicios propios, fotos, descanso). Se repone, con tope para no entrar en bucle
    const repone = k => (repuesto[k] = (repuesto[k] || 0) + 1) <= 2, nuevoTipo = k => k === 'ejs' || k.startsWith('f.');
    for (const k of new Set([...remoto.keys(), ...local.keys()])) {
      if (vuelo.has(k)) continue;
      const r = remoto.get(k), l = local.get(k), s = meta.h[k];
      const lt = l === undefined ? null : JSON.stringify(l), lh = lt === null ? null : huella(lt);
      if (r && lh === r.h) { meta.h[k] = r.h; continue; }
      if (r && l !== undefined) {
        if (s === lh) { const v = JSON.parse(r.v); if (k[0] === 'd' && l.chk && !v.chk) { v.chk = l.chk; const t = JSON.stringify(v); if (repone(k)) sube.push([k, t, huella(t)]); } local.set(k, v); meta.h[k] = r.h; cambia = true; }
        else if (s === r.h) sube.push([k, lt, lh]);
        else { const m = mezclar(k, l, JSON.parse(r.v)), t = JSON.stringify(m); local.set(k, m); cambia = true; if (huella(t) === r.h) meta.h[k] = r.h; else sube.push([k, t, huella(t)]); }
      } else if (r) {
        if (!vacio && s === r.h) borra.push(k);
        else { local.set(k, JSON.parse(r.v)); meta.h[k] = r.h; cambia = true; }
      } else if (s && nuevoTipo(k)) { if (repone(k)) sube.push([k, lt, lh]); }
      else if (s) { local.delete(k); delete meta.h[k]; cambia = true; }
      else sube.push([k, lt, lh]);
    }
    guardaMeta();
    if (cambia) aplicar(juntar(local, leer()));
    if (!sube.length && !borra.length) { N.ultima = Date.now(); if (N.estado !== 'al dia') di('al dia'); else avisar(); return; }
    di('subiendo'); subir(sube, borra);
  };
  // Se sube en una transacción: si otro móvil cambió lo mismo entretanto, no se pisa; se baja, se mezcla y se vuelve a subir
  const subir = async (sube, borra) => {
    const yo = uid, col = fb.collection(bd, 'usuarios', yo, 'datos'), todo = [...sube.map(([k, v, h]) => ({ k, v, h })), ...borra.map(k => ({ k, v: null }))];
    const antes = new Map(todo.map(x => [x.k, remoto.get(x.k)?.h ?? null]));
    todo.forEach(x => vuelo.add(x.k));
    try {
      for (let i = 0; i < todo.length; i += 100) {
        const lote = todo.slice(i, i + 100);
        const nuevos = await fb.runTransaction(bd, async t => {
          const hay = await Promise.all(lote.map(x => t.get(fb.doc(col, x.k)))), n = [];
          hay.forEach((d, j) => { const h = d.exists() ? d.data().h : null; if (h !== antes.get(lote[j].k)) n.push([lote[j].k, d.exists() ? d.data() : null]); });
          if (!n.length) for (const x of lote) x.v === null ? t.delete(fb.doc(col, x.k)) : t.set(fb.doc(col, x.k), { v: x.v, h: x.h, t: Date.now() });
          return n;
        });
        if (uid !== yo) return;
        if (nuevos.length) { for (const [k, d] of nuevos) d ? remoto.set(k, d) : remoto.delete(k); break; }
        for (const x of lote) {
          const h = remoto.get(x.k)?.h ?? null, mio = h === antes.get(x.k) || h === x.h;
          if (x.v === null) { if (mio) remoto.delete(x.k); delete meta.h[x.k]; } else { if (mio) remoto.set(x.k, { v: x.v, h: x.h }); meta.h[x.k] = x.h; }
        }
      }
      guardaMeta(); todo.forEach(x => vuelo.delete(x.k)); casar();
    } catch (e) {
      todo.forEach(x => vuelo.delete(x.k)); if (uid !== yo) return;
      di(/unavailable|network|deadline|aborted/.test(e?.code || '') ? 'sin red' : 'fallo', texto(e));
      if (N.estado === 'sin red') { clearTimeout(reloj); reloj = setTimeout(casar, 20000); }
    }
  };

  /* ---------- Entrar y salir ---------- */
  const texto = e => ({
    'auth/unauthorized-domain': 'Falta autorizar este dominio en Firebase: Authentication, Configuración, Dominios autorizados.',
    'auth/operation-not-allowed': 'Falta activar Google en Firebase: Authentication, Método de acceso.',
    'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '',
    'auth/network-request-failed': 'Sin conexión. Se intentará de nuevo cuando vuelva.', 'unavailable': 'Sin conexión. Se intentará de nuevo cuando vuelva.',
    'permission-denied': 'Firebase ha rechazado esta cuenta. Comprueba que las reglas están publicadas y que tu correo está en la lista.'
  })[e?.code] ?? (e?.message || String(e));
  const importa = cargar || (async () => { const [a, b, c] = await Promise.all(['app', 'auth', 'firestore'].map(x => import(`${SDK}firebase-${x}.js`))); return { ...a, ...b, ...c }; });
  const preparar = async () => {
    if (auth) return;
    fb = await importa(); const app = fb.initializeApp(config); auth = fb.getAuth(app); bd = fb.getFirestore(app);
    fb.onAuthStateChanged(auth, u => { if (u) conectar(u); else { desconectar(); if (meta.uid === 'pendiente') { meta.uid = null; guardaMeta(); } if (N.estado !== 'fuera') di('fuera', N.error); } });
  };
  const conectar = u => {
    desconectar(); uid = u.uid; N.correo = u.email || '';
    if (meta.uid !== uid) { meta = { uid, h: {} }; guardaMeta(); }
    di('conectando');
    corta = fb.onSnapshot(fb.collection(bd, 'usuarios', uid, 'datos'), { includeMetadataChanges: true }, s => {
      if (s.metadata.fromCache || s.metadata.hasPendingWrites) return; // solo cuenta lo que confirma el servidor
      remoto = new Map(s.docs.map(d => [d.id, d.data()])); casar();
    }, e => di('fallo', texto(e)));
  };
  const desconectar = () => { corta?.(); corta = null; uid = null; remoto = null; vuelo.clear(); clearTimeout(reloj); };
  const salir = async (motivo = '') => { desconectar(); N.correo = ''; meta = { uid: null, h: {} }; guardaMeta(); di('fuera', motivo); try { await fb.signOut(auth); } catch { } };

  return Object.assign(N, {
    async iniciar() { if (!N.hay()) return; N.estado = 'fuera'; if (!meta.uid) return; di('conectando'); try { await preparar(); } catch { di('sin red'); } }, // sin haber entrado nunca, no se carga nada de Google
    async entrar() {
      di('conectando');
      try {
        await preparar(); const g = new fb.GoogleAuthProvider(); g.setCustomParameters?.({ prompt: 'select_account' });
        try { await fb.signInWithPopup(auth, g); } catch (e) { if (/popup-blocked|operation-not-supported/.test(e?.code || '')) { meta.uid = 'pendiente'; guardaMeta(); return fb.signInWithRedirect(auth, g); } throw e; }
      } catch (e) { di('fuera', texto(e)); }
    },
    salir,
    async borrar() { if (!uid || !remoto) return; const col = fb.collection(bd, 'usuarios', uid, 'datos'), ks = [...remoto.keys()]; const c = corta; corta = null; c?.(); try { for (let i = 0; i < ks.length; i += 100) { const b = fb.writeBatch(bd); ks.slice(i, i + 100).forEach(k => b.delete(fb.doc(col, k))); await b.commit(); } await salir('Copia borrada de la nube. Tus datos siguen en este móvil.'); } catch (e) { di('fallo', texto(e)); } },
    cambio() { if (!uid) return; clearTimeout(reloj); reloj = setTimeout(casar, espera); },
    reintentar() { if (uid) casar(); else if (meta.uid) N.iniciar(); },
    _: { partir, juntar, mezclar, huella }
  });
};
if (typeof module !== 'undefined') module.exports = crearNube;
