// motor.js: todos los cálculos (calorías, platos, discos, progresión). Sin pantalla.
'use strict';
const Motor = (() => {
  const DIA = 864e5;
  const aFecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoy = () => iso(new Date());
  const dias = (a, b) => Math.round((aFecha(b) - aFecha(a)) / DIA);
  const mas = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); };
  const lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const red = (x, p = 1) => Math.round(x / p) * p;

  /* ---------- Persona ---------- */
  const edad = (nac, f = hoy()) => {
    const n = aFecha(nac), h = aFecha(f);
    let e = h.getFullYear() - n.getFullYear();
    if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) e--;
    return e;
  };
  const pesoActual = p => p.pesos.length ? p.pesos[p.pesos.length - 1].kg : 0;
  const imc = (kg, cm) => kg / (cm / 100) ** 2;

  // Embarazo: semana a partir de la fecha probable de parto (semana 40)
  const gestacion = (p, f = hoy()) => {
    if (p.situacion !== 'embarazo' || !p.fpp) return null;
    const d = 280 - dias(f, p.fpp);
    const sem = Math.floor(d / 7);
    return { sem, trim: sem < 14 ? 1 : sem < 28 ? 2 : 3, pasada: d > 294, invalida: d < 0 };
  };
  const posparto = (p, f = hoy()) => {
    if (p.situacion !== 'posparto' || !p.parto) return null;
    const sem = Math.max(0, Math.floor(dias(p.parto, f) / 7));
    let fase = sem < 6 ? 0 : sem < 12 ? 1 : 2;
    if (!p.okMedico) fase = 0;
    return { sem, fase };
  };

  /* ---------- Tipos de día ---------- */
  const TIPOS = {
    casa: { n: 'Pesas en casa', c: 'Casa' },
    parque: { n: 'Parque', c: 'Parque' },
    bici: { n: 'Bici estática', c: 'Bici' },
    activo: { n: 'Día activo', c: 'Activo' },
    descanso: { n: 'Descanso', c: 'Descanso' }
  };
  // Gasto extra de cada tipo de día: (MET − 1) × kg × horas
  const gastoSesion = (tipo, kg, suave) => {
    const b = {
      casa: suave ? [[3.5, 40]] : [[5, 60]],
      parque: suave ? [[3.5, 40]] : [[9.8, 20], [6, 45]],
      bici: suave ? [[4, 30]] : [[6.8, 40]],
      activo: [[3, 90]], descanso: []
    }[tipo] || [];
    return b.reduce((s, [met, min]) => s + (met - 1) * kg * min / 60, 0);
  };

  const METS = { casa: 5, parque: 6.5, bici: 6.8, correr: 9, circuito: 7, calma: 2.5 };

  const OBJ = {
    musculo: { n: 'Coger masa', d: 'Superávit pequeño y pesas progresivas' },
    tonificar: { n: 'Tonificar', d: 'Ganar músculo perdiendo algo de grasa' },
    perder: { n: 'Perder grasa', d: 'Déficit moderado sin perder músculo' },
    mantener: { n: 'Mantener y rendir', d: 'Mismo peso, más fuerza y fondo' }
  };

  /* ---------- Calorías y macros ---------- */
  const calcular = (p, tipo = 'descanso', f = hoy(), hecho = null) => {
    const avisos = [], pasos = [];
    const g = gestacion(p, f), pp = posparto(p, f);
    const kg = g && p.pesoPrevio ? p.pesoPrevio : pesoActual(p);
    const ed = edad(p.nacimiento, f);
    const reposo = 10 * kg + 6.25 * p.altura - 5 * ed + (p.sexo === 'h' ? 5 : -161);
    pasos.push({ t: 'En reposo (Mifflin-St Jeor)', k: reposo, d: `10 × ${n1(kg)} kg + 6,25 × ${p.altura} cm − 5 × ${ed} años ${p.sexo === 'h' ? '+ 5' : '− 161'}` });
    const vida = reposo * (p.trabajo - 1);
    pasos.push({ t: 'Tu día a día', k: vida, d: `reposo × ${n1(p.trabajo)}` });
    const suave = !!g || (pp && pp.fase < 2);
    let ses = gastoSesion(tipo, kg, suave);
    if (hecho && hecho.length) {
      ses = hecho.reduce((s, x) => s + ((suave ? 3.5 : METS[x.k] || 5) - 1) * kg * lim(x.min || 0, 0, 150) / 60, 0) + (tipo === 'activo' ? gastoSesion('activo', kg) : 0);
      pasos.push({ t: 'Tu entreno de hoy', k: ses, d: `${hecho.reduce((s, x) => s + (x.min || 0), 0)} minutos reales` });
    } else if (ses) pasos.push({ t: TIPOS[tipo].n, k: ses, d: 'gasto estimado de la sesión' });
    let kcal = reposo + vida + ses;
    const gasto = kcal;
    let suelo = Math.max(reposo, p.sexo === 'h' ? 1500 : 1300);
    let obj = p.objetivo, bloqueado = null;
    const lac = pp && p.lactancia !== 'no' ? p.lactancia : null;

    if (g) {
      const e = [70, 260, 500][g.trim - 1];
      kcal += e; suelo = kcal;
      pasos.push({ t: `Embarazo, trimestre ${g.trim}`, k: e, d: 'media de la EFSA' });
      if (obj !== 'embarazo') bloqueado = 'Durante el embarazo no hay déficit ni superávit por objetivo.';
      obj = 'embarazo';
    } else {
      if (lac) {
        const meses6 = pp.sem < 26;
        const e = lac === 'exclusiva' ? (meses6 ? 500 : 400) : 250;
        kcal += e; suelo = Math.max(suelo, 1800);
        pasos.push({ t: lac === 'exclusiva' ? 'Lactancia exclusiva' : 'Lactancia mixta', k: e, d: lac === 'exclusiva' ? (meses6 ? 'EFSA, primeros 6 meses' : 'a partir de 6 meses') : 'estimación: depende de cuántas tomas' });
      }
      const flaco = imc(kg, p.altura) < 18.5;
      let a = 0;
      if (obj === 'perder') a = -Math.min(500, kcal * .18);
      if (obj === 'tonificar') a = -Math.min(250, kcal * .08);
      if (obj === 'musculo') a = lim(kcal * .10, 200, 350);
      if (a < 0 && flaco) { a = 0; bloqueado = 'Tu peso ya está por debajo de lo recomendable para tu altura: no se aplica déficit.'; }
      if (a < 0 && pp && pp.sem < 8) { a = 0; bloqueado = 'En las primeras 8 semanas tras el parto no se aplica déficit.'; }
      else if (a < 0 && lac) a = Math.max(a, -300);
      if (a) pasos.push({ t: OBJ[obj].n, k: a, d: a > 0 ? 'superávit' : 'déficit' });
      kcal += a;
      if (p.ajuste) { kcal += p.ajuste; pasos.push({ t: 'Corrección por tu peso real', k: p.ajuste, d: 'según cómo evoluciona la báscula' }); }
      if (kcal < suelo) { pasos.push({ t: 'Mínimo de seguridad', k: suelo - kcal, d: lac ? 'por debajo de 1.800 kcal puede bajar la leche' : 'nunca por debajo de tu gasto en reposo' }); kcal = suelo; }
    }
    if (bloqueado) avisos.push(bloqueado);
    kcal = red(kcal, 10);

    // Proteína por kg de peso; con IMC alto se usa un peso de referencia
    const ref = Math.min(kg, 28 * (p.altura / 100) ** 2);
    let gkg = { musculo: 2, perder: 2, tonificar: 1.9, mantener: 1.6 }[obj] || 1.5;
    let prot = gkg * ref;
    if (g) prot = Math.max(1.5 * ref, .83 * ref + [1, 9, 28][g.trim - 1]);
    else if (lac) prot = Math.max(prot, 1.5 * ref, .83 * ref + 19);
    else if (p.protKg) prot = p.protKg * ref;
    prot = Math.min(prot, kcal * .35 / 4);
    let gra = Math.max(kcal * (g || lac ? .30 : .28) / 9, .8 * ref);
    let hid = (kcal - prot * 4 - gra * 9) / 4;
    const minH = g ? 175 : lac ? 210 : 130;
    if (hid < minH) { gra = Math.max(kcal * .22 / 9, gra - (minH - hid) * 4 / 9); hid = (kcal - prot * 4 - gra * 9) / 4; }
    return {
      kcal, p: Math.round(prot), g: Math.round(gra), c: Math.round(hid), gasto: Math.round(gasto), reposo: Math.round(reposo),
      pasos: pasos.map(x => ({ ...x, k: Math.round(x.k) })), avisos, objetivo: obj, g_kg: prot / ref, gestacion: g, posparto: pp, lactancia: lac, kg
    };
  };
  const n1 = x => String(Math.round(x * 100) / 100).replace('.', ',');

  /* ---------- Reparto por comidas ---------- */
  const COMIDAS = ['Desayuno', 'Media mañana', 'Comida', 'Merienda', 'Cena'];
  const reparto = (m, tipo) => {
    const ent = ['casa', 'parque', 'bici'].includes(tipo);
    const P = [.25, .08, .32, .10, .25];
    const C = ent ? [.25, .10, .30, .17, .18] : [.27, .12, .31, .12, .18];
    const G = ent ? [.24, .16, .28, .06, .26] : [.22, .14, .30, .12, .22];
    return COMIDAS.map((n, i) => {
      const p = m.p * P[i], c = m.c * C[i], g = m.g * G[i];
      return { n, p, c, g, kcal: 4 * p + 4 * c + 9 * g };
    });
  };

  // Resuelve gramos de proteína, hidrato y grasa para clavar los macros de una comida
  // sel: { prot, hidr, grasa, extra }. El extra solo entra si el hidrato principal ya llega a una ración grande
  const montarPlato = (obj, sel, fijos, G) => {
    const x = G[sel.prot], y = G[sel.hidr], z = G[sel.grasa], w = sel.extra ? G[sel.extra] : null;
    let P = obj.p, C = obj.c, F = obj.g;
    for (const f of fijos) { P -= G[f.id].p * f.g / 100; C -= G[f.id].c * f.g / 100; F -= G[f.id].g * f.g / 100; }
    let a = 0, b = 0, c = 0, d = 0;
    const wp = w ? w.p : 0, wc = w ? w.c : 0, wg = w ? w.g : 0;
    for (let i = 0; i < 80; i++) {
      a = lim((P - (b * y.p + c * z.p + d * wp) / 100) * 100 / x.p, x.min || 0, x.max || 300);
      const falta = (C - (a * x.c + c * z.c) / 100) * 100;
      b = lim(falta / y.c, 0, y.max || 400);
      d = w ? lim((falta - b * y.c) / wc, 0, w.max || 200) : 0;
      if (d < 20) d = 0;
      c = lim((F - (a * x.g + b * y.g + d * wg) / 100) * 100 / z.g, 0, z.max || 60);
    }
    const fila = (id, g, hueco) => {
      const q = G[id];
      let gr = q.ud ? Math.round(g / q.ud) * q.ud : red(g, g < 40 ? 5 : 10);
      return { id, hueco, g: gr, uds: q.ud ? Math.round(gr / q.ud) : null };
    };
    const filas = [fila(sel.prot, a, 'prot'), fila(sel.hidr, b, 'hidr')];
    if (d) filas.push(fila(sel.extra, d, null));
    filas.push(fila(sel.grasa, c, 'grasa'));
    for (const f of fijos) filas.push({ id: f.id, hueco: null, g: f.g, uds: null });
    const vis = filas.filter(f => f.g > 0);
    const t = vis.reduce((s, f) => { const q = G[f.id], k = f.g / 100; s.p += q.p * k; s.c += q.c * k; s.g += q.g * k; return s; }, { p: 0, c: 0, g: 0 });
    t.kcal = 4 * t.p + 4 * t.c + 9 * t.g;
    return { filas: vis, total: t };
  };

  /* ---------- Comprobar etiquetas: ¿cuadran las calorías con los macros? ---------- */
  const comprobar = ({ kcal, p, c, g }) => {
    const est = 4 * p + 4 * c + 9 * g;
    const tol = v => Math.max(12, v * .2);
    if (!kcal && !est) return { ok: true, est };
    if (Math.abs(est - kcal) <= tol(Math.max(kcal, est * .5))) return { ok: true, est };
    if (est > 20 && Math.abs(est * 4.184 - kcal) < est * 4.184 * .12) return { ok: false, est, tipo: 'kj', arreglo: { kcal: Math.round(est), p, c, g } };
    let mejor = null;
    for (let m = 1; m < 8; m++) {
      const v = { p: m & 1 ? p / 10 : p, c: m & 2 ? c / 10 : c, g: m & 4 ? g / 10 : g };
      if ((m & 1 && !p) || (m & 2 && !c) || (m & 4 && !g)) continue;
      const e = 4 * v.p + 4 * v.c + 9 * v.g, dif = Math.abs(e - kcal);
      if (dif <= Math.max(5, kcal * .1) && (!mejor || dif < mejor.dif)) mejor = { dif, v };
    }
    if (mejor) return { ok: false, est, tipo: 'coma', arreglo: { kcal, ...mejor.v } };
    return { ok: false, est, tipo: 'nocuadra' };
  };

  /* ---------- Discos y cargas ---------- */
  // Pesos que se pueden montar de verdad con los discos que hay
  const cargas = (mat, eq, conKB) => {
    const den = Object.entries(mat.discos).map(([k, n]) => [Number(k), n]).filter(([, n]) => n > 0).sort((a, b) => b[0] - a[0]);
    const porLado = eq === 'par' ? 4 : 2, base = eq === 'barra' ? mat.barra : mat.mango;
    let comb = [[]];
    for (const [k, n] of den) {
      const m = Math.floor(n / porLado), sig = [];
      for (const c of comb) for (let i = 0; i <= m; i++) sig.push([...c, ...Array(i).fill(k)]);
      comb = sig;
    }
    const res = new Map();
    for (const lado of comb) {
      const kg = Math.round((base + 2 * lado.reduce((s, x) => s + x, 0)) * 100) / 100;
      if (!res.has(kg) || res.get(kg).lado.length > lado.length) res.set(kg, { kg, lado });
    }
    if (eq !== 'barra') for (const k of mat.fijas) res.set(k, { kg: k, lado: null, fija: true });
    if (eq === 'una' && conKB) for (const k of mat.rusas) res.set(k, { kg: k, lado: null, rusa: true });
    return [...res.values()].sort((a, b) => a.kg - b.kg);
  };
  const cercana = (lista, kg) => lista.reduce((m, x) => x.kg <= kg + .01 && x.kg > m.kg ? x : m, lista[0]);
  const conKg = (lista, kg) => lista.find(x => Math.abs(x.kg - kg) < .01) || null;

  /* ---------- Series y progresión ---------- */
  const PRES = {
    musculo: { pri: [4, 6, 10, 150], acc: [3, 10, 15, 90], core: [3, 45] },
    tonificar: { pri: [3, 8, 12, 90], acc: [3, 12, 15, 60], core: [3, 45] },
    perder: { pri: [3, 8, 12, 75], acc: [2, 12, 15, 60], core: [2, 30] },
    mantener: { pri: [3, 6, 10, 120], acc: [2, 10, 15, 75], core: [2, 45] },
    suave: { pri: [2, 10, 12, 90], acc: [2, 10, 15, 60], core: [2, 45] }
  };
  const prescribir = (ej, modo, nivel) => {
    const r = PRES[modo] || PRES.mantener;
    const [s, a, b, d] = r[ej.rol === 'pri' ? 'pri' : 'acc'];
    let series = s;
    if (nivel === 0 && modo !== 'suave') series = Math.max(2, s - 1);
    if (ej.rol === 'mov') return { series: 1, min: ej.seg ? ej.seg[0] : (ej.reps || [10, 12])[0], max: ej.seg ? ej.seg[1] : (ej.reps || [10, 12])[1], desc: 15, unidad: ej.seg ? 's' : 'reps' };
    if (ej.seg) return { series: r.core[0], min: ej.seg[0], max: ej.seg[1], desc: r.core[1], unidad: 's' };
    if (ej.reps) return { series, min: ej.reps[0], max: ej.reps[1], desc: ej.rol === 'core' ? r.core[1] : d, unidad: 'reps' };
    return { series, min: a, max: b, desc: d, unidad: 'reps' };
  };
  // Lo hecho en modo suave (embarazo, posparto) no se mezcla con lo normal, y lo anterior al parto no cuenta para cargar
  const historial = (p, id, suave = false, todo = false) => p.entrenos.filter(e => e.ej && e.ej[id] && e.ej[id].length && (todo || (!!e.suave === suave && !(p.sexo === 'm' && p.parto && e.f < p.parto)))).map(e => ({ f: e.f, series: e.ej[id], rir: e.rir?.[id] }));

  // Qué peso poner hoy: doble progresión con los pesos que se pueden montar
  const pesoDeHoy = (p, ej, pres, mat, factor = 1) => {
    if (ej.eq === 'corporal' || ej.eq === 'tob') return { kg: 0, nota: '' };
    if (ej.eq === 'goma') {
      const g = mat.gomas; if (!g.length) return { goma: null, nota: '' };
      const h = historial(p, ej.id, factor < 1), u = h[h.length - 1];
      let i = p.sexo === 'h' && factor === 1 ? Math.min(1, g.length - 1) : 0, nota = '';
      if (u) {
        i = lim(u.series[0].goma ?? i, 0, g.length - 1);
        if (u.series.length >= pres.series && u.series.every(s => s.r >= pres.max)) {
          if (i < g.length - 1 && factor === 1) { i++; nota = 'Subes de goma: la última vez completaste todas las series.'; }
          else nota = 'Separa más los pies del anclaje para tensar más la goma.';
        }
      }
      return { goma: i, nota };
    }
    const lista = cargas(mat, ej.eq, ej.rusa);
    const h = historial(p, ej.id, factor < 1), u = h[h.length - 1];
    const kgP = pesoActual(p);
    if (!u) {
      const niv = [1, 1.3, 1.6][p.nivel];
      const c = cercana(lista, Math.min(ej.ini * kgP * niv * (p.sexo === 'h' ? 1 : ej.fm) * factor * (p.lumbar && ej.carga ? .75 : 1), ej.tope || 999));
      return { ...c, nota: 'Primera vez: ajusta el peso para acabar cada serie pudiendo hacer 2 o 3 más.' };
    }
    const kg = Math.max(...u.series.map(s => s.kg));
    let i = lista.findIndex(x => Math.abs(x.kg - kg) < .01);
    if (i < 0) i = lista.indexOf(cercana(lista, kg));
    const cumple = u.series.length >= pres.series && u.series.every(s => s.r >= pres.max && Math.abs(s.kg - kg) < .01);
    const falla = s => s.some(x => x.r < pres.min);
    const ant = h[h.length - 2];
    if (cumple && factor === 1) {
      if (i >= lista.length - 1) return { ...lista[i], tope: true, nota: 'Ya usas todo el peso que tienes aquí. Baja en 3 segundos, pausa 1 abajo, o pasa a una versión a una pierna o un brazo.' };
      return { ...lista[i + 1], sube: true, nota: `Subes de ${n1(kg)} a ${n1(lista[i + 1].kg)} kg: la última vez llegaste a ${pres.max} en todas.` };
    }
    if (ant && falla(u.series) && falla(ant.series) && i > 0) return { ...lista[i - 1], nota: 'Dos sesiones sin llegar al mínimo: baja un escalón y consolida la técnica.' };
    if (cumple) return { ...lista[i], nota: 'Mantén este peso. Ahora no toca apretar.' };
    return { ...lista[i], nota: `Mismo peso que la última vez. Busca una repetición más por serie, hasta ${pres.max}.` };
  };

  /* ---------- Tendencia del peso y corrección de calorías ---------- */
  const tendencia = (pesos, f = hoy()) => {
    const d = pesos.filter(x => dias(x.f, f) <= 28 && dias(x.f, f) >= 0).map(x => [-dias(x.f, f), x.kg]);
    if (d.length < 4 || d[d.length - 1][0] - d[0][0] < 13) return null;
    const mx = d.reduce((s, x) => s + x[0], 0) / d.length, my = d.reduce((s, x) => s + x[1], 0) / d.length;
    const m = d.reduce((s, x) => s + (x[0] - mx) * (x[1] - my), 0) / d.reduce((s, x) => s + (x[0] - mx) ** 2, 0);
    return { kgSem: m * 7, pct: m * 7 / my * 100, n: d.length };
  };
  const RITMO = { musculo: [.1, .6], perder: [-1, -.25], tonificar: [-.5, .1], mantener: [-.2, .2] };
  const correccion = (p, f = hoy()) => {
    const g = gestacion(p, f); if (g) return { estado: 'embarazo' };
    const t = tendencia(p.pesos, f); if (!t) return { estado: 'faltan' };
    const pp = posparto(p, f);
    if (pp && pp.sem < 8) return { estado: 'posparto', t };
    if (p.ajusteF && dias(p.ajusteF, f) < 14) return { estado: 'espera', t, dias: 14 - dias(p.ajusteF, f) };
    const lac = pp && p.lactancia !== 'no';
    const [a, b] = RITMO[p.objetivo] || RITMO.mantener;
    if (t.pct < a) return { estado: 'cambiar', t, k: 120, por: t.kgSem < 0 ? 'Estás bajando más rápido de lo previsto.' : 'Estás subiendo más despacio de lo previsto.' };
    if (t.pct > b && !lac) return { estado: 'cambiar', t, k: -120, por: t.kgSem > 0 ? 'Estás subiendo más rápido de lo previsto.' : 'Estás bajando más despacio de lo previsto.' };
    return { estado: 'bien', t };
  };

  return { hoy, iso, dias, mas, aFecha, edad, imc, pesoActual, gestacion, posparto, TIPOS, OBJ, calcular, COMIDAS, reparto, montarPlato, comprobar, cargas, cercana, conKg, prescribir, pesoDeHoy, historial, tendencia, correccion, RITMO, n1, lim, red, gastoSesion };
})();
if (typeof module !== 'undefined') module.exports = Motor;
