// plan.js: decide qué entrenar, con cuánto y cuándo aflojar. Une entreno, descanso y comida. Sin pantalla.
'use strict';
const Plan = (() => {
  const EJ = Datos.EJ, lim = Motor.lim, n1 = Motor.n1;
  const GRUPO = { rodilla: 'pierna', rodilla1: 'pierna', cadera: 'cadera', gluteo: 'cadera', tironH: 'tiron', tironV: 'tiron' };
  const grupoDe = e => GRUPO[e.pat] || e.pat;
  const GRUPOS = { pierna: 'Piernas', cadera: 'Cadera y glúteo', empujeH: 'Empuje de pecho', empujeV: 'Empuje de hombro', tiron: 'Espalda' };
  const fuerza = e => ['barra', 'par', 'una'].includes(e.eq) && e.ini > 0;
  // Máximo estimado (Epley), contando las repeticiones que quedaban en reserva
  const maximo = (kg, r, rir = 2) => kg * (1 + (r + rir) / 30);
  const razon = (e, p) => e.ini * (p.sexo === 'h' ? 1 : e.fm ?? .75);

  /* ---------- Situación: qué ejercicios se proponen a cada persona ---------- */
  const apto = (p, e, f = Motor.hoy()) => {
    const g = Motor.gestacion(p, f), pp = Motor.posparto(p, f);
    if (g) return !!p.okMedico && !!e.emb && e.emb.includes(String(g.trim));
    if (pp && pp.fase === 0) return (e.pp ?? 12) <= (p.tipoParto === 'cesarea' ? 0 : Math.min(pp.sem, 5)) && !fuerzaSinPeso(e);
    if (pp && pp.fase === 1) return (e.pp ?? 12) <= pp.sem;
    return true;
  };
  const fuerzaSinPeso = e => fuerza(e) && e.id !== 'sentBanco';
  const especial = p => { const pp = Motor.posparto(p); return !!Motor.gestacion(p) || !!(pp && pp.fase < 2); };
  const haceFalta = (e, mat) => (e.eq !== 'goma' || mat.gomas.length > 0) && (!['sentBarra', 'pressBanca'].includes(e.id) || mat.soportes);

  /* ---------- Capacidad: lo que levantas en un ejercicio predice los parecidos ---------- */
  const capacidad = (p, grupo, f = Motor.hoy()) => {
    const v = [];
    const mete = (id, kg, r, rir, fe) => { const e = EJ[id]; if (e && fuerza(e) && grupoDe(e) === grupo && kg > 0 && r > 0 && Motor.dias(fe, f) <= 120) v.push({ f: fe, id, kg, r, cap: maximo(kg, Math.min(r, 20), rir) / razon(e, p) }); };
    const desde = p.sexo === 'm' && p.parto ? p.parto : '';
    for (const x of p.pruebas || []) if (x.f >= desde) mete(x.id, x.kg, x.r, x.rir ?? 2, x.f);
    for (const x of p.entrenos) if (!x.suave && x.ej && x.f >= desde) for (const id in x.ej) { const m = x.ej[id].reduce((a, s) => maximo(s.kg || 0, s.r) > maximo(a.kg || 0, a.r) ? s : a, x.ej[id][0]); if (m) mete(id, m.kg || 0, m.r, x.rir?.[id] ?? 2, x.f); }
    if (!v.length) return null;
    v.sort((a, b) => a.f < b.f ? -1 : 1);
    const u = v.slice(-4).sort((a, b) => a.cap - b.cap);
    const m = u[Math.floor((u.length - 1) / 2)];
    return { ...m, indice: m.cap / Motor.pesoActual(p) / 1.433 };
  };
  const CORTES = { flexion: { h: [10, 25], m: [5, 15] }, dominada: { h: [3, 10], m: [1, 5] }, plancha: { h: [30, 75], m: [30, 75] } };
  const nivelRep = (p, id, r) => { const [a, b] = CORTES[id][p.sexo]; return r < a ? 0 : r <= b ? 1 : 2; };
  const mejorRep = (p, id) => { let m = null; for (const x of p.pruebas || []) if (x.id === id && !x.kg) m = x.r; for (const x of p.entrenos) if (!x.suave && x.ej?.[id]) m = Math.max(...x.ej[id].map(s => s.r)); return m; };
  const nivelGrupo = (p, g) => { const c = capacidad(p, g); if (!c) return null; return { i: c.indice, n: c.indice < 1.2 ? 0 : c.indice < 1.65 ? 1 : 2, de: c }; };
  const nivelEn = (p, e) => { const g = nivelGrupo(p, grupoDe(e)); return g ? g.n : p.nivel; };
  const resumenNivel = p => {
    const r = Object.keys(GRUPOS).map(g => ({ g, t: GRUPOS[g], ...(nivelGrupo(p, g) || { n: null }) }));
    for (const [id, t] of [['flexion', 'Flexiones'], ['dominada', 'Dominadas'], ['plancha', 'Plancha']]) { const m = mejorRep(p, id); if (m !== null) r.push({ g: id, t, n: nivelRep(p, id, m), rep: m, u: id === 'plancha' ? 's' : 'reps' }); }
    return r;
  };
  const nivelGlobal = p => { const v = resumenNivel(p).filter(x => x.n !== null); return v.length >= 3 ? Math.round(v.reduce((s, x) => s + x.n, 0) / v.length) : null; };

  /* ---------- Cuánto peso hoy ---------- */
  const escalon = (p, e) => { const l = Object.values(EJ).filter(x => x.fam === e.fam).sort((a, b) => a.niv - b.niv); return l[l.indexOf(e) + 1] || null; };
  // Kilos para un número de repeticiones, dejando 2 en reserva
  const kgPara = (p, e, reps) => { const c = capacidad(p, grupoDe(e)); return c ? { kg: c.cap * razon(e, p) / (1 + (reps + 2) / 30) * .92 * (p.lumbar && e.carga ? .8 : 1), de: c } : null; };
  const carga = (p, e, pres, mat, { suave = false, factor = 1, baja = false } = {}) => {
    if (e.eq === 'corporal' || e.eq === 'tob') {
      const h = Motor.historial(p, e.id, suave), u = h[h.length - 1];
      if (u && !suave && u.series.length >= pres.series && u.series.every(s => s.r >= pres.max)) { const s = e.fam && escalon(p, e); return { kg: 0, sigue: s?.id, nota: s ? `Ya lo dominas. Prueba el siguiente escalón: ${s.n.toLowerCase()}.` : 'Ya llegas al tope: baja en 4 segundos y para uno abajo.' }; }
      return { kg: 0, nota: '' };
    }
    if (e.eq === 'goma' || suave) return Motor.pesoDeHoy(p, suave ? { ...e, tope: Math.min(e.tope || 99, 15) } : e, pres, mat, suave ? factor : 1);
    const l = Motor.cargas(mat, e.eq, e.rusa), h = Motor.historial(p, e.id), u = h[h.length - 1];
    if (!u) {
      const k = kgPara(p, e, pres.max);
      if (k) return { ...Motor.cercana(l, Math.min(k.kg * 1.06, e.tope || 999)), primera: true, nota: `Calculado con tu ${EJ[k.de.id].n.toLowerCase()}: ${n1(k.de.kg)} kg × ${k.de.r}. Haz la primera serie y la app lo afina.` };
      const c = Motor.pesoDeHoy(p, e, pres, mat); return { ...c, primera: true, nota: 'Primera toma: haz una serie cómoda, di cuántas más podrías haber hecho y la app ajusta el resto.' };
    }
    const kg = Math.max(...u.series.map(s => s.kg || 0)), rir = u.rir;
    let i = l.findIndex(x => Math.abs(x.kg - kg) < .01); if (i < 0) i = l.indexOf(Motor.cercana(l, kg));
    const sube = (k, por) => i >= l.length - 1 ? { ...l[i], tope: true, nota: 'Ya usas todo el peso que tienes aquí. Baja en 3 segundos, o pasa a una versión a una pierna o un brazo.' } : { ...l[Math.min(i + k, l.length - 1)], sube: true, nota: por };
    if (baja) return { ...l[i], nota: 'Hoy no toca subir: vienes con poco descanso.' };
    const todas = u.series.length >= Math.min(pres.series, 2), alTope = todas && u.series.every(s => s.r >= pres.max), bien = todas && u.series.every(s => s.r >= pres.min);
    if (alTope) return sube(rir >= 5 ? 2 : 1, `Subes desde ${n1(kg)} kg: la última vez llegaste a ${pres.max} en todas.`);
    if (bien && rir >= 4) return sube(1, `Subes desde ${n1(kg)} kg: dijiste que te sobraban repeticiones.`);
    const a = h[h.length - 2], falla = s => s.some(x => x.r < pres.min);
    if (a && falla(u.series) && falla(a.series) && i > 0) return { ...l[i - 1], nota: 'Dos sesiones sin llegar al mínimo: baja un escalón y afianza la técnica.' };
    return { ...l[i], nota: rir === 0 ? 'Mismo peso. Deja una o dos repeticiones sin hacer: llegar siempre al límite cansa más de lo que suma.' : `Mismo peso que la última vez. Busca una repetición más por serie, hasta ${pres.max}.` };
  };
  // Tras la primera serie de un ejercicio nuevo: peso para las siguientes
  const afinar = (e, kg, r, rir, pres, mat) => {
    const l = Motor.cargas(mat, e.eq, e.rusa), ideal = maximo(kg, r, rir) / (1 + (pres.max + 2) / 30);
    let i = l.findIndex(x => Math.abs(x.kg - kg) < .01); const j = l.indexOf(Motor.cercana(l, ideal * 1.02));
    let s = lim(j, Math.max(0, i - 3), Math.min(l.length - 1, i + 3)); // nunca más de tres escalones de golpe
    if (rir >= 4) s = Math.max(s, Math.min(i + 1, l.length - 1)); if (rir === 0 && r < pres.min) s = Math.min(s, Math.max(0, i - 1));
    return l[s];
  };

  /* ---------- Descanso: cómo llegas hoy ---------- */
  const disposicion = (p, f = Motor.hoy()) => {
    const c = p.chk?.[f]; if (!c) return null;
    const pts = (c.h >= 7 ? 2 : c.h >= 6 ? 1 : 0) + c.e + (2 - c.a);
    const n = c.h < 5 && c.e === 0 || c.e === 0 && c.a === 2 ? 'parar' : pts <= 2 ? 'baja' : pts <= 4 ? 'media' : 'alta';
    return { n, c, t: { alta: 'Llegas fresco', media: 'Llegas normal', baja: 'Llegas justo', parar: 'Hoy toca recuperar' }[n], d: { alta: 'Buen día para intentar subir peso o repeticiones.', media: 'Haz la sesión tal cual.', baja: 'La app quita una serie por ejercicio y no sube pesos.', parar: 'Movilidad, un paseo y dormir pronto rinden más que otra sesión dura.' }[n] };
  };
  const sueno = (p, dias = 7, f = Motor.hoy()) => { const v = []; for (let i = 0; i < dias; i++) { const c = p.chk?.[Motor.mas(f, -i)]; if (c) v.push(c.h); } return v.length ? { media: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null; };

  /* ---------- Huecos de cada sesión y candidatos (! carga la lumbar, @ escalera según nivel) ---------- */
  const HUECO = {
    rodilla: ['sentBarra', 'goblet', 'sentFrontal', 'sentSumo'], rodilla1: ['bulgara', 'subida', 'zancada', 'zancadaBarra'], rodilla1b: ['zancada', 'zancadaLat', 'bulgara', 'subida'],
    cadera: ['rdl', 'pmBarra!', 'rdl1', 'pullthrough'], gluteo: ['hipthrust', 'hipthrust1', 'abdGoma', 'patadaGluteo'], gluteob: ['hipthrust', 'swing!', 'puente1', 'rdl1'], isquios1: ['curlFemGoma', 'curlFemTob'], gemelo: ['gemelo', 'gemelo1'],
    empujeH: ['pressBanca', 'press1', 'pressSuelo', 'flexGoma'], empujeH2: ['@flexion', 'pressInc', 'aperturas', 'pressGoma'], empujeH2b: ['pressInc', 'pressSuelo', '@flexion', 'aperturas'],
    empujeV: ['militar', 'hombro1', 'pushPress', 'arnold'], empujeV2: ['hombro1', 'arnold', 'militarGoma'], hombro: ['laterales', 'frontal', 'arnold'], post: ['facepull', 'aperturaGoma', 'pajaro', 'rotExt'],
    tironH: ['remo1', 'remoBarra!', 'remoPecho', 'remoSup!'], tironHb: ['remoBarra!', 'remoPecho', 'remoAlto', 'remoGoma'], tironV: ['jalonGoma', 'pulloverGoma', 'pullover', 'jalon1'],
    biceps: ['curl', 'martillo', 'curlConc', 'curlPar'], triceps: ['triceps', 'frances', 'pressCerrado', 'patadaTri', 'rompe'],
    core1: ['pallof', 'planchaToques', 'lenador', 'giroRuso!'], core1b: ['planchaLat', 'birddog', 'granjero', 'lenador'], core2: ['@plancha', 'elevTumbado', 'crunchGoma', 'hollow'], core2b: ['deadbug', 'crunchBici', 'osoPl', 'comando'],
    pTiron: ['@dominada', 'domSup', '@dominada', 'domNeg'], pTiron2: ['remoInv', 'remoAlto'], pEmpuje: ['fondos', '@flexion', 'fondosBanco'], pEmpuje2: ['@flexion', 'flexDiam', 'flexGoma'], pPierna: ['paseoZancada', 'bulgaraC', 'subida', 'pistol'], pPierna2: ['bulgaraC', 'gemelo1', 'puente1'], pPulso: ['saltoBanco', 'burpee', 'sentSalto', 'skipping'], pHombro: ['pike', 'militarGoma'], pCore: ['rodillas', 'lsit', 'elevPiernas', 'escaladores'],
    // Embarazo y posparto
    eMov: ['gato', 'rotTor', 'marcha'], ePierna: ['sentBanco', 'sentGoma', 'sentSumo', 'sentCorp'], eTiron: ['remo1', 'remoGoma', 'remoAlto'], eEmpuje: ['flexInc', 'pressGoma', 'flexPared'], eGluteo: ['almeja', 'abdGoma', 'patadaGluteo', 'abdTob', 'puente'], eHombro: ['hombro1', 'militarGoma', 'laterales', 'facepull'], eBrazo: ['curlPar', 'triceps', 'martillo', 'aperturaGoma'], eCore: ['pallof', 'birddog'], eFin: ['respira']
  };
  const SES = {
    A: { n: 'Cuerpo entero A', d: 'Sentadilla, empuje y remo', h: ['rodilla', 'empujeH', 'tironH', 'gluteo', 'empujeV2', 'core1', 'core2'] },
    B: { n: 'Cuerpo entero B', d: 'Cadera, hombro y jalón', h: ['cadera', 'empujeV', 'tironV', 'rodilla1', 'empujeH2', 'post', 'core1b'] },
    C: { n: 'Cuerpo entero C', d: 'Zancada, pecho y brazos', h: ['rodilla1b', 'empujeH2b', 'tironHb', 'gluteob', 'hombro', 'biceps', 'triceps', 'core2b'] },
    T: { n: 'Torso 1', d: 'Pecho y espalda', h: ['empujeH', 'tironH', 'empujeV2', 'tironV', 'hombro', 'biceps', 'triceps'] },
    P: { n: 'Pierna 1', d: 'Sentadilla y glúteo', h: ['rodilla', 'cadera', 'rodilla1b', 'gluteo', 'gemelo', 'core2'] },
    U: { n: 'Torso 2', d: 'Hombro y dorsal', h: ['empujeV', 'tironV', 'empujeH2', 'tironHb', 'post', 'triceps', 'biceps'] },
    Q: { n: 'Pierna 2', d: 'Cadera y zancada', h: ['cadera', 'rodilla1', 'gluteob', 'isquios1', 'gemelo', 'core1'] },
    X: { n: 'Parque A', d: 'Dominadas, fondos y pierna', h: ['pTiron', 'pEmpuje', 'pPierna', 'pTiron2', 'pHombro', 'pCore'] },
    Y: { n: 'Parque B', d: 'Remo, flexiones y pulso', h: ['pTiron2', 'pEmpuje2', 'pPierna2', 'pTiron', 'pPulso', 'pCore'] }
  };
  const ciclo = (p, lugar) => { if (lugar === 'parque') return ['X', 'Y']; const d = Object.values(p.semana).filter(x => x === 'casa' || x === 'parque').length; return d >= 4 ? ['T', 'P', 'U', 'Q'] : ['A', 'B', 'C']; };
  const letraToca = (p, lugar) => { const c = ciclo(p, lugar), pre = lugar === 'parque' ? 'parque-' : 'casa-'; const u = p.entrenos.filter(e => e.ses?.startsWith(pre) && c.includes(e.ses.slice(pre.length))).pop(); return u ? c[(c.indexOf(u.ses.slice(pre.length)) + 1) % c.length] : c[0]; };
  // Qué versión de una escalera (flexiones, plancha, dominadas) va con esta persona
  const version = (p, fam) => {
    const l = Object.values(EJ).filter(x => x.fam === fam).sort((a, b) => a.niv - b.niv), con = l.filter(x => Motor.historial(p, x.id).length);
    if (con.length) { const u = con.map(e => ({ e, h: Motor.historial(p, e.id) })).sort((a, b) => a.h[a.h.length - 1].f < b.h[b.h.length - 1].f ? -1 : 1).pop(), s = u.h[u.h.length - 1].series; const i = l.indexOf(u.e), tope = u.e.reps?.[1] ?? u.e.seg?.[1]; return (s.length >= 2 && s.every(x => x.r >= tope) && l[i + 1]) || u.e; }
    const r = mejorRep(p, fam), n = r !== null && CORTES[fam] ? nivelRep(p, fam, r) : p.nivel;
    const niv = { flexion: p.sexo === 'h' ? [3, 4, 5] : [2, 3, 4], plancha: [1, 2, 3], dominada: p.sexo === 'h' ? [2, 3, 4] : [1, 2, 3], sentadilla: [1, 2, 3] }[fam][n];
    return l.find(x => x.niv === niv) || l[0];
  };
  const bloque = (p, f = Motor.hoy()) => Math.max(0, Math.floor(Motor.dias(p.prog?.ini || f, f) / 28));
  const vale = (p, e, mat, lugar) => e && haceFalta(e, mat) && apto(p, e) && (!lugar || lugar !== 'parque' || e.lug.includes('p')) && e.dif <= p.nivel + 3;
  const candidatos = (p, hueco, mat, lugar) => {
    const r = [];
    for (let x of HUECO[hueco]) { const malo = x.endsWith('!'); x = x.replace('!', ''); const e = x[0] === '@' ? version(p, x.slice(1)) : EJ[x]; if (vale(p, e, mat, lugar) && !(malo && p.lumbar) && !r.includes(e.id)) r.push(e.id); }
    return r;
  };
  const armar = (p, letra, huecos, mat, lugar, giro) => {
    const b = bloque(p), sem = p.prog?.semilla?.[letra] || 0, ids = [];
    huecos.forEach((h, i) => {
      const cam = p.prog?.cambios?.[letra + i];
      if (cam && cam.b === b && EJ[cam.id] && apto(p, EJ[cam.id])) { ids.push(cam.id); return; }
      const c = candidatos(p, h, mat, lugar).filter(x => !ids.includes(x)); if (c.length) ids.push(c[(b + sem + (giro || 0)) % c.length]); else ids.push(null);
    });
    return ids;
  };

  /* ---------- Sesiones preparadas ---------- */
  const S = (id, n, d, lug, ej, op = {}) => ({ id, n, d, lug, tipo: 'fuerza', ej: ej.map(x => typeof x === 'string' ? { id: x } : x), ...op });
  const LISTAS = [
    S('empuje', 'Empuje', 'Pecho, hombro y tríceps', 'c', ['press1', 'militar', 'pressInc', 'laterales', 'triceps', 'flexion']),
    S('tiron', 'Tirón', 'Espalda y bíceps', 'c', ['remo1', 'jalonGoma', 'remoPecho', 'facepull', 'curl', 'martillo']),
    S('pierna', 'Pierna completa', 'Sentadilla, cadera y gemelo', 'c', ['goblet', 'rdl', 'bulgara', 'hipthrust', 'curlFemGoma', 'gemelo']),
    S('gluteo', 'Glúteo', 'Cadera con barra y goma', 'c', ['hipthrust', 'rdl1', 'sentSumo', 'abdGoma', 'patadaGluteo', 'puente1']),
    S('brazos', 'Brazos y hombros', 'Bíceps, tríceps y deltoides', 'c', ['curl', 'frances', 'curlConc', 'pressCerrado', 'laterales', 'pajaro']),
    S('barra', 'Solo barra', 'Cinco básicos y a casa', 'c', ['sentFrontal', 'militar', 'remoBarra', 'pmBarra', 'pressCerrado']),
    S('gomas', 'Solo gomas', 'Cabe en una mochila', 'cp', ['sentGoma', 'pressGoma', 'remoAlto', 'militarGoma', 'buenosGoma', 'curlGoma', 'triceps']),
    S('nada', 'Sin material', 'Para hacer donde sea', 'cp', ['sentCorp', 'flexion', 'puente1', 'bulgaraC', 'fondosBanco', 'superman', 'plancha']),
    S('core', 'Abdomen y espalda sana', 'Estabilidad, sin castigar la lumbar', 'cp', ['deadbug', 'birddog', 'pallof', 'planchaLat', 'osoPl', 'superman']),
    S('expres', 'Exprés', 'Cuatro ejercicios para días sin tiempo', 'c', ['goblet', 'press1', 'remo1', 'plancha'], { corta: 1 }),
    S('circuito', 'Circuito en casa', '40 segundos de trabajo y 20 de pausa', 'c', ['sentCorp', 'flexInc', 'swing', 'escaladores', 'zancada', 'boxeo'], { tipo: 'circuito', vueltas: 4, trabajo: 40, pausa: 20 }),
    S('tabata', 'Pulso arriba', '20 segundos a tope y 10 de pausa', 'cp', ['jumping', 'escaladores', 'sentSalto', 'skipping'], { tipo: 'circuito', vueltas: 4, trabajo: 20, pausa: 10 }),
    S('calibasica', 'Calistenia básica', 'Para empezar en el parque', 'p', ['remoInv', 'domNeg', 'flexInc', 'subida', 'fondosBanco', 'colgado', 'escaladores']),
    S('califuerza', 'Calistenia de fuerza', 'Pocas repeticiones, mucho control', 'p', ['dominada', 'fondos', 'pistol', 'flexPies', 'domSup', 'lsit']),
    S('caliparque', 'Circuito de parque', 'Vueltas seguidas, 30 y 15 segundos', 'p', ['paseoZancada', 'flexion', 'saltoBanco', 'remoInv', 'burpee', 'planchaToques'], { tipo: 'circuito', vueltas: 4, trabajo: 30, pausa: 15 }),
    S('movilidad', 'Movilidad completa', 'Doce minutos de cabeza a tobillos', 'cp', ['cuello', 'angeles', 'gato', 'rotTor', 'estocadaGiro', 'sentProf', 'perro', 'nino'], { tipo: 'circuito', vueltas: 1, trabajo: 45, pausa: 10, calma: 1 }),
    S('estirar', 'Estiramientos', 'Para después de entrenar o antes de dormir', 'cp', ['estCuad', 'estIsquio', 'estFlexor', 'estGluteo', 'estPecho', 'nino'], { tipo: 'circuito', vueltas: 1, trabajo: 40, pausa: 10, calma: 1 }),
    S('jornada', 'Después del trabajo', 'Espalda, hombros y antebrazos cargados', 'c', ['antebrazo', 'cuello', 'angeles', 'estPecho', 'gato', 'rodPecho', 'piernasAlto'], { tipo: 'circuito', vueltas: 1, trabajo: 45, pausa: 10, calma: 1 }),
    S('emov', 'Movilidad en el embarazo', 'Suave, sin tumbarse boca arriba', 'c', ['marcha', 'circBrazos', 'gato', 'rotTor', 'estFlexor', 'mariposa', 'nino', 'respira'], { tipo: 'circuito', vueltas: 1, trabajo: 45, pausa: 15, calma: 1, emb: 1 })
  ];
  const B = (t, min, e) => ({ t, min, e }), rep = (n, ...b) => Array.from({ length: n }, () => b).flat();
  const CARRERA = [
    { id: 'rodaje', n: 'Rodaje suave', d: 'Pudiendo hablar todo el rato', fig: 'correr', bl: [B('Trote muy suave', 5, 1), B('Ritmo cómodo', 20, 2), B('Afloja', 5, 1)] },
    { id: 'andacorre', n: 'Caminar y correr', d: 'Para volver a correr', fig: 'correr', bl: [B('Camina', 5, 1), ...rep(6, B('Corre suave', 2, 2), B('Camina', 2, 1)), B('Camina', 3, 1)] },
    { id: 'series', n: 'Series', d: 'Seis rectas fuertes', fig: 'correr', bl: [B('Trote', 8, 1), ...rep(6, B('Fuerte', 1.5, 3), B('Trote', 1.5, 1)), B('Afloja', 5, 1)] },
    { id: 'fartlek', n: 'Fartlek', d: 'Cambios de ritmo largos', fig: 'correr', bl: [B('Trote', 6, 1), ...rep(4, B('Vivo', 3, 3), B('Cómodo', 2, 2)), B('Afloja', 4, 1)] },
    { id: 'cuestas', n: 'Cuestas', d: 'Fuerza de pierna sin pesas', fig: 'correr', bl: [B('Trote', 8, 1), ...rep(8, B('Sube fuerte', .5, 3), B('Baja andando', 1.5, 1)), B('Afloja', 5, 1)] }
  ];

  /* ---------- Calentamiento y vuelta a la calma, distintos cada vez ---------- */
  const rota = (l, k, n = 1) => l.length ? Array.from({ length: Math.min(n, l.length) }, (_, i) => l[(k + i) % l.length]) : [];
  const TXT = e => e.seg ? `${e.seg[0]} segundos${e.lado ? ' por lado' : ''}` : `${(e.reps || [10])[0]}${e.lado ? ' por lado' : ' veces'}`;
  const calentar = (p, ids, lugar, mat) => {
    const k = p.entrenos.length, ok = l => l.filter(i => EJ[i] && apto(p, EJ[i]) && haceFalta(EJ[i], mat)), mg = new Set(ids.flatMap(i => EJ[i]?.mg || [])), r = [];
    const esp = especial(p);
    if (lugar !== 'parque') r.push(...rota(ok(esp ? ['marcha'] : ['marcha', 'jumping', 'boxeo', 'inchworm']), k));
    if (p.lumbar && !esp) r.push(...rota(ok(['gato', 'birddog', 'puente', 'deadbug']), k, 3));
    if (['pierna', 'gluteo', 'isquios'].some(m => mg.has(m))) r.push(...rota(ok(['balancePierna', 'estocadaGiro', 'sentProf', 'sentCorp']), k, p.lumbar ? 1 : 2));
    if (['pecho', 'espalda', 'hombro'].some(m => mg.has(m))) r.push(...rota(ok(['circBrazos', 'dislocGoma', 'aperturaGoma', 'angeles', 'rotExt']), k, 2));
    return [...new Set(r)].filter(i => !ids.includes(i)).map(id => ({ id, t: TXT(EJ[id]) }));
  };
  const ESTIRA = { pierna: ['estCuad', 'estFlexor'], isquios: ['estIsquio', 'perro'], gluteo: ['estGluteo', 'mariposa'], pecho: ['estPecho'], espalda: ['nino', 'rodPecho'], hombro: ['angeles', 'estPecho'], gemelo: ['estGemelo'], biceps: ['antebrazo'], triceps: ['cuello'] };
  const calma = (p, ids, mat) => { const c = {}; for (const i of ids) (EJ[i]?.mg || []).forEach((m, k) => c[m] = (c[m] || 0) + (k ? .5 : 1)); const r = []; for (const m of Object.keys(c).sort((a, b) => c[b] - c[a])) { const e = (ESTIRA[m] || []).filter(i => apto(p, EJ[i]) && haceFalta(EJ[i], mat) && !r.includes(i)); if (e.length && r.length < 3) r.push(e[p.entrenos.length % e.length]); } return r.map(id => ({ id, t: TXT(EJ[id]) })); };

  /* ---------- Preparar una sesión para una persona ---------- */
  const prepara = (p, s, mat, disp) => {
    const suave = especial(p), pp = Motor.posparto(p), fase0 = pp && pp.fase === 0, baja = !suave && disp && ['baja', 'parar'].includes(disp.n) && !s.entera, fuera = [];
    const ej = s.ej.map((x, pos) => ({ ...x, pos })).filter(x => { const e = EJ[x.id]; if (!e) return false; if (!apto(p, e)) { fuera.push(e.n); return false; } return true; }).map(x => {
      const e = EJ[x.id], pres = { ...Motor.prescribir(e, suave ? 'suave' : p.objetivo, suave ? 0 : nivelEn(p, e)) };
      if (s.corta) { pres.series = Math.min(pres.series, 2); pres.desc = Math.min(pres.desc, 60); }
      if (x.s) pres.series = x.s; if (x.r) { pres.min = x.r[0]; pres.max = x.r[1]; }
      if (baja && pres.series > 2) pres.series--;
      const c = fase0 ? { kg: 0, nota: '' } : carga(p, e, pres, mat, { suave, factor: .7, baja });
      return { id: x.id, pos: x.pos, pres, carga: c, sinPeso: !!fase0 };
    });
    return { ...s, ej, fuera, suave, baja };
  };
  const minutos = ej => Math.round(ej.reduce((m, x) => { const e = EJ[x.id], v = (x.pres.unidad === 's' ? x.pres.max : x.pres.max * 3.2) * (e.lado ? 2 : 1); return m + x.pres.series * (v + x.pres.desc) / 60 + 1; }, 0));
  // Si no hay tiempo, se quita de abajo arriba y se respetan los tres primeros
  const recortar = (ej, min) => { const r = [...ej]; while (r.length > 3 && minutos(r) > min) { r.splice(r.length > 4 ? r.length - 2 : r.length - 1, 1); } if (minutos(r) > min) for (const x of r) if (x.pres.series > 2) x.pres = { ...x.pres, series: x.pres.series - 1 }; return r; };
  const seriesMusculo = ej => { const c = {}; for (const x of ej) (EJ[x.id]?.mg || []).forEach((m, i) => { if (m !== 'mov') c[m] = (c[m] || 0) + (x.n ?? x.pres?.series ?? 0) * (i ? .5 : 1); }); return c; };
  const semanaMusculo = (p, f = Motor.hoy(), d = 7) => seriesMusculo(p.entrenos.filter(e => { const k = Motor.dias(e.f, f); return k >= 0 && k < d && e.ej; }).flatMap(e => Object.entries(e.ej).map(([id, s]) => ({ id, n: s.length }))));

  /* ---------- Pilares y constancia ---------- */
  const pilares = (p, f, tipo, m, tot) => {
    const c = p.chk?.[f], hecho = p.entrenos.some(e => e.f === f), toca = ['casa', 'parque', 'bici'].includes(tipo), kc = tot.kcal / m.kcal;
    return {
      comida: { v: lim(Math.min(kc, (tot.p / m.p) * 1.05), 0, 1), ok: kc >= .9 && kc <= 1.12 && tot.p >= m.p * .9 },
      entreno: { v: hecho ? 1 : toca ? 0 : 1, ok: hecho || !toca, toca, hecho },
      descanso: { v: c ? lim(c.h / 7.5, 0, 1) : 0, ok: !!c && c.h >= 7, c }
    };
  };

  /* ---------- Consejo del día: uno solo, el que más pesa ---------- */
  const consejo = (p, x) => {
    const { hora, tipo, m, tot, disp, hecho, proxima, ultimos } = x, toca = ['casa', 'parque', 'bici'].includes(tipo), falta = Math.round(m.p - tot.p), esp = especial(p), s7 = sueno(p);
    if (!disp && hora < 15) return { t: '¿Cómo has dormido?', d: 'Con las horas y cómo te notas, la app ajusta el entreno de hoy.', b: ['Apuntarlo', 'hoja', 'descanso'] };
    if (disp?.n === 'parar' && toca && !hecho) return { t: 'Hoy recuperar rinde más', d: 'Poco descanso y agujetas: cambia las pesas por movilidad.', b: ['Ver movilidad', 'verSesion', esp ? 'emov' : 'movilidad'] };
    if (hecho && falta > 20 && hora >= 12) return { t: `Has entrenado: te faltan ${falta} g de proteína`, d: `Repártelos en lo que queda de día. ${proxima ? 'La propuesta de ' + proxima.n.toLowerCase() + ' ya lo tiene en cuenta.' : ''}`, b: ['Ver comidas', 'tab', 'comida'] };
    if (toca && !hecho && hora >= 15 && hora < 20 && proxima?.n === 'Merienda') return { t: 'Entrenas luego: merienda con hidratos', d: 'Entre una y dos horas antes. La de hoy ya lleva más.', b: ['Ver la merienda', 'irComida', '3'] };
    if (ultimos.dias >= 3 && ultimos.media < .85 && !esp) return { t: 'Estás comiendo menos de lo que gastas', d: `Media del ${Math.round(ultimos.media * 100)} % de tu objetivo en los últimos días. Así cuesta recuperarse${p.objetivo === 'musculo' ? ' y no se gana músculo' : ''}.`, b: ['Ver comidas', 'tab', 'comida'] };
    if (s7 && s7.n >= 3 && s7.media < 6.5) return { t: `Duermes ${n1(Math.round(s7.media * 10) / 10)} horas de media`, d: 'Por debajo de siete cuesta más recuperarse y se tiene más hambre. Adelanta la cena o deja la pantalla media hora antes.', b: ['Respirar 3 minutos', 'ficha', 'piernasAlto'] };
    if (!esp && !(p.pruebas || []).length && p.entrenos.length < 6) return { t: 'Mide tu nivel en 15 minutos', d: 'Una serie de cada gesto básico y la app calcula tus pesos en todos los demás.', b: ['Hacer la prueba', 'prueba', ''] };
    const ult = p.entrenos[p.entrenos.length - 1];
    if (!esp && ult && Motor.dias(ult.f, Motor.hoy()) >= 7) return { t: 'Una semana sin entrenar', d: 'Vuelve con algo corto: veinte minutos cuentan.', b: ['Sesión exprés', 'verSesion', 'expres'] };
    if (disp?.n === 'alta' && toca && !hecho) return { t: 'Vienes descansado', d: 'Buen día para intentar una repetición más o un disco más.' };
    if (falta > 25 && hora >= 19) return { t: `Te faltan ${falta} g de proteína`, d: 'Un yogur alto en proteína o un par de huevos lo acercan.', b: ['Ver la cena', 'irComida', '4'] };
    return { t: 'Vas en equilibrio', d: toca && !hecho ? 'Come, entrena y duerme: hoy toca lo segundo.' : 'Come bien y duerme: el músculo se construye hoy.' };
  };
  return { apto, especial, haceFalta, capacidad, nivelGrupo, nivelEn, nivelRep, resumenNivel, nivelGlobal, CORTES, maximo, carga, afinar, kgPara, disposicion, sueno, HUECO, SES, LISTAS, CARRERA, ciclo, letraToca, version, bloque, candidatos, armar, calentar, calma, prepara, minutos, recortar, seriesMusculo, semanaMusculo, pilares, consejo, grupoDe, fuerza, GRUPOS };
})();
if (typeof module !== 'undefined') module.exports = Plan;
