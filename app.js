// app.js: pantallas, datos guardados y acciones.
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
  const n0 = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
  const n1 = M1 => Motor.n1(Math.round(M1 * 10) / 10);
  const EN_CLAUDE = !!window.claude || window.top !== window.self;
  const { EJ, CARDIO, G, PLATO } = Datos;
  const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  /* ================= Datos guardados ================= */
  const CLAVE = 'platoypesas.v1';
  let sinGuardar = false;
  const nuevo = () => ({
    v: 1, activo: null, perfiles: [], alimentos: Datos.ALI.map(a => ({ ...a })), enCurso: null,
    material: { barra: 8, mango: 1, discos: { 10: 2, 5: 2, 2.5: 4, 1: 2 }, fijas: [7.5], rusas: [18], gomas: ['Blanda', 'Media', 'Dura'], soportes: false, bici: true }
  });
  const valido = d => d && d.v === 1 && Array.isArray(d.perfiles) && Array.isArray(d.alimentos) && d.material && d.perfiles.every(p => p.id && p.nombre && Array.isArray(p.pesos) && Array.isArray(p.entrenos) && p.diario);
  let db = nuevo();
  try { const t = localStorage.getItem(CLAVE); if (t) { const d = JSON.parse(t); if (valido(d)) db = { ...nuevo(), ...d }; } } catch { sinGuardar = true; }
  const guardar = () => { guardaLocal(); nube.cambio(); };
  const guardaLocal = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); sinGuardar = false; } catch { sinGuardar = true; } };
  const P = () => db.perfiles.find(p => p.id === db.activo) || db.perfiles[0] || null;

  /* ================= Copia en la nube (opcional) ================= */
  const nube = crearNube({
    config: EN_CLAUDE || typeof firebaseConfig === 'undefined' ? null : firebaseConfig, almacen: { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, leer: () => db, cargar: window.KILO_FB,
    aplicar: d => { db = d; guardaLocal(); ui.arcos = null; if (!ui.hoja) { const y = scrollY; pintar(); scrollTo(0, y); } },
    avisar: () => { if (ui.hoja?.t === 'nube') pintaHoja(); }
  });
  addEventListener('online', () => nube.reintentar());
  const NUBE = { fuera: 'Sin activar', conectando: 'Conectando', subiendo: 'Subiendo cambios', 'al dia': 'Al día', 'sin red': 'Sin conexión: se subirá al volver', fallo: 'Hay un problema' };

  /* ================= Estado de pantalla ================= */
  const ui = { tab: 'hoy', fecha: Motor.hoy(), lugar: null, letra: null, hoja: null, arcos: null };
  const ICO = {
    hoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    comida: '<path d="M7 3v7a2.5 2.5 0 0 1-5 0V3M4.500 3v18M19 3c-3 1-4 4-4 8h4m0-8v18"/>',
    entreno: '<path d="M8 12h8M5.500 6v12M8.500 8v8M18.500 6v12M15.500 8v8M2.500 10v4M21.500 10v4"/>',
    progreso: '<path d="M3 20h18M5 16l5-5 4 3 6-8"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.500l5 5L19 7"/>', abajo: '<path d="M6 9l6 6 6-6"/>', izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>',
    ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', cambiar: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>', mas: '<path d="M12 5v14M5 12h14"/>'
  };
  const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fechaTxt = f => { const h = Motor.hoy(); if (f === h) return 'Hoy'; if (f === Motor.mas(h, -1)) return 'Ayer'; if (f === Motor.mas(h, 1)) return 'Mañana'; const d = Motor.aFecha(f); return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };

  let tBrindis;
  const brindis = (t, accion) => {
    $('.brindis')?.remove(); clearTimeout(tBrindis);
    const d = document.createElement('div'); d.className = 'brindis'; d.setAttribute('role', 'status');
    const s = document.createElement('span'); s.textContent = t; d.append(s);
    if (accion) { const b = document.createElement('button'); b.textContent = accion[0]; b.onclick = () => { d.remove(); accion[1](); }; d.append(b); }
    document.body.append(d); tBrindis = setTimeout(() => d.remove(), accion ? 6000 : 3000);
  };

  /* ================= Cálculos con los datos de la persona ================= */
  const tipoDia = (p, f) => p.dias?.[f] || p.semana[Motor.aFecha(f).getDay()] || 'descanso';
  const objetivoDe = (p, f = ui.fecha) => Motor.calcular(p, tipoDia(p, f), f);
  const diarioDe = (p, f) => p.diario[f] || [];
  const sumar = l => l.reduce((s, x) => ({ kcal: s.kcal + x.kcal, p: s.p + x.p, c: s.c + x.c, g: s.g + x.g }), { kcal: 0, p: 0, c: 0, g: 0 });

  // Las comidas que faltan absorben lo que ya se ha comido de más o de menos
  const metasComida = (p, f) => {
    const m = objetivoDe(p, f), base = Motor.reparto(m, tipoDia(p, f)), d = diarioDe(p, f);
    const con = base.map((_, i) => d.filter(x => x.t === i)), hechas = con.map(l => l.length > 0);
    const tot = sumar(d), libre = base.reduce((s, b, i) => hechas[i] ? s : { p: s.p + b.p, c: s.c + b.c, g: s.g + b.g }, { p: 0, c: 0, g: 0 });
    return base.map((b, i) => {
      if (hechas[i] || !d.length) return { ...b, lista: con[i], hecha: hechas[i] };
      const k = q => Motor.lim((m[q] - tot[q]) / (libre[q] || 1), .5, 1.5);
      const r = { ...b, p: b.p * k('p'), c: b.c * k('c'), g: b.g * k('g'), lista: con[i], hecha: false };
      r.kcal = 4 * r.p + 4 * r.c + 9 * r.g; return r;
    });
  };
  const seleccion = (p, n) => {
    const T = PLATO[n], s = p.platos?.[n] || {};
    const v = (h) => T[h].includes(s[h]) ? s[h] : T[h][0];
    const r = { prot: v('prot'), hidr: v('hidr'), grasa: v('grasa') };
    if (r.hidr === r.prot) r.hidr = T.hidr.find(x => x !== r.prot);
    r.extra = T.extra.find(x => x !== r.hidr && x !== r.prot);
    return r;
  };
  const platoDe = (p, meta) => Motor.montarPlato(meta, seleccion(p, meta.n), PLATO[meta.n].fijo.map(([id, g]) => ({ id, g })), G);

  // Qué sesión toca según situación, sitio y objetivo
  const letraToca = p => { const u = p.entrenos.filter(e => /^casa-[ABC]$/.test(e.ses)).pop(); return u ? 'BCA'['ABC'.indexOf(u.ses.slice(-1))] : 'A'; };
  const sesionDe = (p, lugar, letra) => {
    const mat = db.material, g = Motor.gestacion(p), pp = Motor.posparto(p), k = pp && pp.fase < 2;
    if (lugar === 'descanso' || lugar === 'activo') return null;
    const cardio = (b, extra = {}) => ({ tipo: 'cardio', lugar, suave: !!(g || k), titulo: b.n, sub: b.d, bl: b.bl, min: b.bl.reduce((s, x) => s + x.min, 0), ...extra });
    if (g) {
      if (!p.okMedico) return { tipo: 'bloqueo', titulo: 'Falta el visto bueno', texto: 'Antes de entrenar embarazada, confirma con tu matrona o ginecólogo que no tienes ninguna contraindicación. La parte de comida funciona igual.' };
      if (lugar === 'parque') return cardio(Datos.ANDAR, { fig: 'caminar' });
      if (lugar === 'bici') return cardio(Datos.BICI.suave, { fig: 'bici' });
      return { tipo: 'pesas', lugar, ses: 'embarazo-' + g.trim, suave: true, factor: .7, titulo: 'Fuerza en el embarazo', sub: `Trimestre ${g.trim}. Esfuerzo de 5 o 6 sobre 10: siempre pudiendo hablar, sin aguantar la respiración.`, ej: filtra(Datos.EMB[g.trim], mat) };
    }
    if (k) {
      const poco = { ...Datos.ANDAR, n: 'Paseo', d: 'Empieza con 10 minutos y suma cuando te encuentres bien.', bl: [{ t: 'Paseo tranquilo', min: 10, e: 1 }] };
      if (pp.fase === 0) {
        if (lugar === 'parque') return cardio(poco, { fig: 'caminar' });
        if (lugar === 'bici') return { tipo: 'bloqueo', posparto: true, titulo: 'La bici, después de la revisión', texto: 'Hasta la revisión posparto y con 6 semanas cumplidas, la app solo propone respiración, suelo pélvico, movilidad y paseos.' };
        const tope = p.tipoParto === 'cesarea' ? 0 : Math.min(pp.sem, 5);
        return { tipo: 'pesas', lugar, ses: 'posparto-0', suave: true, factor: .3, sinPeso: true, titulo: 'Recuperación posparto', sub: `Semana ${pp.sem} tras el parto. Sin peso y sin dolor.`, ej: Datos.POST[0].filter(id => (EJ[id].pp ?? 99) <= tope), nota: pp.sem >= 6 && !p.okMedico ? 'Cuando pases la revisión posparto, márcalo en tu ficha y se abre la fuerza.' : '' };
      }
      if (lugar === 'parque') return cardio(Datos.ANDAR, { fig: 'caminar' });
      if (lugar === 'bici') return cardio(Datos.BICI.suave, { fig: 'bici' });
      return { tipo: 'pesas', lugar, ses: 'posparto-1', suave: true, factor: .7, titulo: 'Vuelta a la fuerza', sub: `Semana ${pp.sem} tras el parto. Si notas pesadez abajo, escapes o que la barriga se abomba, para y baja un nivel.`, ej: filtra(Datos.POST[1], mat) };
    }
    if (lugar === 'bici') return cardio(Datos.BICI[p.objetivo], { fig: 'bici' });
    if (lugar === 'parque') return { tipo: 'pesas', lugar, ses: 'parque', titulo: 'Carrera y calistenia', sub: 'Ve corriendo suave unos 10 minutos, entrena y vuelve corriendo.', ej: Datos.PARQUE, nota: pp ? 'Vuelve a correr poco a poco, alternando con caminar. Si hay escapes o pesadez en el suelo pélvico, para y consúltalo.' : '' };
    const l = letra || letraToca(p);
    let ids = filtra(Datos.SES[l], mat);
    if (p.lumbar) ids = ids.map(i => i === 'remoBarra' ? 'remoGoma' : i).filter((x, i, a) => a.indexOf(x) === i);
    const bici = { tonificar: 10, perder: 20 }[p.objetivo];
    return { tipo: 'pesas', lugar, ses: 'casa-' + l, letra: l, titulo: 'Sesión ' + l, sub: { A: 'Cuerpo entero: sentadilla, empuje y remo.', B: 'Cuerpo entero: bisagra de cadera, hombro y jalón.', C: 'Cuerpo entero: zancada, pecho alto y brazos.' }[l], ej: ids, nota: bici ? `Al terminar, ${bici} minutos ${mat.bici ? 'de bici' : 'de caminata'} a ritmo de conversación.` : '' };
  };
  const filtra = (ids, mat) => ids.map(s => { const [a, b] = s.split('|'); return b && !mat.soportes ? b : a; }).filter(i => EJ[i].eq !== 'goma' || mat.gomas.length);
  const planEj = (p, s, id) => {
    const ej = EJ[id], modo = s.suave ? 'suave' : p.objetivo;
    const pres = Motor.prescribir(ej, modo, p.nivel);
    const carga = s.sinPeso ? { kg: 0, nota: '' } : Motor.pesoDeHoy(p, s.suave ? { ...ej, tope: Math.min(ej.tope || 99, 15) } : ej, pres, db.material, s.factor || 1);
    return { id, pres, carga, sinPeso: !!s.sinPeso };
  };
  const cargaTxt = (id, c, sinPeso) => {
    const e = EJ[id];
    if (sinPeso || e.eq === 'corporal') return 'Peso corporal';
    if (e.eq === 'goma') return 'Goma ' + String(db.material.gomas[c.goma] || '').toLowerCase();
    return (e.eq === 'par' ? '2 × ' : '') + Motor.n1(c.kg) + ' kg';
  };
  const presTxt = (id, r) => `${r.series} × ${r.min} a ${r.max}${r.unidad === 's' ? ' s' : ''}${EJ[id].lado ? ' por lado' : ''}`;
  const montajeTxt = (id, c) => {
    const e = EJ[id];
    if (!c || c.kg === undefined || ['corporal', 'goma'].includes(e.eq)) return '';
    if (c.rusa) return 'La pesa de ' + Motor.n1(c.kg) + ' kg';
    if (c.fija) return e.eq === 'par' ? 'Las dos mancuernas compactas' : 'Una mancuerna compacta';
    if (!c.lado) return '';
    if (!c.lado.length) return e.eq === 'barra' ? 'La barra sola' : 'El mango solo';
    return `Discos por lado: ${c.lado.map(Motor.n1).join(' + ')}${e.eq === 'par' ? ' en cada una' : ''}`;
  };
  // Dibujo de la barra cargada, vista de frente por un lado
  const COL = { 10: '#1a7a44', 5: '#d8d8d4', 2.5: '#c0202e', 1: '#1d4fb8' };
  const dibujoDiscos = (id, c) => {
    if (!c?.lado) return '';
    let x = 118; const ds = c.lado.map(k => { const h = Math.min(66, 26 + k * 4), w = k >= 5 ? 15 : 11; const s = `<rect x="${x}" y="${36 - h / 2}" width="${w}" height="${h}" rx="2.5" fill="${COL[k] || '#77797e'}" stroke="var(--linea)"/><text x="${x + w / 2}" y="81" text-anchor="middle" font-size="12" fill="currentColor">${Motor.n1(k)}</text>`; x += w + 9; return s; }).join('');
    return `<svg class="discos" viewBox="0 0 250 88" role="img" aria-label="${esc(montajeTxt(id, c))}"><rect x="0" y="33" width="112" height="6" rx="2" fill="var(--gris)"/><rect x="108" y="27" width="7" height="18" rx="2" fill="var(--gris)"/><rect x="113" y="32" width="${Math.max(60, x - 105)}" height="8" rx="2" fill="var(--gris)"/>${ds}</svg>`;
  };

  /* ================= Disco del día ================= */
  const disco = (m, tot, tipo) => {
    const R = [122, 105, 88], col = ['#5d8bff', '#f0505c', '#f6c515'], v = [tot.p / m.p, tot.c / m.c, tot.g / m.g];
    const nuevos = v.map((x, i) => { const L = 2 * Math.PI * R[i]; return L * (1 - Math.min(1, x || 0)); });
    const viejos = ui.arcos || nuevos.map((_, i) => 2 * Math.PI * R[i]); ui.arcos = nuevos;
    const q = m.kcal - tot.kcal;
    return `<button class="discazo" data-a="hoja" data-x="porque" aria-label="${q >= 0 ? `Te quedan ${n0(q)} kilocalorías de ${n0(m.kcal)}` : `Llevas ${n0(-q)} kilocalorías de más`}. Ver de dónde sale"><svg viewBox="0 0 320 320" aria-hidden="true">
<circle cx="160" cy="160" r="158" fill="#1b1b1e"/><circle cx="160" cy="160" r="154" fill="none" stroke="#3a3a40" stroke-width="2"/>
<path id="ar1" d="M22 160a138 138 0 0 1 276 0" fill="none"/><path id="ar2" d="M13 160a147 147 0 0 0 294 0" fill="none"/>
<text fill="#b9bac0" font-family="Fira" font-weight="600" font-size="15" letter-spacing="1"><textPath href="#ar1" startOffset="50%" text-anchor="middle">Objetivo ${n0(m.kcal)} kcal</textPath></text>
<text fill="#b9bac0" font-family="Fira" font-weight="600" font-size="15" letter-spacing="1"><textPath href="#ar2" startOffset="50%" text-anchor="middle">${Motor.TIPOS[tipo].n}</textPath></text>
${R.map((r, i) => { const L = 2 * Math.PI * r; return `<g transform="rotate(-90 160 160)"><circle cx="160" cy="160" r="${r}" fill="none" stroke="#34343a" stroke-width="12"/><circle class="ar" cx="160" cy="160" r="${r}" fill="none" stroke="${col[i]}" stroke-width="12" stroke-linecap="${v[i] > .01 ? 'round' : 'butt'}" stroke-dasharray="${L}" stroke-dashoffset="${viejos[i]}" data-fin="${nuevos[i]}"/></g>`; }).join('')}
<text x="160" y="172" text-anchor="middle" fill="#fff" font-family="Anton" font-size="${Math.abs(q) > 9999 ? 42 : 54}">${n0(Math.abs(q))}</text><text x="160" y="196" text-anchor="middle" fill="#d6d7db" font-family="Fira" font-size="15">${q >= 0 ? 'kcal por comer' : 'kcal de más'}</text></svg></button>`;
  };
  const macros = (m, tot) => `<div class="macros">${[['p', 'Proteína', tot.p, m.p], ['c', 'Hidratos', tot.c, m.c], ['g', 'Grasas', tot.g, m.g]].map(([k, n, a, b]) => `<div class="macro ${k}"><b>${n}</b><span><span class="num v">${n0(a)}</span> <span class="gris">/ ${n0(b)} g</span></span><i style="--w:${Math.min(100, a / b * 100)}%"></i></div>`).join('')}</div>`;

  const barraSup = (p, dcha = '') => `<div class="ancho barra-s"><button class="quien" data-a="hoja" data-x="personas">${esc(p.nombre)}${ico('abajo')}</button><div class="fila">${dcha}<button class="ico" data-a="hoja" data-x="ajustes" aria-label="Ajustes">${ico('ajustes')}</button></div></div>`;

  /* ================= Pantallas ================= */
  const situacionTxt = p => {
    const g = Motor.gestacion(p), pp = Motor.posparto(p);
    if (g) return g.pasada || g.sem >= 40 ? `<div class="aviso"><b>Has llegado a la semana ${g.sem}</b><p>Si ya ha nacido, cambia tu situación a posparto para que se recalcule todo.</p><button class="btn peque" data-a="editar">Cambiar situación</button></div>`
      : `<div class="aviso"><b>Semana ${g.sem}, trimestre ${g.trim}</b><p class="peq">Las calorías ya incluyen el extra del embarazo y no hay déficit. Que tu matrona o ginecólogo revise este plan.</p></div>`;
    if (pp) return `<div class="aviso"><b>Semana ${pp.sem} tras el parto${p.lactancia !== 'no' ? ', con lactancia ' + p.lactancia : ''}</b><p class="peq">${!p.okMedico ? 'Hasta que marques la revisión posparto, solo hay ejercicios de recuperación.' : pp.fase < 2 ? 'Fuerza suave y nada de impacto hasta la semana 12.' : 'Ya puedes hacer las sesiones normales, subiendo poco a poco.'}</p></div>`;
    return '';
  };
  const tarjetaSesion = (p, tipo) => {
    if (db.enCurso && db.enCurso.p === p.id) return `<section class="sec ancho col"><h2>Tienes un entreno a medias</h2><p>${esc(db.enCurso.titulo)}, empezado ${fechaTxt(db.enCurso.f).toLowerCase()}.</p><button class="btn campo lleno" data-a="seguir">Seguir entrenando</button></section>`;
    const hecho = p.entrenos.find(e => e.f === ui.fecha);
    if (hecho) return `<section class="sec ancho col"><h2>Entreno hecho</h2><p>${esc(hecho.titulo)}${hecho.min ? ', ' + pl(hecho.min, 'minuto', 'minutos') : ''}.</p></section>`;
    const s = sesionDe(p, tipo);
    if (!s) return `<section class="sec ancho col"><h2>${tipo === 'activo' ? 'Hoy ya te mueves bastante' : 'Hoy se descansa'}</h2><p class="gris">${tipo === 'activo' ? 'Las calorías cuentan unos 90 minutos de pie o en movimiento.' : 'El músculo crece entre sesiones. La proteína de hoy cuenta igual.'}</p></section>`;
    if (s.tipo === 'bloqueo') return `<section class="sec ancho">${bloqueo(s)}</section>`;
    const f = s.tipo === 'cardio' ? CARDIO[s.fig].fig : EJ[s.ej[1] || s.ej[0]].fig;
    return `<section class="sec ancho"><div class="fila"><div class="crece col"><h2>${esc(s.titulo)}</h2><p class="gris">${s.tipo === 'cardio' ? `${s.min} minutos` : `${s.ej.length} ejercicios`}</p></div><div style="width:120px">${Figuras.quieta(f)}</div></div><button class="btn campo lleno" data-a="irEntreno">Ver el entreno</button></section>`;
  };
  const bloqueo = s => `<div class="col"><h2>${s.titulo}</h2><p>${s.texto}</p>${s.posparto ? '' : '<button class="btn campo lleno" data-a="okMedico">Ya tengo el visto bueno</button>'}</div>`;

  const vistaHoy = p => {
    const tipo = tipoDia(p, ui.fecha), m = objetivoDe(p), tot = sumar(diarioDe(p, ui.fecha)), metas = metasComida(p, ui.fecha);
    const ult = p.pesos[p.pesos.length - 1], viejo = !ult || Motor.dias(ult.f, Motor.hoy()) >= 6;
    return `<div class="heroe"><div class="cab-c">${barraSup(p)}</div><div class="ancho">${disco(m, tot, tipo)}</div></div>
<div class="ancho">${macros(m, tot)}</div>
<section class="sec ancho col"><h3>¿Qué tipo de día es hoy?</h3><div class="tipos">${chipsTipo(p, tipo)}</div>${m.avisos.filter(() => !m.gestacion).map(a => `<p class="peq gris">${a}</p>`).join('')}${situacionTxt(p)}</section>
${tarjetaSesion(p, tipo)}
<section class="sec ancho"><h2>Comidas</h2><div class="lista">${metas.map((x, i) => { const t = sumar(x.lista); return `<button class="lin" data-a="irComida" data-x="${i}"><span class="t"><b>${x.n}</b><small>${x.hecha ? esc(x.lista.map(a => a.n).join(', ')) : 'Sin apuntar'}</small></span><span class="d"><span class="gramos">${x.hecha ? n0(t.kcal) : n0(x.kcal)}</span> <span class="gris">kcal</span></span></button>`; }).join('')}</div></section>
${viejo ? `<section class="sec ancho col"><h2>¿Cuánto pesas hoy?</h2><p class="gris">En ayunas y a la misma hora. Dos o tres veces por semana basta.</p>${cajaPeso()}</section>` : ''}
${sinGuardar ? '<section class="sec ancho"><div class="aviso"><b>Este navegador no está guardando los datos</b><p>Ábrela en Chrome, fuera del modo incógnito.</p></div></section>' : ''}
${!EN_CLAUDE && instalador ? '<section class="sec ancho"><button class="btn sec2 lleno" data-a="instalar">Instalar en el móvil</button></section>' : ''}`;
  };
  const chipsTipo = (p, tipo) => Object.entries(Motor.TIPOS).filter(([k]) => k !== 'bici' || db.material.bici).map(([k, t]) => `<button class="chip" data-a="tipo" data-x="${k}" aria-pressed="${k === tipo}">${t.c}</button>`).join('');
  const cajaPeso = () => `<div class="fila"><span class="unid crece"><input type="text" inputmode="decimal" id="peso-hoy" aria-label="Peso en kilos" placeholder="${Motor.n1(Motor.pesoActual(P()))}"><i>kg</i></span><button class="btn" data-a="pesar">Guardar</button></div>`;

  const vistaComida = p => {
    const m = objetivoDe(p), tot = sumar(diarioDe(p, ui.fecha)), metas = metasComida(p, ui.fecha), q = m.kcal - tot.kcal;
    const ev = m.gestacion ? 'embarazo' : m.lactancia ? 'lactancia' : null;
    return `<div class="cab-c">${barraSup(p)}<div class="ancho" style="padding-bottom:20px"><div class="fila entre"><button class="ico" data-a="dia" data-x="-1" aria-label="Día anterior">${ico('izq')}</button><h1>${fechaTxt(ui.fecha)}</h1><button class="ico" data-a="dia" data-x="1" aria-label="Día siguiente">${ico('der')}</button></div><p style="text-align:center">${q >= 0 ? `Quedan <b>${n0(q)} kcal</b> de ${n0(m.kcal)}` : `<b>${n0(-q)} kcal</b> por encima de ${n0(m.kcal)}`}. ${Motor.TIPOS[tipoDia(p, ui.fecha)].n}.</p></div></div>
<div class="ancho">${macros(m, tot)}
${ev ? `<details class="aviso"><summary>Qué evitar ${ev === 'embarazo' ? 'en el embarazo' : 'con lactancia'}</summary><ul class="pt">${Datos.EVITAR[ev].map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}
${metas.map((x, i) => comida(p, x, i)).join('')}
<section class="sec col"><button class="btn sec2 lleno" data-a="hoja" data-x="alimentos">Vuestros alimentos</button></section></div>`;
  };
  const comida = (p, x, i) => {
    const pl = platoDe(p, x), t = sumar(x.lista);
    const prop = `<div class="lista">${pl.filas.map(f => { const g = G[f.id]; const cant = f.uds ? `${f.uds} ${g.un[f.uds > 1 ? 1 : 0]}` : `${f.g} g`; const dentro = `<span class="t"><b>${g.n}</b>${g.e ? `<small>${g.e}</small>` : ''}</span><span class="gramos">${cant}</span>`; return f.hueco ? `<button class="lin" data-a="opciones" data-x="${i},${f.hueco}" aria-label="${g.n}, ${cant}. Cambiar">${dentro}<span class="cambia">${ico('cambiar')}</span></button>` : `<div class="lin">${dentro}<span class="cambia"></span></div>`; }).join('')}</div>
<p class="nut">${n0(pl.total.kcal)} kcal, P ${n0(pl.total.p)}, H ${n0(pl.total.c)}, G ${n0(pl.total.g)}</p>`;
    return `<section class="comida col" id="comida-${i}"><div class="fila entre"><h2>${x.n}</h2><span class="nut">${x.hecha ? `${n0(t.kcal)} kcal, P ${n0(t.p)}, H ${n0(t.c)}, G ${n0(t.g)}` : `objetivo ${n0(x.kcal)} kcal`}</span></div>
${x.hecha ? `<div class="lista">${x.lista.map(a => `<button class="lin" data-a="editarApunte" data-x="${a.id}"><span class="t"><b>${esc(a.n)}</b><small>${esc(a.q)}</small></span><span class="gramos">${n0(a.kcal)} kcal</span></button>`).join('')}</div><button class="btn sec2 lleno" data-a="anadir" data-x="${i}">Añadir alimento</button><details><summary>Ver el plato propuesto</summary>${prop}</details>`
        : `${prop}<div class="dos"><button class="btn campo" data-a="apuntarPlato" data-x="${i}">Apuntar plato</button><button class="btn sec2" data-a="anadir" data-x="${i}">Otra cosa</button></div>`}</section>`;
  };

  const vistaEntreno = p => {
    const tipoHoy = tipoDia(p, Motor.hoy()), lugar = ui.lugar || (['casa', 'parque', 'bici'].includes(tipoHoy) ? tipoHoy : 'casa');
    const s = sesionDe(p, lugar, ui.letra), normal = s.letra;
    const nuevoEsp = Motor.gestacion(p) || Motor.posparto(p);
    let cuerpo = '';
    if (s.tipo === 'bloqueo') cuerpo = `<section class="sec">${bloqueo(s)}</section>`;
    else if (s.tipo === 'cardio') cuerpo = `<section class="sec col"><h2>${s.titulo}, ${s.min} minutos</h2><p>${s.sub}</p>${bloques(s.bl, -1)}<div class="lista">${agrupa(s.bl).map(b => `<div class="lin"><span class="t"><b>${b.t}</b></span><span class="gramos">${b.x}</span></div>`).join('')}</div><button class="btn campo lleno" data-a="empezar">Empezar</button></section>`;
    else cuerpo = `<section class="sec col">${normal ? `<div class="chips">${['A', 'B', 'C'].map(l => `<button class="chip" data-a="letra" data-x="${l}" aria-pressed="${l === s.letra}">Sesión ${l}</button>`).join('')}</div>` : `<h2>${s.titulo}</h2>`}<p>${s.sub}${normal && s.letra === letraToca(p) ? ' Es la que toca hoy.' : ''}</p>
${p.lumbar && !s.suave ? `<details class="aviso"><summary>Antes: activación lumbar, 8 minutos</summary><div class="lista">${Datos.LUMBAR.map(([id, r]) => `<button class="lin ejer" data-a="ficha" data-x="${id}"><span class="mini" style="background:none">${Figuras.quieta(EJ[id].fig)}</span><span class="t"><b>${EJ[id].n}</b><small>${r}, dos vueltas</small></span></button>`).join('')}</div></details>` : ''}
<div class="lista">${s.ej.map(id => { const e = planEj(p, s, id); return `<button class="lin ejer" data-a="ficha" data-x="${id}"><span class="mini">${Figuras.quieta(EJ[id].fig)}</span><span class="t"><b>${EJ[id].n}</b><small>${presTxt(id, e.pres)}</small></span><span class="gramos">${cargaTxt(id, e.carga, s.sinPeso)}</span></button>`; }).join('')}</div>
${s.nota ? `<p class="aviso">${s.nota}</p>` : ''}<button class="btn campo lleno" data-a="empezar">Empezar</button></section>`;
    return `<div class="cab-c">${barraSup(p)}<div class="ancho" style="padding-bottom:22px"><h1>Entreno</h1><p>${nuevoEsp ? 'Adaptado a tu situación' : `Objetivo: ${Motor.OBJ[p.objetivo].n.toLowerCase()}`}</p></div></div>
<div class="ancho" style="padding-top:18px">${db.enCurso && db.enCurso.p === p.id ? `<div class="aviso" style="margin-bottom:18px"><b>Tienes un entreno a medias</b><button class="btn lleno" data-a="seguir">Seguir entrenando</button></div>` : ''}<div class="chips">${['casa', 'parque', 'bici'].filter(k => k !== 'bici' || db.material.bici).map(k => `<button class="chip" data-a="lugar" data-x="${k}" aria-pressed="${k === lugar}">${Motor.TIPOS[k].c}</button>`).join('')}</div>
${cuerpo}
${s.suave || s.tipo === 'bloqueo' ? `<section class="sec"><h3>Para y llama a tu matrona o a urgencias si notas</h3><ul class="pt" style="margin-top:10px">${Datos.PARAR.map(x => `<li>${x}</li>`).join('')}</ul></section>` : ''}</div>`;
  };
  const agrupa = bl => { const r = []; for (let i = 0; i < bl.length; i++) { let n = 1; if (bl[i + 1]) while (bl[i + n * 2] && bl[i + n * 2].t === bl[i].t && bl[i + n * 2 + 1]?.t === bl[i + 1].t) n++; if (n > 1) { r.push({ t: `${n} veces: ${bl[i].t.toLowerCase()} y ${bl[i + 1].t.toLowerCase()}`, x: `${bl[i].min} + ${bl[i + 1].min} min` }); i += n * 2 - 1; } else r.push({ t: bl[i].t, x: bl[i].min + ' min' }); } return r; };
  const bloques = (bl, act) => `<div class="bloques" aria-hidden="true">${bl.map((b, i) => `<i class="${i < act ? 'h' : i === act || act < 0 && b.e === 3 ? 'a' : ''}" style="flex:${b.min};height:${b.e * 33}%"></i>`).join('')}</div>`;

  const vistaProgreso = p => {
    const c = Motor.correccion(p), t = Motor.tendencia(p.pesos), g = Motor.gestacion(p), ult = p.pesos[p.pesos.length - 1];
    const sem = [...Array(8)].map((_, i) => { const d = Motor.aFecha(Motor.hoy()); const lun = Motor.mas(Motor.hoy(), -((d.getDay() + 6) % 7) - 7 * (7 - i)); return { lun, n: new Set(p.entrenos.filter(e => e.f >= lun && e.f < Motor.mas(lun, 7)).map(e => e.f)).size }; });
    const mx = Math.max(3, ...sem.map(s => s.n));
    const marcas = Object.keys(EJ).map(id => { const h = Motor.historial(p, id, false, true); if (!h.length || ['corporal', 'goma'].includes(EJ[id].eq) && !h.some(x => x.series.some(s => s.r))) return null; const top = s => Math.max(...s.series.map(x => x.kg || 0)), reps = s => Math.max(...s.series.map(x => x.r)); const u = h[h.length - 1], a = h[0]; return { id, n: h.length, u: EJ[id].eq === 'corporal' || EJ[id].eq === 'goma' ? `${reps(u)} ${EJ[id].seg ? 's' : 'reps'}` : `${Motor.n1(top(u))} kg × ${reps(u)}`, a: h.length < 2 ? 'primera vez' : EJ[id].eq === 'corporal' || EJ[id].eq === 'goma' ? `empezaste con ${reps(a)}` : `empezaste con ${Motor.n1(top(a))} kg` }; }).filter(Boolean);
    const msg = {
      embarazo: 'En el embarazo la app no corrige calorías por la báscula. La ganancia de peso la valora tu matrona en cada control.',
      faltan: 'Con cuatro pesajes repartidos en dos semanas, la app compara tu ritmo real con el previsto y ajusta las calorías. La fórmula acierta de media, no contigo en concreto.',
      posparto: 'Las primeras 8 semanas tras el parto el peso baja solo. No se tocan las calorías.',
      espera: `Ya se ajustaron hace poco. Se revisa otra vez en ${c.dias} días.`,
      bien: 'Vas al ritmo previsto. No hay que tocar nada.'
    }[c.estado];
    return `<div class="cab-c">${barraSup(p)}<div class="ancho" style="padding-bottom:22px"><h1>${ult ? Motor.n1(ult.kg) + ' kg' : 'Progreso'}</h1><p>${t ? `${t.kgSem >= 0 ? 'Subes' : 'Bajas'} ${Motor.n1(Math.abs(t.kgSem))} kg por semana, media de las últimas cuatro` : ult ? `Último pesaje: ${fechaTxt(ult.f).toLowerCase()}` : ''}</p></div></div>
<div class="ancho"><section class="sec col" style="border:0">${grafica(p)}${cajaPeso()}</section>
<section class="sec col"><h2>Ajuste de calorías</h2>${c.estado === 'cambiar' ? `<p>${c.por} Propuesta: <b>${c.k > 0 ? '+' : '−'}${Math.abs(c.k)} kcal al día</b>.</p><button class="btn campo lleno" data-a="corregir" data-x="${c.k}">Aplicar el cambio</button>` : `<p>${msg}</p>`}${p.ajuste ? `<p class="gris peq">Corrección acumulada: ${p.ajuste > 0 ? '+' : '−'}${Math.abs(p.ajuste)} kcal. <button class="enlace" data-a="quitarAjuste">Quitarla</button></p>` : ''}</section>
<section class="sec col"><h2>Días de entreno por semana</h2><div class="semanas">${sem.map((s, i) => `<div><b>${s.n || ''}</b><i style="height:${s.n / mx * 70}px"></i><span>${i === 7 ? 'esta' : Motor.aFecha(s.lun).getDate() + '/' + (Motor.aFecha(s.lun).getMonth() + 1)}</span></div>`).join('')}</div></section>
<section class="sec"><h2>Marcas</h2>${marcas.length ? `<div class="lista">${marcas.map(x => `<div class="lin"><span class="t"><b>${EJ[x.id].n}</b><small>${x.a}</small></span><span class="gramos">${x.u}</span></div>`).join('')}</div>` : '<p class="gris" style="margin-top:8px">Cuando guardes tu primer entreno, aquí verás cuánto has subido en cada ejercicio.</p>'}</section>
${p.entrenos.length ? `<section class="sec"><h2>Últimos entrenos</h2><div class="lista">${p.entrenos.slice(-8).reverse().map(e => `<button class="lin" data-a="verEntreno" data-x="${e.id}"><span class="t"><b>${esc(e.titulo)}</b><small>${fechaTxt(e.f)}</small></span><span class="gris">${e.min || '?'} min</span></button>`).join('')}</div></section>` : ''}</div>`;
  };
  const grafica = p => {
    const d = p.pesos.slice(-40); if (d.length < 2) return '<p class="gris">Apunta tu peso dos o tres veces por semana y aquí verás la línea.</p>';
    const W = 340, H = 190, x0 = 34, f0 = d[0].f, T = Math.max(1, Motor.dias(f0, d[d.length - 1].f));
    let a = Math.min(...d.map(x => x.kg)), b = Math.max(...d.map(x => x.kg)); const me = Math.max(.5, (b - a) * .15); a -= me; b += me;
    const X = f => x0 + Motor.dias(f0, f) / T * (W - x0 - 8), Y = k => 12 + (b - k) / (b - a) * (H - 40);
    const med = d.map((x, i) => { const v = d.slice(Math.max(0, i - 3), i + 1); return [X(x.f), Y(v.reduce((s, y) => s + y.kg, 0) / v.length)]; });
    const paso = [.2, .5, 1, 2, 5, 10].find(s => (b - a) / s <= 4.5) || 10, ticks = []; for (let k = Math.ceil(a / paso) * paso; k <= b; k += paso) ticks.push(Math.round(k * 10) / 10);
    const corta = f => { const z = Motor.aFecha(f); return z.getDate() + '/' + (z.getMonth() + 1); };
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Peso, de ${Motor.n1(d[0].kg)} a ${Motor.n1(d[d.length - 1].kg)} kilos">${ticks.map(k => `<path d="M${x0} ${Y(k)}H${W}" stroke="var(--linea)"/><text x="0" y="${Y(k) + 4}">${Motor.n1(k)}</text>`).join('')}${d.map(x => `<circle cx="${X(x.f)}" cy="${Y(x.kg)}" r="3" fill="var(--gris)"/>`).join('')}<polyline points="${med.map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--p)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><text x="${x0}" y="${H - 4}">${corta(f0)}</text><text x="${W}" y="${H - 4}" text-anchor="end">${corta(d[d.length - 1].f)}</text></svg><p class="peq gris">Puntos: pesajes. Línea: media de los últimos cuatro.</p>`;
  };

  /* ================= Hojas ================= */
  const cabeza = t => `<header><h2>${t}</h2><button class="ico" data-a="cerrar" aria-label="Cerrar">${ico('x')}</button></header>`;
  const op = (a, x, on, t, s = '') => `<button type="button" class="op" data-a="${a}" data-x="${x}" aria-pressed="${!!on}"><span class="punto"></span><span class="t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
  const campo = (k, lab, v, u = '', ay = '', ph = '') => `<label class="lab"><span>${lab}</span><span class="unid"><input type="text" inputmode="${u || /^(kcal|p|c|g|base)$/.test(k) ? 'decimal' : 'text'}" id="f-${k}" data-b="${k}" value="${esc(v ?? '')}" placeholder="${esc(ph)}" autocomplete="off">${u ? `<i>${u}</i>` : ''}</span>${ay ? `<span class="ayuda">${ay}</span>` : ''}</label>`;
  const fechaC = (k, lab, v, ay = '') => `<label class="lab"><span>${lab}</span><input type="date" id="f-${k}" data-b="${k}" value="${esc(v ?? '')}">${ay ? `<span class="ayuda">${ay}</span>` : ''}</label>`;

  const HOJAS = {
    porque: h => {
      const p = P(), m = objetivoDe(p);
      return cabeza('De dónde sale tu número') + `<div class="lista">${m.pasos.map(x => `<div class="lin"><span class="t"><b>${x.t}</b><small>${x.d}</small></span><span class="gramos">${x.k >= 0 ? '' : '−'}${n0(Math.abs(x.k))}</span></div>`).join('')}<div class="lin"><span class="t"><b>Objetivo de hoy</b></span><span class="num" style="font-size:26px">${n0(m.kcal)} kcal</span></div></div>
<div class="grupo"><h3>Cómo se reparten</h3><p>Proteína: ${Motor.n1(Math.round(m.g_kg * 10) / 10)} g por kg de peso, ${m.p} g. Es lo que protege o construye músculo.</p><p>Grasas: ${m.g} g, en torno al ${Math.round(m.g * 9 / m.kcal * 100)} % de las calorías.</p><p>Hidratos: el resto, ${m.c} g. Son la gasolina, por eso suben los días de entreno.</p></div>
<div class="grupo"><h3>Hasta dónde fiarse</h3><p>Mifflin-St Jeor estima el gasto en reposo por peso, altura, edad y sexo. No sabe cuánto músculo tienes y puede fallar un 10 % o más en una persona concreta. Por eso la pestaña Progreso corrige el número con tu peso real.</p><button class="enlace" data-a="hoja" data-x="fuentes">Ver las fuentes</button></div>`;
    },
    fuentes: () => cabeza('Fuentes') + `<ul class="pt">${[
      ['Mifflin y St Jeor, 1990: fórmula del gasto en reposo', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
      ['EFSA, 2013: energía extra en embarazo (70, 260 y 500 kcal) y lactancia (500 kcal)', 'https://www.efsa.europa.eu/en/press/news/130110'],
      ['EFSA, 2012: proteína en adultos, embarazo y lactancia', 'https://www.efsa.europa.eu/en/press/news/120209'],
      ['AESAN: consejos de alimentación en el embarazo', 'https://www.aesan.gob.es/AECOSAN/web/para_el_consumidor/ampliacion/Consejos_Embarazo.htm'],
      ['ACOG, opinión 804: ejercicio en embarazo y posparto', 'https://pubmed.ncbi.nlm.nih.gov/33481513/'],
      ['Royal United Hospitals (NHS): vuelta al ejercicio y a correr tras el parto', 'https://www.ruh.nhs.uk/patients/patient_information/PHY047_Return_to_running.pdf'],
      ['Academy of Nutrition and Dietetics: perder peso con lactancia', 'https://eatright.org/health/pregnancy/breast-feeding/losing-weight-while-breastfeeding']
    ].map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul><div class="grupo"><p>Son estimaciones propias de la app: el gasto de cada sesión, las 250 kcal de la lactancia mixta, los pesos de partida y el reparto entre comidas.</p><p>La app orienta. No sustituye a tu matrona, tu médico o un dietista.</p></div>`,
    personas: () => cabeza('¿Quién eres?') + `<div class="ops">${db.perfiles.map(p => `<button class="op" data-a="persona" data-x="${p.id}" aria-pressed="${p.id === db.activo}"><span class="muestra" data-color="${p.color}"></span><span class="t"><b>${esc(p.nombre)}</b><small>${Motor.gestacion(p) ? 'Embarazo' : Motor.posparto(p) ? 'Posparto' : Motor.OBJ[p.objetivo].n}</small></span></button>`).join('')}</div><div class="grupo"><button class="btn lleno" data-a="editar">Editar la ficha de ${esc(P().nombre)}</button><button class="btn sec2 lleno" data-a="nueva">Añadir persona</button></div>`,
    ajustes: () => cabeza('Ajustes') + `<div class="lista">${[['editar', '', 'Tu ficha', 'Peso, altura, situación, objetivo y semana'], ['hoja', 'material', 'Material de casa', `${Motor.n1(Math.max(...Motor.cargas(db.material, 'barra').map(x => x.kg)))} kg como máximo en la barra`], ['hoja', 'alimentos', 'Vuestros alimentos', `${db.alimentos.length} guardados`], ...(nube.hay() ? [['hoja', 'nube', 'Copia en la nube', NUBE[nube.estado]]] : []), ['hoja', 'copia', 'Copia de seguridad', nube.correo ? 'Descargar o recuperar un archivo' : 'Los datos solo están en este móvil'], ['hoja', 'fuentes', 'Fuentes', 'De dónde salen los números']].map(([a, x, t, s]) => `<button class="lin" data-a="${a}" data-x="${x}"><span class="t"><b>${t}</b><small>${s}</small></span><span class="cambia">${ico('der')}</span></button>`).join('')}</div>${EN_CLAUDE ? '<p class="aviso">Esto es la vista previa. Los datos que metas aquí no pasan a la app instalada, salvo que los copies desde Copia de seguridad.</p>' : instalador ? '<button class="btn lleno" data-a="instalar">Instalar en el móvil</button>' : ''}`,
    ficha: h => { const e = EJ[h.id]; return cabeza(e.n) + `<div class="escena" data-anima="${h.id}"></div><div class="grupo"><p class="gris">${e.mus}</p><ol class="pt">${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol><p class="aviso">${e.ojo}</p><a class="enlace" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n + ' técnica correcta')}" target="_blank" rel="noopener">Buscar vídeos de este ejercicio</a></div>`; },
    opciones: h => { const p = P(), n = Motor.COMIDAS[h.i], s = seleccion(p, n), otro = { prot: s.hidr, hidr: s.prot }[h.hueco]; return cabeza({ prot: 'Proteína', hidr: 'Hidrato', grasa: 'Grasa' }[h.hueco] + ' de ' + n.toLowerCase()) + `<div class="ops">${PLATO[n][h.hueco].filter(x => x !== otro).map(x => op('elegir', `${h.i},${h.hueco},${x}`, x === s[h.hueco], G[x].n, G[x].e)).join('')}</div>`; },
    anadir: h => cabeza('Añadir a ' + Motor.COMIDAS[h.i].toLowerCase()) + `<input type="text" id="buscar" placeholder="Busca un alimento" autocomplete="off" aria-label="Buscar alimento" value="${esc(h.q || '')}"><div class="lista" id="res">${resultados(h.q || '', 'cantidad')}</div><div class="pie"><button class="btn sec2 lleno" data-a="crearAli">Crear alimento nuevo</button></div>`,
    alimentos: h => cabeza('Vuestros alimentos') + `<input type="text" id="buscar" placeholder="Busca un alimento" autocomplete="off" aria-label="Buscar alimento" value="${esc(h.q || '')}"><p class="peq gris" style="margin-top:10px">Los que vienen de serie son valores genéricos. Tócalos para poner los de tu etiqueta.</p><div class="lista" id="res">${resultados(h.q || '', 'editarAli')}</div><div class="pie"><button class="btn lleno" data-a="crearAli">Crear alimento nuevo</button></div>`,
    cantidad: h => { const a = db.alimentos.find(x => x.id === h.id); const q = h.cant ?? a.por; return cabeza(esc(a.n)) + `<div class="grupo"><label class="lab"><span>Cantidad</span><span class="unid"><input type="text" inputmode="decimal" id="cant" value="${Motor.n1(q)}"><i>${a.u}</i></span></label><div class="chips">${[.5, 1, 1.5, 2].map(k => `<button class="chip" data-a="racion" data-x="${a.por * k}">${k === 1 ? '1 ración' : `${Motor.n1(k)} raciones`}</button>`).join('')}</div><p id="calc">${calcTxt(a, q)}</p></div><div class="pie"><button class="btn campo lleno" data-a="apuntar" data-x="${a.id}">Apuntar en ${Motor.COMIDAS[h.i].toLowerCase()}</button></div>`; },
    apunte: h => { const x = diarioDe(P(), ui.fecha).find(y => y.id === h.id); return cabeza(esc(x.n)) + `<p>${esc(x.q)}: ${n0(x.kcal)} kcal, ${n1(x.p)} g de proteína, ${n1(x.c)} g de hidratos y ${n1(x.g)} g de grasa.</p><div class="pie"><button class="btn peligro lleno" data-a="borrarApunte" data-x="${x.id}">Quitar del día</button></div>`; },
    ali: h => { const b = h.b; return cabeza(h.id ? 'Editar alimento' : 'Alimento nuevo') + `<div class="grupo">${campo('n', 'Nombre', b.n, '', '', 'Kéfir Carrefour')}<div class="dos">${campo('base', 'Valores para', b.base, b.u)}<div class="chips">${['g', 'ml'].map(u => `<button class="chip" data-a="unidad" data-x="${u}" aria-pressed="${b.u === u}">${u}</button>`).join('')}</div></div><div class="dos">${campo('kcal', 'Calorías', b.kcal, 'kcal')}${campo('p', 'Proteína', b.p, 'g')}${campo('c', 'Hidratos', b.c, 'g')}${campo('g', 'Grasas', b.g, 'g')}</div>${campo('por', 'Tu ración habitual', b.por, b.u)}<div id="revisa">${revisaTxt(b)}</div></div><div class="pie"><button class="btn lleno" data-a="guardarAli">Guardar alimento</button>${h.id ? '<button class="btn peligro lleno" data-a="borrarAli">Borrar alimento</button>' : ''}</div>`; },
    material: h => { const b = h.b, f = matDe(b), L = (e, k) => Motor.cargas(f, e, k).map(x => Motor.n1(x.kg)); const ba = L('barra'), un = L('una', true); return cabeza('Material de casa') + `<div class="grupo"><div class="dos">${campo('barra', 'Barra vacía', b.barra, 'kg')}${campo('mango', 'Mango de mancuerna', b.mango, 'kg')}</div><h3>¿Cuántos discos tenéis de cada peso?</h3><div class="dos">${[['d10', 'De 10 kg'], ['d5', 'De 5 kg'], ['d25', 'De 2,5 kg'], ['d2', 'De 2 kg'], ['d125', 'De 1,25 kg'], ['d1', 'De 1 kg']].map(([k, t]) => campo(k, t, b[k], 'uds.')).join('')}</div>${campo('fijas', 'Parejas de mancuernas fijas', b.fijas, '', 'Separa los pesos con espacios', '7,5')}${campo('rusas', 'Pesas sueltas', b.rusas, '', 'Kettlebell o pesa de peso muerto', '18')}${campo('gomas', 'Gomas, de blanda a dura', b.gomas, '', 'Separa los nombres con comas')}</div>
<div class="grupo">${op('mat', 'soportes', b.soportes, 'Tenemos soportes para la barra', 'Activa la sentadilla con barra y el press de banca')}${op('mat', 'bici', b.bici, 'Tenemos bici estática')}</div>
<div class="grupo"><h3>Lo que se puede montar</h3><p>Barra: de ${ba[0]} a ${ba[ba.length - 1]} kg.</p><p>Dos mancuernas iguales: ${L('par').join(', ')} kg cada una.</p><p>Una sola mancuerna: hasta ${un[un.length - 1]} kg, si los discos caben en el mango.</p></div><div class="pie"><button class="btn lleno" data-a="guardarMat">Guardar material</button></div>`; },
    nube: () => {
      const e = nube.estado, dentro = nube.correo && e !== 'fuera';
      return cabeza('Copia en la nube') + (dentro ? `<div class="grupo"><h3>${NUBE[e]}</h3><p>${esc(nube.correo)}${e === 'al dia' ? `, comprobado a las ${new Date(nube.ultima).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : ''}</p>${nube.error ? `<p class="aviso">${esc(nube.error)}</p>` : ''}<p class="gris">Si entras con esta cuenta en otro móvil, aparece todo tal como está aquí.</p></div><div class="grupo"><button class="btn sec2 lleno" data-a="nubeSalir">Cerrar sesión en este móvil</button><button class="btn peligro lleno" data-a="nubeBorrar">Borrar la copia de la nube</button></div>`
        : `<div class="grupo"><p>Con tu cuenta de Google, tus datos se guardan también fuera del móvil. Así no se pierden si lo cambias, y puedes usar la app en dos dispositivos.</p><p class="aviso">Se suben tu ficha (peso, embarazo o lactancia si los has puesto), las comidas y los entrenos. Nadie más los ve desde la app, pero quien creó el proyecto de Firebase sí puede verlos desde su consola.</p>${nube.error ? `<p class="aviso"><b>No se ha podido entrar.</b> ${esc(nube.error)}</p>` : ''}</div><div class="pie"><button class="btn campo lleno" data-a="nubeEntrar" ${e === 'conectando' ? 'disabled' : ''}>${e === 'conectando' ? 'Conectando' : 'Entrar con Google'}</button></div>`);
    },
    copia: () => cabeza('Copia de seguridad') + `<div class="grupo"><p>${nube.correo ? 'Ya tienes copia en la nube. Este archivo es una segunda red.' : 'Todo se guarda solo en este móvil. Si borras los datos de Chrome o cambias de teléfono, se pierde. Haz una copia de vez en cuando.'}</p>${EN_CLAUDE ? '' : '<button class="btn lleno" data-a="descargar">Descargar copia</button>'}<button class="btn ${EN_CLAUDE ? '' : 'sec2'} lleno" data-a="copiar">Copiar como texto</button></div><div class="grupo"><h3>Recuperar una copia</h3><p>Sustituye todo lo que hay ahora.</p><label class="btn sec2 lleno" for="arch">Elegir archivo</label><input type="file" id="arch" accept=".json,application/json" hidden><textarea id="pega" placeholder="O pega aquí el texto de la copia" aria-label="Texto de la copia"></textarea><button class="btn sec2 lleno" data-a="pegar">Recuperar desde el texto</button></div>`,
    confirma: h => cabeza(h.tit) + `<p>${h.d}</p><div class="pie"><button class="btn peligro lleno" data-a="siConfirma">${h.si}</button><button class="btn sec2 lleno" data-a="cerrar">Cancelar</button></div>`,
    entreno: h => { const e = P().entrenos.find(x => x.id === h.id); return cabeza(esc(e.titulo)) + `<p class="gris">${fechaTxt(e.f)}, ${e.min || '?'} minutos</p><div class="lista">${Object.entries(e.ej || {}).map(([id, s]) => `<div class="lin"><span class="t"><b>${EJ[id].n}</b><small>${s.map(x => (x.kg ? Motor.n1(x.kg) + ' kg × ' : '') + x.r).join(', ')}</small></span></div>`).join('')}</div><div class="pie"><button class="btn peligro lleno" data-a="borrarEntreno" data-x="${e.id}">Borrar este entreno</button></div>`; },
    persona: h => fichaPersona(h),
    entrenar: h => pantallaEntreno(h)
  };

  const resultados = (q, a) => {
    const l = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), k = l(q).split(/\s+/).filter(Boolean), us = P()?.usos || {};
    const r = db.alimentos.filter(x => k.every(w => l(x.n).includes(w))).sort((x, y) => (us[y.id] || 0) - (us[x.id] || 0) || x.n.localeCompare(y.n, 'es'));
    return r.length ? r.map(x => `<button class="lin" data-a="${a}" data-x="${x.id}"><span class="t"><b>${esc(x.n)}</b><small>Por 100 ${x.u}: ${n0(x.kcal)} kcal, P ${n1(x.p)}, H ${n1(x.c)}, G ${n1(x.g)}</small></span></button>`).join('') : `<p style="padding-block:18px">No está en la lista. Créalo con los datos de la etiqueta.</p>`;
  };
  const calcTxt = (a, q) => { const k = (q || 0) / 100; return `<b>${n0(a.kcal * k)} kcal</b>, ${n1(a.p * k)} g de proteína, ${n1(a.c * k)} g de hidratos, ${n1(a.g * k)} g de grasa`; };
  const revisaTxt = b => {
    const v = { kcal: num(b.kcal), p: num(b.p), c: num(b.c), g: num(b.g) };
    if (Object.values(v).some(Number.isNaN)) return '<p class="peq gris">Cuando rellenes los cuatro datos, la app comprueba que las calorías cuadran con los macros.</p>';
    const r = Motor.comprobar(v);
    if (r.ok) return '<p class="peq" style="color:var(--ok)"><b>Cuadra.</b> Las calorías y los macros encajan.</p>';
    if (r.tipo === 'coma') return `<div class="aviso"><b>Parece que falta una coma</b><p>Con esos macros saldrían ${n0(r.est)} kcal, no ${n0(v.kcal)}. Encaja con proteína ${n1(r.arreglo.p)}, hidratos ${n1(r.arreglo.c)} y grasas ${n1(r.arreglo.g)}.</p><button class="btn peque" data-a="arreglar" data-x="${[r.arreglo.kcal, r.arreglo.p, r.arreglo.c, r.arreglo.g].join()}">Usar esos valores</button></div>`;
    if (r.tipo === 'kj') return `<div class="aviso"><b>Eso parecen kilojulios</b><p>En kilocalorías serían ${n0(r.est)}.</p><button class="btn peque" data-a="arreglar" data-x="${[r.arreglo.kcal, v.p, v.c, v.g].join()}">Usar ${n0(r.est)} kcal</button></div>`;
    return `<div class="aviso"><b>No cuadra</b><p>Con esos macros saldrían unas ${n0(r.est)} kcal. Revisa la etiqueta. Es normal solo si lleva alcohol, mucha fibra o edulcorantes.</p></div>`;
  };
  const matDe = b => { const lista = s => String(s || '').split(/[\s;]+/).map(num).filter(x => x > 0); const e = v => Math.max(0, Math.min(40, Math.floor(num(v) || 0))); return { barra: num(b.barra) || 0, mango: num(b.mango) || 0, discos: { 10: e(b.d10), 5: e(b.d5), 2.5: e(b.d25), 2: e(b.d2), 1.25: e(b.d125), 1: e(b.d1) }, fijas: lista(b.fijas), rusas: lista(b.rusas), gomas: String(b.gomas || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 8), soportes: !!b.soportes, bici: !!b.bici }; };
  const borrMat = m => ({ barra: Motor.n1(m.barra), mango: Motor.n1(m.mango), d10: m.discos[10] || 0, d5: m.discos[5] || 0, d25: m.discos[2.5] || 0, d2: m.discos[2] || 0, d125: m.discos[1.25] || 0, d1: m.discos[1] || 0, fijas: m.fijas.map(Motor.n1).join(' '), rusas: m.rusas.map(Motor.n1).join(' '), gomas: m.gomas.join(', '), soportes: m.soportes, bici: m.bici });

  /* ---------- Ficha de la persona ---------- */
  const TRAB = [[1.4, 'Sentado casi todo el día'], [1.5, 'De pie o moviéndome a ratos', 'Casa, niños, tienda'], [1.6, 'De pie casi todo el día', 'Muchos pasos'], [1.7, 'Trabajo físico', 'Obra, carga, herramienta']];
  const fichaPersona = h => {
    const b = h.b, emb = b.sexo === 'm' && b.situacion === 'embarazo', pos = b.sexo === 'm' && b.situacion === 'posparto';
    return cabeza(h.id ? 'Tu ficha' : 'Ficha nueva') + `
<div class="grupo">${campo('nombre', 'Nombre', b.nombre)}<div class="col"><h3>Tu color</h3><div class="fila">${['azul', 'rojo', 'amarillo', 'verde'].map(c => `<button class="muestra" data-color="${c}" data-a="pf" data-x="color,${c}" aria-pressed="${b.color === c}" aria-label="${c}"></button>`).join('')}</div></div>
<div class="col"><h3>Sexo</h3><div class="chips">${[['h', 'Hombre'], ['m', 'Mujer']].map(([k, t]) => `<button class="chip" data-a="pf" data-x="sexo,${k}" aria-pressed="${b.sexo === k}">${t}</button>`).join('')}</div><p class="ayuda">La fórmula usa una constante distinta para cada uno.</p></div>
${fechaC('nacimiento', 'Fecha de nacimiento', b.nacimiento)}<div class="dos">${campo('altura', 'Altura', b.altura, 'cm')}${campo('peso', 'Peso actual', b.peso, 'kg')}</div></div>
${b.sexo === 'm' ? `<div class="grupo"><h3>Situación</h3><div class="ops">${op('pf', 'situacion,normal', b.situacion === 'normal', 'Ninguna especial')}${op('pf', 'situacion,embarazo', emb, 'Embarazo')}${op('pf', 'situacion,posparto', pos, 'Posparto o lactancia')}</div>
${emb ? `${fechaC('fpp', 'Fecha probable de parto', b.fpp, 'De ahí salen la semana y el trimestre.')}${campo('pesoPrevio', 'Peso antes del embarazo', b.pesoPrevio, 'kg', 'La energía extra se suma sobre este peso.')}` : ''}
${pos ? `${fechaC('parto', 'Fecha del parto', b.parto)}<div class="col"><h3>Tipo de parto</h3><div class="chips">${[['vaginal', 'Vaginal'], ['cesarea', 'Cesárea']].map(([k, t]) => `<button class="chip" data-a="pf" data-x="tipoParto,${k}" aria-pressed="${b.tipoParto === k}">${t}</button>`).join('')}</div></div><div class="col"><h3>Lactancia</h3><div class="ops">${op('pf', 'lactancia,exclusiva', b.lactancia === 'exclusiva', 'Exclusiva', 'Solo pecho')}${op('pf', 'lactancia,mixta', b.lactancia === 'mixta', 'Mixta', 'Pecho y fórmula o ya come sólidos')}${op('pf', 'lactancia,no', b.lactancia === 'no', 'No doy el pecho')}</div></div>` : ''}
${emb || pos ? op('pfok', '', b.okMedico, emb ? 'Tengo el visto bueno para entrenar' : 'He pasado la revisión posparto', emb ? 'De mi matrona o ginecólogo, sin contraindicaciones' : 'Y me han dicho que puedo hacer ejercicio') : ''}</div>` : ''}
<div class="grupo"><h3>Objetivo</h3>${emb ? '<p>Durante el embarazo el objetivo es llegar fuerte y bien alimentada. Los demás vuelven a estar disponibles después.</p>' : `<div class="ops">${Object.entries(Motor.OBJ).map(([k, o]) => op('pf', 'objetivo,' + k, b.objetivo === k, o.n, o.d)).join('')}</div>${pos ? '<p class="ayuda">Las primeras 8 semanas no se aplica déficit. Con lactancia, el déficit es pequeño y nunca se baja de 1.800 kcal.</p>' : ''}`}</div>
<div class="grupo"><h3>Tu día sin contar el deporte</h3><div class="ops">${TRAB.map(([k, t, s]) => op('pf', 'trabajo,' + k, b.trabajo === k, t, s)).join('')}</div></div>
<div class="grupo"><h3>Experiencia con pesas</h3><div class="chips">${['Poca', 'Media', 'Mucha'].map((t, i) => `<button class="chip" data-a="pf" data-x="nivel,${i}" aria-pressed="${b.nivel === i}">${t}</button>`).join('')}</div>${op('pflum', '', b.lumbar, 'Tengo que cuidar la zona lumbar', 'Añade activación antes de las pesas y evita el remo con barra')}</div>
<div class="grupo"><h3>Tu semana</h3><p class="ayuda">Puedes cambiar el día sobre la marcha en Hoy. Día activo: de pie o en movimiento, sin entrenar tú.</p>${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="fila entre"><span>${DIAS[d][0].toUpperCase() + DIAS[d].slice(1)}</span><select id="f-dia${d}" data-dia="${d}" style="width:190px">${Object.entries(Motor.TIPOS).map(([k, t]) => `<option value="${k}" ${b.semana[d] === k ? 'selected' : ''}>${t.n}</option>`).join('')}</select></label>`).join('')}</div>
<details class="grupo"><summary>Avanzado</summary>${campo('protKg', 'Proteína por kg de peso', b.protKg, 'g', 'Vacío: la decide la app según el objetivo. No se usa en embarazo ni lactancia.')}</details>
<div id="err" role="alert"></div><div class="pie"><button class="btn lleno" data-a="guardarPersona">Guardar ficha</button>${h.id && db.perfiles.length > 1 ? '<button class="btn peligro lleno" data-a="borrarPersona">Borrar esta persona</button>' : ''}</div>`;
  };
  const fichaBorr = p => p ? { ...p, peso: Motor.n1(Motor.pesoActual(p)), pesoPrevio: p.pesoPrevio ? Motor.n1(p.pesoPrevio) : '', protKg: p.protKg ? Motor.n1(p.protKg) : '', semana: { ...p.semana }, pesos: undefined, diario: undefined, entrenos: undefined }
    : { nombre: '', color: ['azul', 'rojo', 'amarillo', 'verde'].find(c => !db.perfiles.some(x => x.color === c)) || 'azul', sexo: null, nacimiento: '', altura: '', peso: '', situacion: 'normal', lactancia: 'exclusiva', tipoParto: 'vaginal', okMedico: false, fpp: '', parto: '', pesoPrevio: '', objetivo: null, trabajo: null, nivel: null, lumbar: false, protKg: '', semana: { 1: 'casa', 2: 'descanso', 3: 'casa', 4: 'descanso', 5: 'casa', 6: 'bici', 0: 'descanso' } };
  const validaPersona = b => {
    const e = [], h = Motor.hoy(), alt = num(b.altura), kg = num(b.peso);
    if (!b.nombre?.trim()) e.push('Escribe un nombre.');
    if (!b.sexo) e.push('Elige el sexo.');
    if (!b.nacimiento) e.push('Pon la fecha de nacimiento.'); else { const a = Motor.edad(b.nacimiento); if (a < 18) e.push('La app está calculada para mayores de 18 años.'); else if (a > 100) e.push('Revisa la fecha de nacimiento.'); }
    if (!(alt >= 130 && alt <= 220)) e.push('La altura tiene que estar entre 130 y 220 cm.');
    if (!(kg >= 35 && kg <= 220)) e.push('El peso tiene que estar entre 35 y 220 kg.');
    const emb = b.sexo === 'm' && b.situacion === 'embarazo', pos = b.sexo === 'm' && b.situacion === 'posparto';
    if (emb) { const d = b.fpp ? Motor.dias(h, b.fpp) : null; if (d === null || d > 280 || d < -21) e.push('Revisa la fecha probable de parto.'); const pv = num(b.pesoPrevio); if (!(pv >= 35 && pv <= 220)) e.push('Pon tu peso de antes del embarazo.'); }
    if (pos) { const d = b.parto ? Motor.dias(b.parto, h) : null; if (d === null || d < 0 || d > 1200) e.push('Revisa la fecha del parto.'); }
    if (!emb && !b.objetivo) e.push('Elige un objetivo.');
    if (!b.trabajo) e.push('Elige cómo es tu día sin contar el deporte.');
    if (b.nivel === null || b.nivel === undefined) e.push('Elige tu experiencia con pesas.');
    if (b.protKg && !(num(b.protKg) >= .8 && num(b.protKg) <= 2.5)) e.push('La proteína por kg tiene que estar entre 0,8 y 2,5 g.');
    return e;
  };

  /* ================= Entrenar ================= */
  let bucle = null, crono = null, audio = null, bloqueoP = null;
  const pitar = (n = 2) => { try { navigator.vibrate?.([250, 120, 250]); } catch { } try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .28; o.frequency.value = 880; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .24); } } catch { } };
  const despierta = async () => { try { bloqueoP = await navigator.wakeLock?.request('screen'); } catch { } };
  const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const empezar = () => {
    const p = P(), tipoHoy = tipoDia(p, Motor.hoy()), lugar = ui.lugar || (['casa', 'parque', 'bici'].includes(tipoHoy) ? tipoHoy : 'casa'), s = sesionDe(p, lugar, ui.letra);
    const base = { p: p.id, f: Motor.hoy(), t0: Date.now(), titulo: s.titulo, lugar, suave: !!s.suave, tipo: s.tipo };
    if (s.tipo === 'cardio') db.enCurso = { ...base, ses: lugar, bl: s.bl, fig: s.fig, i: 0, resta: s.bl[0].min * 60, fin: null };
    else {
      const prep = p.lumbar && !s.suave ? Datos.LUMBAR.map(([id, r]) => ({ id, prep: r })) : [];
      db.enCurso = { ...base, ses: s.ses, i: 0, nota: s.nota || '', ejs: [...prep, ...s.ej.map(id => { const e = planEj(p, s, id), h = Motor.historial(p, id, !!s.suave), u = h[h.length - 1]?.series; return { id, pres: e.pres, carga: e.carga, sinPeso: e.sinPeso, series: Array.from({ length: e.pres.series }, (_, i) => ({ r: e.carga.sube || !u ? e.pres.min : Motor.lim((u[i] || u[u.length - 1]).r, 1, 99), ok: false })) }; })] };
    }
    guardar(); abrir({ t: 'entrenar' });
  };
  const pantallaEntreno = () => {
    const c = db.enCurso; if (!c) return '';
    const arriba = (n, i) => `<div class="arriba"><div class="ancho barra-s"><button class="ico" data-a="cerrar" aria-label="Salir y seguir luego">${ico('x')}</button><div class="pasos" aria-label="${i + 1} de ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'h' : k === i ? 'a' : ''}"></i>`).join('')}</div><span style="width:44px;text-align:end">${i + 1}/${n}</span></div></div>`;
    if (c.tipo === 'cardio') {
      if (c.i >= c.bl.length) return `<div class="ent">${arriba(c.bl.length, c.bl.length - 1)}<div class="ancho col" style="align-content:center"><h1>Terminado</h1><p>${c.titulo}, ${c.bl.reduce((s, b) => s + b.min, 0)} minutos.</p></div><div class="bajo"><div class="ancho" style="padding-block:14px"><button class="btn campo lleno" data-a="terminar">Guardar entreno</button></div></div></div>`;
      const b = c.bl[c.i], sig = c.bl[c.i + 1];
      return `<div class="ent">${arriba(c.bl.length, c.i)}<div><div class="escena" data-anima="${c.fig}"></div><div class="ancho col" style="padding-block:18px"><h1 style="text-align:center">${b.t}</h1><div class="num reloj" id="reloj">${reloj(restaCardio(c))}</div>${bloques(c.bl, c.i)}<p class="gris" style="text-align:center">${['', 'Muy cómodo', 'Puedes hablar en frases cortas', 'Fuerte: apenas puedes hablar'][b.e]}${sig ? `. Después: ${sig.t.toLowerCase()}, ${sig.min} min` : ''}</p></div></div><div class="bajo"><div class="ancho dos" style="padding-block:14px"><button class="btn campo" data-a="pausa">${c.fin ? 'Pausar' : c.resta < b.min * 60 || c.i ? 'Seguir' : 'Empezar'}</button><button class="btn sec2" data-a="saltar">Siguiente</button></div></div></div>`;
    }
    const n = c.ejs.length;
    if (c.i >= n) { const h = c.ejs.filter(e => e.series?.some(s => s.ok)).length; return `<div class="ent">${arriba(n, n - 1)}<div class="ancho col" style="align-content:center;padding-block:30px"><h1>${h ? 'Buen trabajo' : 'No has marcado ninguna serie'}</h1><p>${h ? `${pl(h, 'ejercicio', 'ejercicios')} y ${pl(c.ejs.reduce((s, e) => s + (e.series?.filter(x => x.ok).length || 0), 0), 'serie', 'series')} en ${pl(Math.max(1, Math.round((Date.now() - c.t0) / 6e4)), 'minuto', 'minutos')}.` : 'Vuelve atrás y marca las que hayas hecho.'}</p>${c.nota ? `<p class="aviso">${c.nota}</p>` : ''}</div><div class="bajo"><div class="ancho col" style="padding-block:14px"><button class="btn campo lleno" data-a="terminar" ${h ? '' : 'disabled'}>Guardar entreno</button><div class="dos"><button class="btn sec2" data-a="paso" data-x="-1">Volver</button><button class="btn peligro" data-a="descartar">Descartar</button></div></div></div></div>`; }
    const x = c.ejs[c.i], e = EJ[x.id];
    const nav = `<div class="bajo"><div id="crono"></div><div class="ancho dos" style="padding-block:12px"><button class="btn sec2" data-a="paso" data-x="-1" ${c.i ? '' : 'disabled'}>Anterior</button><button class="btn ${x.prep || x.series.every(s => s.ok) ? 'campo' : 'sec2'}" data-a="paso" data-x="1">${c.i === n - 1 ? 'Terminar' : 'Siguiente'}</button></div></div>`;
    const como = `<details ${x.prep ? 'open' : ''}><summary>Cómo se hace</summary><ol class="pt">${e.pasos.map(t => `<li>${t}</li>`).join('')}</ol></details><p class="peq gris">${e.ojo}</p>`;
    if (x.prep) return `<div class="ent">${arriba(n, c.i)}<div><div class="escena" data-anima="${x.id}"></div><div class="ancho col" style="padding-block:18px"><p class="gris">Activación lumbar</p><h1>${e.n}</h1><p>${x.prep}, dos vueltas</p>${como}</div></div>${nav}</div>`;
    const lista = ['corporal', 'goma'].includes(e.eq) || x.sinPeso ? null : Motor.cargas(db.material, e.eq, e.rusa), ix = lista ? lista.findIndex(y => Math.abs(y.kg - x.carga.kg) < .01) : x.carga.goma ?? -1;
    const ult = lista ? lista.length - 1 : db.material.gomas.length - 1;
    const carga = e.eq === 'corporal' || x.sinPeso ? '' : `<div class="carga"><button class="mm" data-a="kg" data-x="-1" aria-label="Menos carga" ${ix <= 0 ? 'disabled' : ''}>−</button><div><div class="num">${cargaTxt(x.id, x.carga)}</div><p class="peq gris">${montajeTxt(x.id, x.carga)}</p></div><button class="mm" data-a="kg" data-x="1" aria-label="Más carga" ${ix >= ult ? 'disabled' : ''}>+</button></div>${lista ? dibujoDiscos(x.id, x.carga) : ''}`;
    return `<div class="ent">${arriba(n, c.i)}<div><div class="escena" data-anima="${x.id}"></div><div class="ancho col" style="padding-block:18px"><div><h1>${e.n}</h1><p class="gris">${presTxt(x.id, x.pres)}. ${e.mus}.</p></div>${carga}${x.carga.nota ? `<p class="aviso peq">${x.carga.nota}</p>` : ''}
<div>${x.series.map((s, i) => `<div class="serie"><span>Serie ${i + 1}</span><span class="rep"><button class="mm" data-a="rep" data-x="${i},-1" aria-label="Menos">−</button><b>${s.r}${x.pres.unidad === 's' ? ' s' : ''}</b><button class="mm" data-a="rep" data-x="${i},1" aria-label="Más">+</button></span><button class="hecho" data-a="hecha" data-x="${i}" aria-pressed="${s.ok}" aria-label="Serie ${i + 1} hecha">${ico('ok')}</button></div>`).join('')}</div>${como}</div></div>${nav}</div>`;
  };
  const restaCardio = c => c.fin ? Math.max(0, (c.fin - Date.now()) / 1000) : c.resta;
  const pintaCrono = () => {
    const d = $('#crono'); if (!d) return;
    if (!crono) { d.innerHTML = ''; return; }
    const s = Math.max(0, Math.ceil((crono.fin - Date.now()) / 1000));
    if (!d.firstChild) d.innerHTML = `<div class="crono"><div class="fila entre" style="max-width:564px;margin:auto"><span class="num" id="cr-n"></span><span class="crece">${crono.t}</span><button class="ico" data-a="cr" data-x="15" style="width:52px">+15</button><button class="ico" data-a="cr" data-x="0" aria-label="Quitar">${ico('x')}</button></div></div>`;
    $('#cr-n').textContent = reloj(s);
    if (!s) { crono = null; pitar(); pintaCrono(); }
  };
  const tic = () => {
    clearInterval(bucle);
    bucle = setInterval(() => {
      if (ui.hoja?.t !== 'entrenar') { if (!crono) clearInterval(bucle); else if (Date.now() >= crono.fin) { crono = null; pitar(); } return; }
      pintaCrono();
      const c = db.enCurso;
      if (c?.tipo === 'cardio' && c.fin) {
        const r = restaCardio(c), el = $('#reloj'); if (el) el.textContent = reloj(Math.ceil(r));
        if (r <= 0) { const atraso = c.fin; c.i++; if (c.i < c.bl.length) { c.resta = c.bl[c.i].min * 60; c.fin = atraso + c.resta * 1000; pitar(c.bl[c.i].e === 3 ? 3 : 2); } else { c.fin = null; pitar(4); } guardar(); pintaHoja(); }
      }
    }, 250);
  };

  /* ================= Pintar ================= */
  const app = $('#app'), capa = $('#capa');
  let parar = () => { }, antes = null;
  const pintar = () => {
    const p = P();
    document.documentElement.dataset.color = p?.color || 'azul';
    const tc = getComputedStyle(document.documentElement).getPropertyValue('--campo').trim(); $('meta[name=theme-color]')?.setAttribute('content', tc);
    if (!p) { app.innerHTML = `<div class="portada"><div class="ancho" style="width:100%"><h1>Kilo</h1><p style="font-size:19px;margin-top:14px">Lo que tienes que comer y lo que tienes que levantar hoy, según tu cuerpo, tu momento y los discos que hay en casa.</p></div><div class="ancho" style="width:min(340px,86vw);padding:0">${Figuras.quieta(EJ.rdl.fig).replace('class="fig"', 'class="fig" style="--mono:var(--sobre);--activo:var(--sobre);--lejos:var(--sobre);--linea:color-mix(in srgb,var(--sobre) 50%,transparent)"')}</div><div class="ancho col" style="width:100%"><button class="btn lleno" data-a="nueva">Crear mi ficha</button><button class="enlace" data-a="ejemplo">Verla con datos de ejemplo</button>${nube.hay() ? '<button class="enlace" data-a="hoja" data-x="nube">Ya la uso en otro móvil</button>' : ''}<button class="enlace" data-a="hoja" data-x="copia">Recuperar una copia</button></div></div>`; pintaHoja(); return; }
    db.activo = p.id;
    const v = { hoy: vistaHoy, comida: vistaComida, entreno: vistaEntreno, progreso: vistaProgreso }[ui.tab];
    app.innerHTML = `<main>${v(p)}</main><nav class="abajo" aria-label="Secciones"><div>${[['hoy', 'Hoy'], ['comida', 'Comida'], ['entreno', 'Entreno'], ['progreso', 'Progreso']].map(([k, t]) => `<button data-a="tab" data-x="${k}" ${ui.tab === k ? 'aria-current="page"' : ''}>${ico(k)}${t}</button>`).join('')}</div></nav>`;
    const ti = $('.tipos', app), on = ti && $('[aria-pressed=true]', ti); if (on) ti.scrollLeft = on.offsetLeft - ti.offsetLeft - (ti.clientWidth - on.offsetWidth) / 2;
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.ar', app).forEach(c => c.style.strokeDashoffset = c.dataset.fin)));
  };
  const pintaHoja = (arribaDel = false) => {
    parar(); parar = () => { };
    const h = ui.hoja; if (!h) { capa.innerHTML = ''; document.body.style.overflow = ''; return; }
    const vieja = $('.hoja', capa), y = vieja && !arribaDel ? vieja.scrollTop : 0, toda = h.t === 'entrenar', abiertos = vieja && !arribaDel ? $$('details', vieja).map(d => d.open) : [];
    capa.innerHTML = `<div class="velo" ${toda ? '' : 'data-a="fondo"'}><div class="hoja ${toda ? 'toda' : ''}" role="dialog" aria-modal="true" tabindex="-1" ${vieja ? 'style="animation:none"' : ''}>${HOJAS[h.t](h)}</div></div>`;
    document.body.style.overflow = 'hidden';
    const n = $('.hoja', capa); $$('details', n).forEach((d, i) => { if (i in abiertos) d.open = abiertos[i]; }); n.scrollTop = y; if (!vieja) n.focus({ preventScroll: true });
    const an = $('[data-anima]', capa); if (an) parar = Figuras.animar(an, (EJ[an.dataset.anima] || CARDIO[an.dataset.anima]).fig);
    if (toda) pintaCrono();
  };
  let saltaPop = 0;
  const abrir = h => { const habia = !!ui.hoja; $('.brindis')?.remove(); if (!habia) { antes = document.activeElement?.dataset ? { a: document.activeElement.dataset.a, x: document.activeElement.dataset.x } : null; try { history.pushState({ hoja: 1 }, ''); } catch { } } else capa.innerHTML = ''; ui.hoja = h; pintaHoja(true); if (h.t === 'entrenar') { tic(); despierta(); } };
  const cerrarYa = () => { if (ui.hoja?.t === 'persona' && !ui.hoja.id) ui.pend = ui.hoja.b; ui.hoja = null; pintaHoja(); bloqueoP?.release?.().catch(() => { }); bloqueoP = null; pintar(); if (antes?.a) $(`[data-a="${antes.a}"][data-x="${CSS.escape(antes.x || '')}"]`)?.focus({ preventScroll: true }); };
  const cerrar = () => { if (!ui.hoja) return; cerrarYa(); try { if (history.state?.hoja) { saltaPop++; history.back(); } } catch { } };
  addEventListener('popstate', () => { if (saltaPop) { saltaPop--; return; } if (ui.hoja) cerrarYa(); });

  /* ================= Acciones ================= */
  const apunta = (p, i, x) => { (p.diario[ui.fecha] ||= []).push({ id: Math.random().toString(36).slice(2, 9), t: i, ...x }); };
  const A = {
    tab: x => { ui.tab = x; if (x !== 'comida') ui.fecha = Motor.hoy(); if (x === 'entreno') ui.letra = null; pintar(); scrollTo(0, 0); },
    hoja: x => { const b = x === 'material' ? { b: borrMat(db.material) } : {}; abrir({ t: x, ...b }); },
    cerrar, fondo: (x, el, ev) => { if (ev.target === el && !['persona', 'ali', 'material'].includes(ui.hoja.t)) cerrar(); },
    irEntreno: () => { ui.lugar = null; ui.letra = null; ui.tab = 'entreno'; pintar(); scrollTo(0, 0); },
    irComida: x => { ui.tab = 'comida'; pintar(); $('#comida-' + x)?.scrollIntoView(); },
    tipo: x => { const p = P(); (p.dias ||= {})[ui.fecha] = x; guardar(); pintar(); },
    dia: x => { ui.fecha = Motor.mas(ui.fecha, +x); ui.arcos = null; pintar(); },
    lugar: x => { ui.lugar = x; pintar(); }, letra: x => { ui.letra = x; pintar(); },
    persona: x => { db.activo = x; ui.arcos = null; ui.lugar = ui.letra = null; guardar(); cerrar(); },
    nueva: () => abrir({ t: 'persona', b: ui.pend || fichaBorr() }),
    editar: () => abrir({ t: 'persona', id: P().id, b: fichaBorr(P()) }),
    pf: x => { const [k, v] = x.split(','), b = ui.hoja.b; b[k] = ['trabajo', 'nivel'].includes(k) ? Number(v) : v; if (k === 'situacion') { b.okMedico = false; if (v === 'posparto' && b.lactancia === 'no') b.lactancia = 'exclusiva'; } pintaHoja(); },
    pfok: () => { ui.hoja.b.okMedico = !ui.hoja.b.okMedico; pintaHoja(); }, pflum: () => { ui.hoja.b.lumbar = !ui.hoja.b.lumbar; pintaHoja(); },
    guardarPersona: () => {
      const b = ui.hoja.b, e = validaPersona(b);
      if (e.length) { $('#err').innerHTML = `<div class="aviso"><b>Falta algo</b><ul class="pt">${e.map(x => `<li>${x}</li>`).join('')}</ul></div>`; $('#err').scrollIntoView({ block: 'center' }); return; }
      let p = db.perfiles.find(x => x.id === ui.hoja.id);
      if (!p) { p = { id: 'p' + Date.now().toString(36), pesos: [], entrenos: [], diario: {}, dias: {}, platos: {}, usos: {}, ajuste: 0 }; db.perfiles = db.perfiles.filter(x => !/^ej\d$/.test(x.id)); db.perfiles.push(p); } // al crear una ficha real se van las de ejemplo
      const cambiaObj = p.objetivo !== b.objetivo || p.situacion !== b.situacion || p.lactancia !== b.lactancia;
      for (const k of ['color', 'sexo', 'nacimiento', 'situacion', 'lactancia', 'tipoParto', 'okMedico', 'fpp', 'parto', 'trabajo', 'nivel', 'lumbar', 'semana']) p[k] = b[k];
      p.nombre = b.nombre.trim().slice(0, 30); p.altura = num(b.altura); p.objetivo = b.objetivo || 'mantener'; p.pesoPrevio = num(b.pesoPrevio) || null; p.protKg = num(b.protKg) || null;
      if (p.sexo === 'h') { p.situacion = 'normal'; p.lactancia = 'no'; p.parto = ''; }
      if (p.situacion !== 'posparto') p.lactancia = p.situacion === 'normal' ? 'no' : p.lactancia;
      if (cambiaObj) { p.ajuste = 0; p.ajusteF = null; }
      ponPeso(p, num(b.peso)); p.tm = Date.now(); db.activo = p.id; ui.arcos = null; guardar(); cerrar(); ui.pend = null; brindis('Ficha guardada');
      try { navigator.storage?.persist?.(); } catch { }
    },
    borrarPersona: () => { const p = P(); abrir({ t: 'confirma', tit: 'Borrar ficha', d: 'Se borran su peso, su diario y sus entrenos. No se puede deshacer.', si: 'Borrar a ' + esc(p.nombre), hacer: () => { db.perfiles = db.perfiles.filter(x => x.id !== p.id); if (db.enCurso?.p === p.id) db.enCurso = null; db.activo = db.perfiles[0]?.id || null; } }); },
    siConfirma: () => { ui.hoja.hacer(); guardar(); cerrar(); },
    okMedico: () => { P().okMedico = true; guardar(); pintar(); },
    pesar: () => { const v = num($('#peso-hoy').value); if (!(v >= 35 && v <= 220)) { brindis('Escribe un peso entre 35 y 220 kg'); return; } ponPeso(P(), v); guardar(); pintar(); brindis('Peso guardado'); },
    corregir: x => { const p = P(); p.ajuste = Motor.lim((p.ajuste || 0) + Number(x), -400, 600); p.ajusteF = Motor.hoy(); p.tm = Date.now(); guardar(); pintar(); brindis('Calorías ajustadas'); },
    quitarAjuste: () => { const p = P(); p.ajuste = 0; p.ajusteF = null; guardar(); pintar(); },
    // Comida
    opciones: x => { const [i, h] = x.split(','); abrir({ t: 'opciones', i: +i, hueco: h }); },
    elegir: x => { const [i, h, v] = x.split(','), p = P(), n = Motor.COMIDAS[i]; p.platos ||= {}; p.platos[n] = { ...seleccion(p, n), [h]: v }; guardar(); cerrar(); },
    apuntarPlato: x => {
      const p = P(), i = +x, dia = ui.fecha, copia = JSON.stringify(diarioDe(p, ui.fecha)), pl = platoDe(p, metasComida(p, ui.fecha)[i]);
      for (const f of pl.filas) { const q = G[f.id], k = f.g / 100; apunta(p, i, { n: q.n, q: f.uds ? `${f.uds} ${q.un[f.uds > 1 ? 1 : 0]}` : `${f.g} g`, kcal: (4 * q.p + 4 * q.c + 9 * q.g) * k, p: q.p * k, c: q.c * k, g: q.g * k }); }
      guardar(); const y = scrollY; pintar(); scrollTo(0, y); brindis(`${Motor.COMIDAS[i]}: apuntado`, ['Deshacer', () => { const q = db.perfiles.find(z => z.id === p.id); if (q) q.diario[dia] = JSON.parse(copia); guardar(); pintar(); }]);
    },
    anadir: x => abrir({ t: 'anadir', i: +x }),
    cantidad: x => abrir({ t: 'cantidad', id: x, i: ui.hoja.i }),
    racion: x => { $('#cant').value = Motor.n1(+x); $('#calc').innerHTML = calcTxt(db.alimentos.find(a => a.id === ui.hoja.id), +x); },
    apuntar: x => { const q = num($('#cant').value), a = db.alimentos.find(y => y.id === x), p = P(), k = q / 100; if (!(q > 0 && q < 5000)) { brindis('Escribe una cantidad'); return; } apunta(p, ui.hoja.i, { n: a.n, q: `${Motor.n1(q)} ${a.u}`, kcal: a.kcal * k, p: a.p * k, c: a.c * k, g: a.g * k }); (p.usos ||= {})[a.id] = (p.usos[a.id] || 0) + 1; guardar(); cerrar(); brindis(a.n + ': apuntado'); },
    editarApunte: x => abrir({ t: 'apunte', id: x }),
    borrarApunte: x => { const p = P(); p.diario[ui.fecha] = diarioDe(p, ui.fecha).filter(y => y.id !== x); guardar(); cerrar(); },
    crearAli: () => abrir({ t: 'ali', vuelve: ui.hoja.t === 'anadir' ? ui.hoja.i : null, b: { n: $('#buscar')?.value || '', base: '100', u: 'g', kcal: '', p: '', c: '', g: '', por: '100' } }),
    editarAli: x => { const a = db.alimentos.find(y => y.id === x); abrir({ t: 'ali', id: x, vuelve: null, b: { n: a.n, base: '100', u: a.u, kcal: Motor.n1(a.kcal), p: Motor.n1(a.p), c: Motor.n1(a.c), g: Motor.n1(a.g), por: Motor.n1(a.por) } }); },
    unidad: x => { ui.hoja.b.u = x; pintaHoja(); },
    arreglar: x => { const [k, p, c, g] = x.split(',').map(Number); Object.assign(ui.hoja.b, { kcal: Motor.n1(k), p: Motor.n1(p), c: Motor.n1(c), g: Motor.n1(g) }); pintaHoja(); },
    guardarAli: () => {
      const h = ui.hoja, b = h.b, v = { kcal: num(b.kcal), p: num(b.p), c: num(b.c), g: num(b.g) }, base = num(b.base), por = num(b.por);
      if (!b.n.trim() || Object.values(v).some(z => Number.isNaN(z) || z < 0) || !(base > 0)) { brindis('Faltan el nombre o algún valor'); return; }
      const f = 100 / base, a = { id: h.id || 'u' + Date.now().toString(36), n: b.n.trim().slice(0, 60), u: b.u, por: por > 0 ? por : base, kcal: v.kcal * f, p: v.p * f, c: v.c * f, g: v.g * f };
      if (a.p + a.c + a.g > 103) { brindis(`Los macros suman más de 100 g por cada 100 ${a.u}. Revisa la cantidad base`); return; }
      const i = db.alimentos.findIndex(y => y.id === a.id); if (i >= 0) db.alimentos[i] = a; else db.alimentos.push(a);
      guardar(); if (h.vuelve !== null && h.vuelve !== undefined) abrir({ t: 'cantidad', id: a.id, i: h.vuelve }); else abrir({ t: 'alimentos' }); brindis('Alimento guardado');
    },
    borrarAli: () => { const id = ui.hoja.id; db.alimentos = db.alimentos.filter(a => a.id !== id); guardar(); abrir({ t: 'alimentos' }); },
    // Material
    mat: x => { ui.hoja.b[x] = !ui.hoja.b[x]; pintaHoja(); },
    guardarMat: () => { const m = matDe(ui.hoja.b); if (!(m.barra > 0) || !(m.mango >= 0)) { brindis('Pon cuánto pesa la barra'); return; } db.material = m; guardar(); cerrar(); brindis('Material guardado'); },
    // Entreno
    ficha: x => abrir({ t: 'ficha', id: x }),
    empezar: () => { if (db.enCurso) { abrir({ t: 'confirma', tit: 'Entreno a medias', d: `Tienes sin terminar: ${esc(db.enCurso.titulo)}. Si empiezas otro, se pierde.`, si: 'Empezar uno nuevo', hacer: () => { db.enCurso = null; setTimeout(empezar, 60); } }); return; } empezar(); },
    seguir: () => abrir({ t: 'entrenar' }),
    paso: x => { const c = db.enCurso; c.i = Motor.lim(c.i + Number(x), 0, c.ejs.length); guardar(); pintaHoja(true); },
    kg: x => { const c = db.enCurso, e = c.ejs[c.i], ej = EJ[e.id]; if (ej.eq === 'goma') e.carga = { goma: Motor.lim(e.carga.goma + Number(x), 0, db.material.gomas.length - 1) }; else { const l = Motor.cargas(db.material, ej.eq, ej.rusa); let i = l.findIndex(y => Math.abs(y.kg - e.carga.kg) < .01); e.carga = l[Motor.lim(i + Number(x), 0, l.length - 1)]; } guardar(); pintaHoja(); },
    rep: x => { const [i, d] = x.split(',').map(Number), c = db.enCurso, e = c.ejs[c.i], s = e.series[i], k = e.pres.unidad === 's' ? 5 : 1; s.r = Motor.lim(s.r + d * k, 0, 300); guardar(); pintaHoja(); },
    hecha: x => { const c = db.enCurso, e = c.ejs[c.i], s = e.series[+x]; s.ok = !s.ok; if (s.ok) { crono = e.series.every(y => y.ok) && c.i === c.ejs.length - 1 ? null : { fin: Date.now() + e.pres.desc * 1000, t: 'Descanso' }; try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { } tic(); } guardar(); pintaHoja(); },
    cr: x => { if (+x) crono.fin += x * 1000; else crono = null; pintaCrono(); },
    pausa: () => { const c = db.enCurso; if (c.fin) { c.resta = restaCardio(c); c.fin = null; } else { c.fin = Date.now() + c.resta * 1000; try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { } tic(); } guardar(); pintaHoja(); },
    saltar: () => { const c = db.enCurso, iba = !!c.fin; c.i++; if (c.i < c.bl.length) { c.resta = c.bl[c.i].min * 60; c.fin = iba ? Date.now() + c.resta * 1000 : null; } else c.fin = null; guardar(); pintaHoja(true); },
    terminar: () => {
      const c = db.enCurso, p = db.perfiles.find(x => x.id === c.p), ej = {};
      if (c.ejs) for (const e of c.ejs) { const s = (e.series || []).filter(x => x.ok && x.r > 0); if (s.length) ej[e.id] = s.map(x => ({ r: x.r, kg: e.carga.kg || 0, ...(e.carga.goma !== undefined && e.carga.goma !== null ? { goma: e.carga.goma } : {}) })); }
      p.entrenos.push({ id: 'e' + Date.now().toString(36), f: c.f, ses: c.ses, titulo: c.titulo, suave: c.suave, min: Motor.lim(Math.round((Date.now() - c.t0) / 6e4), 1, 240), ej });
      const t = tipoDia(p, c.f); if (t !== c.lugar) (p.dias ||= {})[c.f] = c.lugar;
      db.enCurso = null; crono = null; ui.letra = ui.lugar = null; ui.tab = 'hoy'; ui.fecha = Motor.hoy(); guardar(); cerrar(); scrollTo(0, 0); brindis('Entreno guardado');
    },
    descartar: () => { db.enCurso = null; crono = null; guardar(); cerrar(); },
    verEntreno: x => abrir({ t: 'entreno', id: x }),
    borrarEntreno: x => { const p = P(); p.entrenos = p.entrenos.filter(e => e.id !== x); guardar(); cerrar(); },
    // Nube
    nubeEntrar: () => nube.entrar(), nubeSalir: () => nube.salir(),
    nubeBorrar: () => abrir({ t: 'confirma', tit: 'Borrar la copia', d: 'Se borra lo que hay en la nube y se cierra la sesión. Lo que hay en este móvil se queda.', si: 'Borrar de la nube', hacer: () => nube.borrar() }),
    // Copia
    descargar: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' })); a.download = `kilo-${Motor.hoy()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    copiar: async () => { try { await navigator.clipboard.writeText(JSON.stringify(db)); brindis('Copia en el portapapeles. Pégala en una nota'); } catch { $('#pega').value = JSON.stringify(db); $('#pega').select(); brindis('Selecciona el texto de abajo y cópialo'); } },
    pegar: () => recupera($('#pega').value),
    instalar: async () => { if (!instalador) return; instalador.prompt(); await instalador.userChoice; instalador = null; pintar(); },
    ejemplo: () => { db.perfiles.push(...ejemplo()); db.activo = db.perfiles[0].id; guardar(); pintar(); scrollTo(0, 0); }
  };
  const recupera = t => { try { const d = JSON.parse(t); if (!valido(d)) throw 0; db = { ...nuevo(), ...d }; ui.arcos = null; guardar(); cerrar(); brindis('Copia recuperada'); } catch { brindis('Ese texto no es una copia de esta app'); } };
  const ponPeso = (p, kg) => { const f = Motor.hoy(), u = p.pesos[p.pesos.length - 1]; if (u && u.f === f) u.kg = kg; else if (!u || u.kg !== kg || Motor.dias(u.f, f) > 0) p.pesos.push({ f, kg }); };
  const ejemplo = () => {
    const h = Motor.hoy(), r = [61.8, 61.9, 61.7, 62.1, 62, 62.3, 62.2, 62.4];
    const base = { entrenos: [], diario: {}, dias: {}, platos: {}, usos: {}, ajuste: 0, okMedico: false, tipoParto: 'vaginal', fpp: '', parto: '', protKg: null, pesoPrevio: null };
    const serie = (kg, ...x) => x.map(k => ({ r: k, kg }));
    return [{ ...base, id: 'ej1', nombre: 'Ejemplo 1', color: 'azul', sexo: 'h', nacimiento: '1990-06-15', altura: 174, trabajo: 1.6, nivel: 1, lumbar: true, objetivo: 'musculo', situacion: 'normal', lactancia: 'no', semana: { 1: 'casa', 2: 'activo', 3: 'casa', 4: 'descanso', 5: 'casa', 6: 'parque', 0: 'descanso' }, pesos: r.map((kg, i) => ({ f: Motor.mas(h, (i - 7) * 4 - 1), kg })),
      entrenos: [{ id: 'x1', f: Motor.mas(h, -7), ses: 'casa-A', titulo: 'Sesión A', min: 58, ej: { goblet: serie(16, 10, 10, 10, 10), remo1: serie(13, 10, 9, 8, 8), hipthrust: serie(38, 10, 10, 9, 8) } }, { id: 'x2', f: Motor.mas(h, -4), ses: 'casa-B', titulo: 'Sesión B', min: 55, ej: { rdl: serie(30, 10, 10, 10, 10), militar: serie(20, 8, 8, 7, 6) } }] },
    { ...base, id: 'ej2', nombre: 'Ejemplo 2', color: 'rojo', sexo: 'm', nacimiento: '1992-03-10', altura: 165, trabajo: 1.5, nivel: 0, lumbar: false, objetivo: 'tonificar', situacion: 'embarazo', fpp: Motor.mas(h, 126), pesoPrevio: 60, lactancia: 'no', okMedico: true, semana: { 1: 'casa', 2: 'bici', 3: 'descanso', 4: 'casa', 5: 'descanso', 6: 'parque', 0: 'descanso' }, pesos: [{ f: Motor.mas(h, -1), kg: 65 }] }];
  };

  document.addEventListener('click', ev => { const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    if (el.dataset.a === 'fondo' && ev.target !== el) return; // tocar dentro de una ventana no es tocar el fondo: fechas, desplegables y enlaces funcionan solos
    const f = A[el.dataset.a]; if (f) { if (el.tagName !== 'A') ev.preventDefault(); f(el.dataset.x, el, ev); } });
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset.b && ui.hoja?.b) { ui.hoja.b[el.dataset.b] = el.value; if (ui.hoja.t === 'ali') $('#revisa').innerHTML = revisaTxt(ui.hoja.b); }
    if (el.dataset.dia && ui.hoja?.b) ui.hoja.b.semana[el.dataset.dia] = el.value;
    if (el.id === 'buscar') { ui.hoja.q = el.value; $('#res').innerHTML = resultados(el.value, ui.hoja.t === 'anadir' ? 'cantidad' : 'editarAli'); }
    if (el.id === 'cant') { const q = num(el.value); ui.hoja.cant = q; $('#calc').innerHTML = calcTxt(db.alimentos.find(a => a.id === ui.hoja.id), q); }
  });
  document.addEventListener('change', ev => { if (ev.target.id === 'arch') { const f = ev.target.files[0]; if (f) f.text().then(recupera); } });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') cerrar(); if (ev.key === 'Tab' && ui.hoja) { const l = $$('button:not([disabled]),input:not([hidden]),select,a[href],summary,textarea', capa); if (!l.length) return; if (ev.shiftKey && document.activeElement === l[0]) { ev.preventDefault(); l[l.length - 1].focus(); } else if (!ev.shiftKey && document.activeElement === l[l.length - 1]) { ev.preventDefault(); l[0].focus(); } } });
  let ultimoDia = Motor.hoy();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (ui.hoja?.t === 'entrenar') despierta(); if (Motor.hoy() !== ultimoDia) { if (ui.fecha === ultimoDia) ui.fecha = Motor.hoy(); ultimoDia = Motor.hoy(); if (!ui.hoja) pintar(); } });

  /* ================= Instalación ================= */
  let instalador = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalador = e; if (!ui.hoja) pintar(); });
  if (!EN_CLAUDE && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }

  const arranca = d => {
    if (d && d.ui) Object.assign(ui, d.ui, { arcos: null });
    if (ui.hoja && (typeof HOJAS[ui.hoja.t] !== 'function' || ui.hoja.t === 'confirma' || (ui.hoja.t === 'entrenar' && !db.enCurso))) ui.hoja = null;
    nube.iniciar(); pintar(); if (ui.hoja) { pintaHoja(); if (ui.hoja.t === 'entrenar') tic(); }
  };
  window.claude?.hot?.snapshot?.(() => ({ ui: JSON.parse(JSON.stringify({ ...ui, arcos: null })) }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(arranca); else arranca(window.claude?.hot?.data);
})();
