// entreno.js: pestaña Entreno. Sesión de hoy, biblioteca, sesiones y ejercicios propios, prueba de nivel, descanso y modo entrenar.
'use strict';
const crearEntreno = K => {
  const { P, ui, esc, num, n0, ico, pl, $, abrir, cerrar, pintar, pintaHoja, guardar, brindis, fechaTxt, tipoDia, cabeza, op } = K;
  const EJ = Datos.EJ, CARDIO = Datos.CARDIO, n1 = Motor.n1, mat = () => K.db.material, hoy = () => Motor.hoy();
  const nom = id => esc(EJ[id]?.n || 'Ejercicio borrado');
  const fotos = id => K.db.fotos?.[id];
  const mini = id => `<span class="mini">${EJ[id] ? Figuras.demo(EJ[id], fotos(id)) : ''}</span>`;
  const sinTildes = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const chip = (a, x, on, t) => `<button type="button" class="chip" data-a="${a}" data-x="${x}" aria-pressed="${!!on}">${t}</button>`;

  /* ---------- Textos de carga ---------- */
  const cargaTxt = (id, c, sinPeso) => { const e = EJ[id]; if (!e || !c) return ''; if (sinPeso || e.eq === 'corporal') return e.rol === 'mov' ? '' : 'Tu peso'; if (e.eq === 'tob') return 'Tobillera'; if (e.eq === 'goma') return 'Goma ' + esc(String(mat().gomas[c.goma] ?? '').toLowerCase()); return (e.eq === 'par' ? '2 × ' : '') + n1(c.kg) + ' kg'; };
  const presTxt = (id, r) => `${r.series} × ${r.min === r.max ? r.min : `${r.min} a ${r.max}`}${r.unidad === 's' ? ' s' : ''}${EJ[id]?.lado ? ' por lado' : ''}`;
  const montajeTxt = (id, c) => {
    const e = EJ[id]; if (!c || c.kg === undefined || !['barra', 'par', 'una'].includes(e.eq)) return '';
    if (c.rusa) return 'La pesa de ' + n1(c.kg) + ' kg'; if (c.fija) return e.eq === 'par' ? 'Las dos mancuernas compactas' : 'Una mancuerna compacta';
    if (!c.lado) return ''; if (!c.lado.length) return e.eq === 'barra' ? 'La barra sola' : 'El mango solo';
    return `Discos por lado: ${c.lado.map(n1).join(' + ')}${e.eq === 'par' ? ' en cada una' : ''}`;
  };
  const COL = { 10: '#14857a', 5: '#e9e4d4', 2.5: '#c0402c', 1: '#1d4fb8' };
  const dibujoDiscos = (id, c) => {
    if (!c?.lado) return '';
    let x = 118; const ds = c.lado.map(k => { const h = Math.min(66, 26 + k * 4), w = k >= 5 ? 15 : 11; const s = `<rect x="${x}" y="${36 - h / 2}" width="${w}" height="${h}" rx="2.5" fill="${COL[k] || '#77797e'}" stroke="var(--linea)"/><text x="${x + w / 2}" y="81" text-anchor="middle" font-size="12" fill="currentColor">${n1(k)}</text>`; x += w + 9; return s; }).join('');
    return `<svg class="discos" viewBox="0 0 250 88" role="img" aria-label="${esc(montajeTxt(id, c))}"><rect x="0" y="33" width="112" height="6" rx="2" fill="var(--gris)"/><rect x="108" y="27" width="7" height="18" rx="2" fill="var(--gris)"/><rect x="113" y="32" width="${Math.max(60, x - 105)}" height="8" rx="2" fill="var(--gris)"/>${ds}</svg>`;
  };

  /* ---------- Qué sesión toca ---------- */
  const EMB_H = ['eMov', 'ePierna', 'eTiron', 'eEmpuje', 'eGluteo', 'eHombro', 'eBrazo', 'eCore', 'eFin'];
  const cardio = (b, x = {}) => ({ tipo: 'cardio', n: b.n, d: b.d, bl: b.bl, min: Math.round(b.bl.reduce((s, y) => s + y.min, 0)), ...x });
  const lugarHoy = p => { const t = tipoDia(p, hoy()); return ui.lugar || (['casa', 'parque', 'bici'].includes(t) ? t : 'casa'); };
  const sesionHoy = (p, lugar, letra) => {
    const g = Motor.gestacion(p), pp = Motor.posparto(p), k = pp && pp.fase < 2, giro = p.entrenos.filter(e => e.suave).length + (p.prog?.semilla?.e || 0);
    if (g) {
      if (!p.okMedico) return { tipo: 'bloqueo', n: 'Falta el visto bueno', texto: 'Antes de entrenar embarazada, confirma con tu matrona o ginecólogo que no tienes ninguna contraindicación. La parte de comida funciona igual.' };
      if (lugar === 'parque') return cardio(Datos.ANDAR, { ses: 'paseo', fig: 'caminar', lug: 'parque', k: 'calma' });
      if (lugar === 'bici') return cardio(Datos.BICI.suave, { ses: 'bici', fig: 'bici', lug: 'bici', k: 'bici' });
      return { tipo: 'fuerza', ses: 'embarazo-' + g.trim, letra: 'e', lug: 'casa', n: 'Fuerza en el embarazo', d: `Trimestre ${g.trim}. Esfuerzo de 5 o 6 sobre 10: siempre pudiendo hablar, sin aguantar la respiración.`, ej: Plan.armar(p, 'e', EMB_H, mat(), 'casa', giro).map(id => ({ id })) };
    }
    if (k) {
      if (pp.fase === 0) {
        if (lugar === 'parque') return cardio({ n: 'Paseo', d: 'Empieza con 10 minutos y suma cuando te encuentres bien.', bl: [{ t: 'Paseo tranquilo', min: 10, e: 1 }] }, { ses: 'paseo', fig: 'caminar', lug: 'parque', k: 'calma' });
        if (lugar === 'bici') return { tipo: 'bloqueo', posparto: true, n: 'La bici, después de la revisión', texto: 'Hasta la revisión posparto y con 6 semanas cumplidas, la app solo propone respiración, suelo pélvico, movilidad y paseos.' };
        return { tipo: 'fuerza', ses: 'posparto-0', lug: 'casa', n: 'Recuperación posparto', d: `Semana ${pp.sem} tras el parto. Sin peso y sin dolor.`, ej: ['respira', 'gato', 'angeles', 'puente', 'sentBanco', 'estPecho'].filter(id => Plan.apto(p, EJ[id])).map(id => ({ id })), nota: pp.sem >= 6 && !p.okMedico ? 'Cuando pases la revisión posparto, márcalo en tu ficha y se abre la fuerza.' : '' };
      }
      if (lugar === 'parque') return cardio(Datos.ANDAR, { ses: 'paseo', fig: 'caminar', lug: 'parque', k: 'calma' });
      if (lugar === 'bici') return cardio(Datos.BICI.suave, { ses: 'bici', fig: 'bici', lug: 'bici', k: 'bici' });
      return { tipo: 'fuerza', ses: 'posparto-1', letra: 'e', lug: 'casa', n: 'Vuelta a la fuerza', d: `Semana ${pp.sem} tras el parto. Si notas pesadez abajo, escapes o que la barriga se abomba, para y baja un nivel.`, ej: Plan.armar(p, 'e', [...EMB_H.slice(0, 8), 'core2b', 'eFin'], mat(), 'casa', giro).map(id => ({ id })) };
    }
    if (lugar === 'bici') return cardio(Datos.BICI[p.objetivo], { ses: 'bici', fig: 'bici', lug: 'bici', k: 'bici' });
    const c = Plan.ciclo(p, lugar), l = c.includes(letra) ? letra : Plan.letraToca(p, lugar), S = Plan.SES[l];
    const bici = lugar === 'casa' ? { tonificar: 10, perder: 20 }[p.objetivo] : 0;
    return { tipo: 'fuerza', ses: lugar + '-' + l, letra: l, letras: c, lug: lugar, n: S.n, d: S.d, auto: 1, ej: Plan.armar(p, l, S.h, mat(), lugar).map(id => ({ id })),
      nota: lugar === 'parque' ? (pp ? 'Vuelve a correr poco a poco, alternando con caminar. Si hay escapes o pesadez en el suelo pélvico, para y consúltalo.' : 'Ve corriendo suave unos 10 minutos: es tu calentamiento. Vuelve igual.') : bici ? `Al terminar, ${bici} minutos ${mat().bici ? 'de bici' : 'de caminata'} a ritmo de conversación.` : '' };
  };
  const disp = p => Plan.disposicion(p);
  const minDe = p => ui.min || p.min || 60;
  // Sesión con series, pesos y calentamiento para esta persona hoy
  const preparar = (p, s, entera) => {
    if (s.tipo === 'cardio' || s.tipo === 'bloqueo') return s;
    const r = Plan.prepara(p, { ...s, entera }, mat(), disp(p));
    if (s.tipo === 'fuerza' && s.auto) r.ej = Plan.recortar(r.ej, minDe(p));
    if (s.tipo === 'circuito') { r.min = Math.round(r.ej.length * s.vueltas * (s.trabajo + s.pausa) / 60); return r; }
    const ids = r.ej.map(x => x.id);
    r.cal = s.ses === 'posparto-0' ? [] : Plan.calentar(p, ids, s.lug, mat()); r.calma = s.ses === 'posparto-0' ? [] : Plan.calma(p, ids, mat());
    r.min = Plan.minutos(r.ej) + (r.cal.length ? 6 : 0); return r;
  };
  const buscaSesion = (p, id) => (p.sesiones || []).find(s => s.id === id) || Plan.LISTAS.find(s => s.id === id) || (() => { const c = Plan.CARRERA.find(x => x.id === id); if (c) return cardio(c, { id, ses: c.id, fig: c.fig, lug: 'parque', k: 'correr' }); const b = id.startsWith('bici-') && Datos.BICI[id.slice(5)]; return b ? cardio(b, { id, ses: 'bici', fig: 'bici', lug: 'bici', k: 'bici' }) : id === 'andar' ? cardio(Datos.ANDAR, { id, ses: 'paseo', fig: 'caminar', lug: 'parque', k: 'calma' }) : null; })();

  /* ================= Vista ================= */
  const vista = p => {
    const esp = Plan.especial(p), t = ui.ent || 'hoy', cur = K.db.enCurso && K.db.enCurso.p === p.id;
    return `<div class="cab-c">${K.barraSup(p)}<div class="ancho" style="padding-bottom:20px"><h1>Entreno</h1><p>${esp ? 'Adaptado a tu situación' : `Objetivo: ${Motor.OBJ[p.objetivo].n.toLowerCase()}`}</p></div></div><div class="greca"></div>
<div class="ancho" style="padding-top:18px">${cur ? `<div class="aviso" style="margin-bottom:18px"><b>Tienes un entreno a medias</b><button class="btn lleno" data-a="seguir">Seguir entrenando</button></div>` : ''}<div class="sub">${[['hoy', 'Para hoy'], ['sesiones', 'Sesiones'], ['ejercicios', 'Ejercicios']].map(([k, n]) => `<button data-a="ent" data-x="${k}" aria-pressed="${t === k}">${n}</button>`).join('')}</div>${{ hoy: verHoy, sesiones: verSesiones, ejercicios: verEjercicios }[t](p, esp)}</div>`;
  };
  const filaEj = (x, s, i) => `<div class="lin doble"><button data-a="ficha" data-x="${x.id}">${mini(x.id)}<span class="t"><b>${nom(x.id)}</b><small>${presTxt(x.id, x.pres)}</small></span><span class="gramos">${cargaTxt(x.id, x.carga, x.sinPeso)}</span></button>${s && s.letra ? `<button class="cambia" data-a="cambiar" data-x="${s.letra},${i},${x.id}" aria-label="Cambiar ${nom(x.id)}">${ico('cambiar')}</button>` : ''}</div>`;
  const listaCal = (l, t) => l?.length ? `<details class="aviso"><summary>${t}</summary><div class="lista">${l.map(c => `<button class="lin" data-a="ficha" data-x="${c.id}"><span class="mini" style="background:none">${Figuras.demo(EJ[c.id], fotos(c.id))}</span><span class="t"><b>${nom(c.id)}</b><small>${c.t}</small></span></button>`).join('')}</div></details>` : '';
  const avisoDisp = (p, r) => { const d = disp(p); if (r.suave || !d) return ''; return r.baja ? `<div class="aviso"><b>${d.t}</b><p class="peq">${n1(d.c.h)} h de sueño. He quitado una serie por ejercicio y hoy no suben los pesos.</p><button class="enlace" data-a="entera">Hacerla entera</button></div>` : ''; };
  const PARAR = `<section class="sec"><h3>Para y llama a tu matrona o a urgencias si notas</h3><ul class="pt" style="margin-top:10px">${Datos.PARAR.map(x => `<li>${x}</li>`).join('')}</ul></section>`;
  const bloqueo = s => `<div class="col"><h2>${s.n}</h2><p>${s.texto}</p>${s.posparto ? '' : '<button class="btn campo lleno" data-a="okMedico">Ya tengo el visto bueno</button>'}</div>`;

  const verHoy = (p, esp) => {
    const lugar = lugarHoy(p), s = sesionHoy(p, lugar, ui.letra), lug = `<div class="chips" style="margin-top:16px">${['casa', 'parque', 'bici'].filter(k => k !== 'bici' || mat().bici).map(k => chip('lugar', k, k === lugar, Motor.TIPOS[k].c)).join('')}</div>`;
    if (s.tipo === 'bloqueo') return `${lug}<section class="sec sin">${bloqueo(s)}</section>`;
    if (s.tipo === 'cardio') return `${lug}<section class="sec sin col">${detalleCardio(s)}<button class="btn campo lleno" data-a="empezar">Empezar</button></section>${esp ? PARAR : ''}`;
    const r = preparar(p, s, ui.entera), toca = s.letras && s.letra === Plan.letraToca(p, lugar);
    return `${lug}<section class="sec sin col">${s.letras ? `<div class="desl">${s.letras.map(l => chip('letra', l, l === s.letra, Plan.SES[l].n)).join('')}</div>` : ''}
<div><h2>${s.n}</h2><p class="gris">${s.d.replace(/\.$/, '')}. ${pl(r.min, 'minuto', 'minutos')}, ${pl(r.ej.length, 'ejercicio', 'ejercicios')}${toca ? '. Es la que toca' : ''}.</p></div>
${s.auto ? `<div class="desl"><span class="gris peq" style="align-self:center;flex:none">Tengo</span>${[30, 45, 60, 90].map(m => chip('min', m, m === minDe(p), m + ' min')).join('')}</div>` : ''}
${avisoDisp(p, r)}${listaCal(r.cal, 'Calentamiento, 6 minutos')}
<div class="lista">${r.ej.map(x => filaEj(x, s, x.pos)).join('')}</div>
${s.nota ? `<p class="aviso">${s.nota}</p>` : ''}
<button class="btn campo lleno" data-a="empezar">Empezar</button>${s.letra ? `<div class="dos"><button class="btn sec2 peque" style="width:100%" data-a="variar">Otra variante</button><button class="btn sec2 peque" style="width:100%" data-a="copiarHoy">Guardar como mía</button></div>` : ''}${s.auto ? '<p class="peq gris">Los ejercicios se mantienen cuatro semanas para que puedas progresar y luego rotan solos.</p>' : ''}</section>${esp ? PARAR : ''}`;
  };
  const detalleCardio = s => `<h2>${s.n}, ${s.min} minutos</h2><p>${s.d}${/\.$/.test(s.d) ? '' : '.'}</p>${bloques(s.bl, -1)}<div class="lista">${agrupa(s.bl).map(b => `<div class="lin"><span class="t"><b>${b.t}</b></span><span class="gramos">${b.x}</span></div>`).join('')}</div>`;
  const mt = m => m < 1 ? Math.round(m * 60) + ' s' : n1(m) + ' min';
  const agrupa = bl => { const r = []; for (let i = 0; i < bl.length; i++) { let n = 1; if (bl[i + 1]) while (bl[i + n * 2] && bl[i + n * 2].t === bl[i].t && bl[i + n * 2 + 1]?.t === bl[i + 1].t) n++; if (n > 1) { r.push({ t: `${n} veces: ${bl[i].t.toLowerCase()} y ${bl[i + 1].t.toLowerCase()}`, x: `${mt(bl[i].min)} + ${mt(bl[i + 1].min)}` }); i += n * 2 - 1; } else r.push({ t: bl[i].t, x: mt(bl[i].min) }); } return r; };
  const bloques = (bl, act) => `<div class="bloques" aria-hidden="true">${bl.map((b, i) => `<i class="${i < act ? 'h' : i === act || act < 0 && b.e === 3 ? 'a' : ''}" style="flex:${b.min};height:${b.e * 33}%"></i>`).join('')}</div>`;

  /* ---------- Sesiones ---------- */
  const filaSes = (p, s, mia) => { const r = preparar(p, s), n = r.ej?.length; return `<button class="lin" data-a="verSesion" data-x="${s.id}">${s.ej ? mini((r.ej[1] || r.ej[0] || s.ej[0])?.id) : `<span class="mini">${Figuras.quieta(CARDIO[s.fig].fig)}</span>`}<span class="t"><b>${esc(s.n)}</b><small>${s.d ? esc(s.d) : pl(n, 'ejercicio', 'ejercicios')}</small></span><span class="gris">${r.min} min</span></button>`; };
  const verSesiones = (p, esp) => {
    const f = ui.fses || 'todas', L = Plan.LISTAS;
    if (esp) {
      const s = sesionHoy(p, 'casa'); if (s.tipo === 'bloqueo') return `<section class="sec sin">${bloqueo(s)}</section>`;
      const l = [Motor.gestacion(p) ? L.find(x => x.id === 'emov') : null].filter(Boolean).filter(x => preparar(p, x).ej.length >= 4), g = Motor.gestacion(p) || Motor.posparto(p)?.fase === 1;
      return `<section class="sec sin col"><p class="gris">Solo lo que se puede hacer en tu situación. Lo demás vuelve cuando toque.</p><div class="lista">${l.map(x => filaSes(p, x)).join('')}${g ? filaSes(p, buscaSesion(p, 'andar')) + (mat().bici ? filaSes(p, buscaSesion(p, 'bici-suave')) : '') : ''}</div></section>${misSesiones(p)}`;
    }
    const G = { casa: ['En casa', L.filter(s => s.lug.includes('c') && !s.calma && !s.emb)], parque: ['En el parque', L.filter(s => s.lug.includes('p') && !s.calma)], cardio: ['Correr y bici', [...Plan.CARRERA.map(c => c.id), ...(mat().bici ? ['bici-musculo', 'bici-tonificar', 'bici-perder', 'bici-mantener'] : [])].map(i => buscaSesion(p, i))], calma: ['Movilidad y descanso', L.filter(s => s.calma && !s.emb)] };
    return `${misSesiones(p)}<section class="sec col"><div class="desl">${chip('fses', 'todas', f === 'todas', 'Todas')}${Object.entries(G).map(([k, [n]]) => chip('fses', k, f === k, n)).join('')}</div>${Object.entries(G).filter(([k]) => f === 'todas' || f === k).map(([k, [n, l]]) => `<div><h2>${n}</h2><div class="lista">${(k === 'parque' && f === 'todas' ? l.filter(s => s.lug === 'p') : l).map(s => filaSes(p, s)).join('')}</div></div>`).join('')}</section>`;
  };
  const misSesiones = p => { const l = p.sesiones || []; return `<section class="sec sin col">${l.length ? `<h2>Las mías</h2><div class="lista">${l.map(s => filaSes(p, s, 1)).join('')}</div>` : ''}<button class="btn campo lleno" data-a="crearSesion">Crear una sesión</button></section>`; };

  /* ---------- Ejercicios ---------- */
  const EQ = { barra: 'Barra', manc: 'Mancuerna o pesa', goma: 'Gomas', tob: 'Tobilleras', corporal: 'Sin material' };
  const eqDe = e => ['una', 'par'].includes(e.eq) ? 'manc' : e.eq;
  const filtrar = (p, f) => { const k = sinTildes(f.q || '').split(/\s+/).filter(Boolean); return Object.values(EJ).filter(e => !e.borrado && Plan.haceFalta(e, mat()) && k.every(w => sinTildes(e.n + ' ' + e.mus).includes(w)) && (!f.m || (f.m === 'mios' ? e.propio : e.mg.includes(f.m))) && (!f.eq || eqDe(e) === f.eq) && (!f.lug || e.lug.includes(f.lug)) && (!Plan.especial(p) || Plan.apto(p, e))).sort((a, b) => (b.propio ? 1 : 0) - (a.propio ? 1 : 0) || a.n.localeCompare(b.n, 'es')); };
  const filtros = (f, h = '') => `<input type="text" id="busca-ej${h}" placeholder="Busca un ejercicio" autocomplete="off" aria-label="Buscar ejercicio" value="${esc(f.q || '')}"><div class="desl">${chip('fej', 'm,', !f.m, 'Todo')}${Object.values(EJ).some(e => e.propio && !e.borrado) ? chip('fej', 'm,mios', f.m === 'mios', 'Míos') : ''}${Object.entries(Datos.MUSCULOS).map(([k, n]) => chip('fej', 'm,' + k, f.m === k, n)).join('')}</div><div class="desl">${chip('fej', 'lug,c', f.lug === 'c', 'Casa')}${chip('fej', 'lug,p', f.lug === 'p', 'Parque')}${Object.entries(EQ).map(([k, n]) => chip('fej', 'eq,' + k, f.eq === k, n)).join('')}</div>`;
  const resEj = (p, f, sel) => { const l = filtrar(p, f), n = f.n || 24; return `<p class="peq gris">${pl(l.length, 'ejercicio', 'ejercicios')}</p><div class="lista">${l.slice(0, n).map(e => sel ? `<button class="lin" data-a="marcaEj" data-x="${e.id}" aria-pressed="${sel.includes(e.id)}">${mini(e.id)}<span class="t"><b>${nom(e.id)}</b><small>${esc(e.mus)}</small></span><span class="marca">${ico('ok')}</span></button>` : `<button class="lin" data-a="ficha" data-x="${e.id}">${mini(e.id)}<span class="t"><b>${nom(e.id)}</b><small>${esc(e.mus)}</small></span><span class="gris peq">${EQ[eqDe(e)] || ''}</span></button>`).join('')}</div>${l.length > n ? '<button class="btn sec2 lleno" data-a="masEj">Ver más</button>' : ''}${l.length ? '' : '<p>No hay ninguno con esos filtros. Puedes crearlo tú.</p>'}`; };
  const verEjercicios = p => { const f = ui.fej ||= {}; return `<section class="sec sin col">${filtros(f)}<div id="res-ej" class="col">${resEj(p, f)}</div><button class="btn campo lleno" data-a="crearEj">Crear un ejercicio</button></section>`; };

  /* ================= Hojas ================= */
  const borrSes = s => ({ id: s?.id, n: s?.n || '', tipo: s?.tipo === 'circuito' ? 'circuito' : 'fuerza', vueltas: s?.vueltas || 4, trabajo: s?.trabajo || 40, pausa: s?.pausa || 20, ej: (s?.ej || []).map(x => ({ id: x.id, s: x.s || null, r: x.r || null })) });
  const falta = ej => {
    const c = {}; for (const x of ej) { const e = EJ[x.id]; if (!e) continue; const g = Plan.grupoDe(e), k = g.startsWith('empuje') || g === 'triceps' ? 'empuje' : g === 'tiron' || g === 'biceps' || g === 'post' ? 'tiron' : g === 'pierna' || g === 'cadera' ? g : g.startsWith('core') ? 'core' : null; if (k) c[k] = (c[k] || 0) + (x.pres?.series || 3); }
    const { empuje: a = 0, tiron: b = 0, pierna: d = 0, cadera: h = 0, core = 0 } = c;
    if (ej.length < 3) return 'Añade tres o cuatro ejercicios para empezar.';
    if (a >= b + 6) return 'La balanza se inclina hacia el empuje: añade algo de espalda.'; if (b >= a + 6) return 'La balanza se inclina hacia la espalda: añade algo de empuje.';
    if (d >= h + 6) return 'Mucha rodilla y poca cadera: añade peso muerto, puente o hip thrust.'; if (!core && ej.length > 4) return 'Está bien. Si te cabe, termina con algo de abdomen.';
    return 'Equilibrada.';
  };
  const HOJAS = {
    sesion: h => {
      const p = P(), s = buscaSesion(p, h.id); if (!s) return cabeza('Sesión') + '<p>Ya no existe.</p>';
      const mia = (p.sesiones || []).includes(s);
      if (s.tipo === 'cardio') return cabeza(s.n) + `<div class="col">${detalleCardio(s).replace(/^<h2>.*?<\/h2>/, `<p class="gris">${s.min} minutos</p>`)}</div><div class="pie"><button class="btn campo lleno" data-a="empezarSes" data-x="${s.id}">Empezar</button></div>`;
      const r = preparar(p, s, ui.entera), v = Object.entries(Plan.seriesMusculo(r.ej)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m]) => Datos.MUSCULOS[m].toLowerCase());
      return cabeza(esc(s.n)) + `<div class="col"><p class="gris">${r.min} minutos${s.tipo === 'circuito' ? `, ${pl(s.vueltas, 'vuelta', 'vueltas')} de ${s.trabajo} s y ${s.pausa} s de pausa` : v.length ? '. ' + v.join(', ').replace(/^./, x => x.toUpperCase()) : ''}</p>${s.tipo === 'fuerza' ? avisoDisp(p, r) : ''}${r.fuera.length ? `<p class="aviso peq">En tu situación actual quedan fuera: ${r.fuera.map(esc).join(', ').toLowerCase()}.</p>` : ''}${listaCal(r.cal, 'Calentamiento, 6 minutos')}<div class="lista">${r.ej.map(x => s.tipo === 'circuito' ? `<button class="lin" data-a="ficha" data-x="${x.id}">${mini(x.id)}<span class="t"><b>${nom(x.id)}</b><small>${esc(EJ[x.id].mus)}</small></span></button>` : filaEj(x)).join('')}</div></div><div class="pie"><button class="btn campo lleno" data-a="empezarSes" data-x="${s.id}" ${r.ej.length ? '' : 'disabled'}>Empezar</button>${mia ? `<div class="dos"><button class="btn sec2" data-a="editarSesion" data-x="${s.id}">Editar</button><button class="btn peligro" data-a="borrarSesion" data-x="${s.id}">Borrar</button></div>` : `<button class="btn sec2 lleno" data-a="editarSesion" data-x="${s.id}">Copiar y cambiar</button>`}</div>`;
    },
    editor: h => {
      const p = P(), b = h.b, r = Plan.prepara(p, { ...b, tipo: b.tipo }, mat(), null), cir = b.tipo === 'circuito', min = cir ? Math.round(b.ej.length * b.vueltas * (b.trabajo + b.pausa) / 60) : Plan.minutos(r.ej) + 6;
      const mas = (k, t, v, u) => `<div class="fila entre"><span>${t}</span><span class="paso2"><button type="button" class="mm p" data-a="edN" data-x="${k},-1" aria-label="Menos">−</button><b>${v}${u}</b><button type="button" class="mm p" data-a="edN" data-x="${k},1" aria-label="Más">+</button></span></div>`;
      return cabeza(b.id ? 'Editar sesión' : 'Sesión nueva') + `<div class="col">${K.campo('n', 'Nombre', b.n, '', '', 'Martes de espalda')}<div class="chips">${chip('edTipo', 'fuerza', !cir, 'Por series')}${chip('edTipo', 'circuito', cir, 'Circuito')}</div>${cir ? mas('vueltas', 'Vueltas', b.vueltas, '') + mas('trabajo', 'Trabajo', b.trabajo, ' s') + mas('pausa', 'Pausa', b.pausa, ' s') : ''}
<div class="aviso"><b>${b.ej.length ? `${pl(b.ej.length, 'ejercicio', 'ejercicios')}, unos ${min} minutos` : 'Aún vacía'}</b><p class="peq">${falta(r.ej)}</p></div>
<div class="lista">${b.ej.map((x, i) => { const q = r.ej.find(y => y.pos === i), ab = h.ab === i; return `<div style="border-bottom:1px solid var(--linea)"><button class="lin" style="border:0" data-a="edAbre" data-x="${i}" aria-expanded="${ab}">${mini(x.id)}<span class="t"><b>${nom(x.id)}</b><small>${cir || !q ? esc(EJ[x.id]?.mus || '') : presTxt(x.id, q.pres) + (x.s || x.r ? '' : ', automático')}</small></span><span class="cambia">${ico('abajo')}</span></button>${ab ? `<div class="col" style="padding-bottom:14px">${cir || !q ? '' : mas(`s${i}`, 'Series', q.pres.series, '') + mas(`r${i}`, q.pres.unidad === 's' ? 'Segundos' : 'Repeticiones', q.pres.min === q.pres.max ? q.pres.max : `${q.pres.min} a ${q.pres.max}`, '')}<div class="chips">${i ? chip('edMueve', i + ',-1', 0, 'Subir') : ''}${i < b.ej.length - 1 ? chip('edMueve', i + ',1', 0, 'Bajar') : ''}${x.s || x.r ? chip('edAuto', i, 0, 'Automático') : ''}${chip('edQuita', i, 0, 'Quitar')}</div></div>` : ''}</div>`; }).join('')}</div><button class="btn sec2 lleno" data-a="edAnade">Añadir ejercicios</button></div><div class="pie"><button class="btn campo lleno" data-a="guardarSesion">Guardar sesión</button></div>`;
    },
    elegirEj: h => { const f = h.f; return cabeza('Añadir ejercicios') + `<div class="col">${filtros(f, 2)}<div id="res-ej2" class="col">${resEj(P(), f, h.sel)}</div></div><div class="pie"><button class="btn campo lleno" data-a="edListo">${h.sel.length ? `Añadir ${h.sel.length}` : 'Volver'}</button></div>`; },
    cambiar: h => { const p = P(), l = alternativas(p, h.id, h.hueco); return cabeza('Cambiar por') + `<p class="gris">En lugar de ${nom(h.id).toLowerCase()}, para trabajar lo mismo.</p><div class="lista">${l.map(e => `<button class="lin" data-a="ponCambio" data-x="${e.id}">${mini(e.id)}<span class="t"><b>${nom(e.id)}</b><small>${esc(e.mus)}</small></span><span class="gris peq">${EQ[eqDe(e)]}</span></button>`).join('')}</div>`; },
    ficha: h => {
      const e = EJ[h.id]; if (!e) return cabeza('Ejercicio') + '<p>Ya no existe.</p>'; const p = P(), ap = Plan.apto(p, e), sv = Plan.especial(p); let rec = '';
      if (e.rol !== 'mov' && ap) { const pres = Motor.prescribir(e, sv ? 'suave' : p.objetivo, sv ? 0 : Plan.nivelEn(p, e)), c = Plan.carga(p, e, pres, mat(), { suave: sv, factor: .7 }); rec = `<div class="aviso"><b>Para ti: ${presTxt(e.id, pres)}${cargaTxt(e.id, c) ? ', ' + cargaTxt(e.id, c).toLowerCase() : ''}</b>${c.nota ? `<p class="peq">${esc(c.nota)}</p>` : ''}${montajeTxt(e.id, c) ? `<p class="peq gris">${montajeTxt(e.id, c)}</p>` : ''}</div>`; }
      const hs = Motor.historial(p, e.id, false, true), u = hs[hs.length - 1];
      return cabeza(esc(e.n)) + `<div class="escena" data-anima="${e.id}"></div><div class="grupo"><p class="gris">${esc(e.mus)}</p>${ap ? '' : '<p class="aviso">En tu situación actual la app no propone este ejercicio.</p>'}${rec}${u ? `<p class="peq">Última vez, ${fechaTxt(u.f).toLowerCase()}: ${u.series.map(s => (s.kg ? n1(s.kg) + ' kg × ' : '') + s.r).join(', ')}</p>` : ''}${e.pasos.length ? `<ol class="pt">${e.pasos.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${e.ojo ? `<p class="aviso">${esc(e.ojo)}</p>` : ''}<a class="enlace" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n + ' técnica correcta')}" target="_blank" rel="noopener">Buscar vídeos de este ejercicio</a></div>${h.fijo ? '' : `<div class="pie${ap ? ' dos' : ''}">${ap ? `<button class="btn sec2" data-a="aSesion" data-x="${e.id}">A una sesión</button>` : ''}<button class="btn sec2" data-a="editarEj" data-x="${e.id}">${e.propio ? 'Editar' : 'Copiar y cambiar'}</button></div>`}`;
    },
    aSesion: h => cabeza('¿A qué sesión?') + `<div class="lista">${(P().sesiones || []).map(s => `<button class="lin" data-a="meteEn" data-x="${s.id},${h.id}"><span class="t"><b>${esc(s.n)}</b><small>${pl(s.ej.length, 'ejercicio', 'ejercicios')}</small></span></button>`).join('')}</div><div class="pie"><button class="btn campo lleno" data-a="meteEn" data-x=",${h.id}">Crear una con este ejercicio</button></div>`,

    /* ---------- Crear un ejercicio ---------- */
    ejercicio: h => {
      const b = h.b, fs = b.fotos || [], est = { fig: b.fig };
      return cabeza(b.id && EJ[b.id]?.propio ? 'Editar ejercicio' : 'Ejercicio nuevo') + `<div class="grupo">${K.campo('n', 'Nombre', b.n, '', '', 'Sentadilla con garrafa')}</div>
<div class="grupo"><h3>Demostración</h3>${b.fig || fs.length ? `<div class="escena" data-anima="borrador"></div>` : '<p class="gris">Elige el movimiento que más se parece y la figura lo hará por ti. Luego puedes ajustarla o poner fotos.</p>'}
<button class="btn ${b.fig ? 'sec2' : 'campo'} lleno" data-a="ejBase">${b.fig ? 'Partir de otro movimiento' : 'Elegir a qué se parece'}</button>${b.fig ? '<button class="btn sec2 lleno" data-a="ejPostura">Ajustar la postura</button>' : ''}
<div class="dos"><label class="btn sec2 peque" style="width:100%" for="foto-0">${fs[0] ? 'Cambiar foto inicial' : 'Foto inicial'}</label><label class="btn sec2 peque" style="width:100%" for="foto-1">${fs[1] ? 'Cambiar foto final' : 'Foto final'}</label></div><input type="file" id="foto-0" accept="image/*" hidden><input type="file" id="foto-1" accept="image/*" hidden>${fs.length ? '<button class="enlace" data-a="ejSinFotos">Quitar las fotos y usar la figura</button>' : ''}</div>
<div class="grupo"><h3>¿Con qué se hace?</h3><div class="chips">${[['corporal', 'Sin material'], ['barra', 'Barra'], ['una', 'Una mancuerna o pesa'], ['par', 'Dos mancuernas'], ['goma', 'Goma'], ['tob', 'Tobilleras']].map(([k, t]) => chip('ejP', 'eq,' + k, b.eq === k, t)).join('')}</div></div>
<div class="grupo"><h3>¿Qué trabaja?</h3><p class="ayuda">El primero que marques cuenta como principal.</p><div class="chips">${Object.entries(Datos.MUSCULOS).map(([k, t]) => chip('ejM', k, b.mg.includes(k), t)).join('')}</div></div>
<div class="grupo"><h3>¿Cómo se cuenta?</h3><div class="chips">${chip('ejP', 'cuenta,reps', b.cuenta === 'reps', 'Repeticiones')}${chip('ejP', 'cuenta,seg', b.cuenta === 'seg', 'Segundos')}${chip('ejP', 'lado,', b.lado, 'Por cada lado')}</div><div class="dos">${K.campo('min', 'Desde', b.min, b.cuenta === 'seg' ? 's' : 'reps')}${K.campo('max', 'Hasta', b.max, b.cuenta === 'seg' ? 's' : 'reps')}</div></div>
<div class="grupo"><h3>¿Dónde?</h3><div class="chips">${chip('ejLug', 'c', b.lug.includes('c'), 'Casa')}${chip('ejLug', 'p', b.lug.includes('p'), 'Parque')}</div></div>
<details class="grupo"><summary>Instrucciones, opcional</summary><label class="lab"><span>Cómo se hace</span><textarea id="f-pasos" data-b="pasos" placeholder="Un paso por línea">${esc(b.pasos)}</textarea></label>${K.campo('ojo', 'Un consejo', b.ojo)}</details>
<div id="err" role="alert"></div><div class="pie"><button class="btn campo lleno" data-a="guardarEj">Guardar ejercicio</button>${b.id && EJ[b.id]?.propio ? '<button class="btn peligro lleno" data-a="borrarEj">Borrar ejercicio</button>' : ''}</div>`;
    },
    base: h => cabeza('¿A qué se parece?') + `<div class="col">${filtros(h.f, 2)}<div id="res-ej2" class="col">${resEj(P(), h.f).replaceAll('data-a="ficha"', 'data-a="ponBase"')}</div></div>`,
    postura: h => { const f = h.b.fig, z = h.pose, dos = !!f[z].m2, pie2 = !!f[z].p2, fo = f.fondo?.[0]?.[0] || ''; return cabeza('Ajustar la postura') + `<div class="col"><div class="sub" style="grid-template-columns:repeat(2,1fr)"><button data-a="poPose" data-x="a" aria-pressed="${z === 'a'}">Posición inicial</button><button data-a="poPose" data-x="b" aria-pressed="${z === 'b'}">Posición final</button></div><p class="peq gris">Arrastra los puntos: hombro, cadera, mano y pie. La otra posición se ve en sombra.</p><div class="lienzo" id="lienzo"></div>
<div class="chips">${chip('poGira', 'cd', 0, 'Girar codo')}${chip('poGira', 'rd', 0, 'Girar rodilla')}${chip('poExtra', 'm2', dos, 'Otro brazo')}${chip('poExtra', 'p2', pie2, 'Otra pierna')}</div>
<h3>Apoyo</h3><div class="chips">${[['', 'Nada'], ['banco', 'Banco'], ['cajon', 'Escalón'], ['barra', 'Barra alta'], ['pared', 'Pared']].map(([k, t]) => chip('poFondo', k, fo === k || (!k && !['banco', 'cajon', 'barra', 'pared'].includes(fo)), t)).join('')}</div>
${h.b.eq === 'goma' ? `<h3>La goma va anclada</h3><div class="chips">${[['50,90', 'A los pies'], ['66,4', 'Arriba'], ['92,30', 'Delante'], ['6,30', 'Detrás'], ['92,88', 'Abajo']].map(([k, t]) => chip('poGoma', k, String(f.goma) === k, t)).join('')}</div>` : ''}</div><div class="pie"><button class="btn campo lleno" data-a="poListo">Usar esta figura</button></div>`; },

    /* ---------- Descanso ---------- */
    descanso: h => { const b = h.b, d = Plan.disposicion({ chk: { [hoy()]: b } }); return cabeza('¿Cómo llegas hoy?') + `<div class="grupo"><h3>Horas de sueño</h3><div class="carga" style="border:0;padding:0"><button class="mm" data-a="chH" data-x="-.5" aria-label="Menos">−</button><div class="num">${n1(b.h)} h</div><button class="mm" data-a="chH" data-x=".5" aria-label="Más">+</button></div></div><div class="grupo"><h3>Energía</h3><div class="chips">${['Sin fuerzas', 'Normal', 'Con ganas'].map((t, i) => chip('ch', 'e,' + i, b.e === i, t)).join('')}</div></div><div class="grupo"><h3>Agujetas</h3><div class="chips">${['Ninguna', 'Algunas', 'Muchas'].map((t, i) => chip('ch', 'a,' + i, b.a === i, t)).join('')}</div></div><div class="aviso"><b>${d.t}</b><p class="peq">${Plan.especial(P()) ? 'Escucha al cuerpo: si hoy no apetece, un paseo o nada también está bien.' : d.d}</p></div><div class="pie"><button class="btn campo lleno" data-a="guardarChk">Guardar</button></div>`; },

    /* ---------- Prueba de nivel ---------- */
    prueba: h => pantallaPrueba(h),
    entrenar: () => pantalla(),
    entreno: h => { const e = P().entrenos.find(x => x.id === h.id); return cabeza(esc(e.titulo)) + `<p class="gris">${fechaTxt(e.f)}, ${e.min || '?'} minutos</p><div class="lista">${Object.entries(e.ej || {}).map(([id, s]) => `<div class="lin"><span class="t"><b>${nom(id)}</b><small>${s.map(x => (x.kg ? n1(x.kg) + ' kg × ' : '') + x.r).join(', ')}</small></span></div>`).join('')}</div><div class="pie"><button class="btn peligro lleno" data-a="borrarEntreno" data-x="${e.id}">Borrar este entreno</button></div>`; }
  };
  const alternativas = (p, id, hueco) => { const e = EJ[id], g = e && Plan.grupoDe(e), lug = lugarHoy(p) === 'parque' ? 'p' : 'c', c = hueco ? Plan.candidatos(p, hueco, mat(), lug === 'p' ? 'parque' : 'casa') : []; return Object.values(EJ).filter(x => x.id !== id && !x.borrado && Plan.haceFalta(x, mat()) && Plan.apto(p, x) && x.lug.includes(lug) && (c.includes(x.id) || Plan.grupoDe(x) === g || e && x.mg[0] === e.mg[0]) && (x.rol === 'mov') === (e?.rol === 'mov')).sort((a, b) => (c.includes(b.id) - c.includes(a.id)) || ((b.pat === e.pat) - (a.pat === e.pat)) || a.n.localeCompare(b.n, 'es')).slice(0, 24); };

  /* ================= Editor de postura ================= */
  // Pasa una figura del catálogo a posturas con puntos absolutos, que son las que se pueden arrastrar
  const suelta = fig => {
    const lim = z => { const r = {}; for (const k of ['c', 's', 'm', 'p', 'm2', 'p2', 'k', 'k2', 'h']) if (z[k]) r[k] = z[k].map(v => Math.round(v * 10) / 10); for (const k of ['cd', 'rd', 'cd2', 'rd2', 'ar']) r[k] = z[k]; return r; };
    const A = lim(Figuras.completar(fig.a)), B = fig.b ? lim(Figuras.final(fig)) : JSON.parse(JSON.stringify(A));
    A.m ||= [A.s[0] + 3, A.s[1] + 25]; B.m ||= [B.s[0] + 3, B.s[1] + 25]; A.p ||= [A.c[0], 88]; B.p ||= [B.c[0], 88];
    const { a, b, ...x } = fig; return JSON.parse(JSON.stringify({ ...x, a: A, b: B }));
  };
  // La figura lleva el material que se elija
  const viste = b => { const f = b.fig; if (!f) return; for (const k of ['eq', 'eq2', 'tob', 'delante', 'en']) delete f[k]; if (b.eq !== 'goma') for (const k of ['goma', 'goma2', 'gomaK', 'gomaP', 'gomaS', 'gomaMM', 'gomaMP']) delete f[k]; f.fondo = (f.fondo || []).filter(x => x[0] !== 'ancla'); if (b.eq === 'barra') { f.eq = f.frente ? 'mancF' : 'disco'; f.delante = 1; } if (['una', 'par'].includes(b.eq)) { f.eq = f.frente ? 'mancF' : 'manc'; f.delante = 1; if (f.frente && f.a.m2) f.eq2 = 1; } if (b.eq === 'tob') f.tob = 1; if (b.eq === 'goma' && !['goma', 'gomaK', 'gomaP', 'gomaS', 'gomaMM', 'gomaMP'].some(k => f[k])) f.goma = [50, 90]; if (f.goma && f.goma[1] < 86) f.fondo.push(['ancla', ...f.goma]); };
  const ASAS = [['s', 'Hombro'], ['c', 'Cadera'], ['m', 'Mano'], ['p', 'Pie'], ['m2', 'Otra mano'], ['p2', 'Otro pie']];
  const montaLienzo = () => {
    const h = ui.hoja, L = $('#lienzo'); if (!L) return; const f = h.b.fig, z = f[h.pose], otra = f[h.pose === 'a' ? 'b' : 'a'], NS = 'http://www.w3.org/2000/svg';
    const pinta = () => { G1.innerHTML = Figuras.base(f) + Figuras.cuerpo(Figuras.completar(otra), f, 'fant') + Figuras.cuerpo(Figuras.completar(z), f); };
    L.innerHTML = Figuras.marco('<g></g>'); const svg = L.firstChild, G1 = svg.firstChild; pinta();
    const punto = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(2, Math.min(98, q.x)), Math.max(-9, Math.min(90, q.y))]; };
    const asas = {};
    for (const [k, t] of ASAS) if (z[k]) {
      const g = document.createElementNS(NS, 'g'); g.innerHTML = `<circle class="asa-t" r="8"/><circle class="asa" r="3.4"/>`; g.setAttribute('aria-label', t); g.dataset.k = k; svg.append(g); asas[k] = g;
      const mueve = q => {
        q = q.map(v => Math.round(v * 10) / 10); const hd = z.h && [z.h[0] - z.s[0], z.h[1] - z.s[1]];
        if (k === 'c') { const d = [q[0] - z.c[0], q[1] - z.c[1]]; z.c = q; z.s = [z.s[0] + d[0], z.s[1] + d[1]]; delete z.k; delete z.k2; }
        else if (k === 's') { const dx = q[0] - z.c[0], dy = q[1] - z.c[1], d = Math.hypot(dx, dy) || 1; z.s = [z.c[0] + dx / d * Figuras.L.torso, z.c[1] + dy / d * Figuras.L.torso]; delete z.h; }
        else { z[k] = q; if (k === 'p') delete z.k; if (k === 'p2') delete z.k2; }
        if (z.h && hd) z.h = [z.s[0] + hd[0], z.s[1] + hd[1]]; pinta(); coloca();
      };
      g.addEventListener('pointerdown', e => { e.preventDefault(); g.setPointerCapture(e.pointerId); g.querySelector('.asa').classList.add('on'); h.tocada = 1; });
      g.addEventListener('pointermove', e => { if (g.hasPointerCapture(e.pointerId)) mueve(punto(e)); });
      const fin = () => g.querySelector('.asa').classList.remove('on'); g.addEventListener('pointerup', fin); g.addEventListener('pointercancel', fin);
    }
    const coloca = () => { const a = Figuras.articular(Figuras.completar(z)), pos = { ...z, m: a.br?.[1] || z.m, p: a.pi?.[1] || z.p, m2: a.br2?.[1] || z.m2, p2: a.pi2?.[1] || z.p2 }; for (const k in asas) asas[k].setAttribute('transform', `translate(${pos[k][0]} ${pos[k][1]})`); };
    coloca();
  };

  /* ================= Ejercicios propios ================= */
  const PAT = { pecho: 'empujeH', espalda: 'tironH', hombro: 'empujeV', biceps: 'biceps', triceps: 'triceps', pierna: 'rodilla', isquios: 'cadera', gluteo: 'gluteo', gemelo: 'gemelo', core: 'core2', cardio: 'cardio', mov: 'mov' };
  const borrEj = e => { const q = e && (e.reps || e.seg); return { id: e?.propio ? e.id : null, n: e ? (e.propio ? e.n : e.n + ' (mío)') : '', fig: e ? suelta(e.fig) : null, eq: e?.eq || 'corporal', mg: [...(e?.mg || [])], cuenta: e?.seg ? 'seg' : 'reps', min: String(q?.[0] ?? 10), max: String(q?.[1] ?? 15), lado: !!e?.lado, lug: e?.lug || 'c', pasos: (e?.pasos || []).join('\n'), ojo: e?.ojo || '', ini: e?.ini, fm: e?.fm, pat: e?.pat, fotos: e?.propio ? [...(fotos(e.id) || [])] : [] }; };
  const reducir = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const m = 420, k = Math.min(1, m / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .68)); }; i.onerror = no; i.src = u; });

  /* ================= Prueba de nivel ================= */
  const PRUEBA = ['goblet', 'press1', 'remo1', 'rdl', 'militar', 'flexion', 'plancha', 'dominada'];
  const nuevaPrueba = p => ({ t: 'prueba', i: -1, r: PRUEBA.map(id => { const e = EJ[id]; if (!Plan.fuerza(e)) return { id, r: id === 'plancha' ? 30 : id === 'dominada' ? 0 : 8 }; const c = Plan.carga(p, e, { series: 1, min: 8, max: 12 }, mat()); return { id, kg: c.kg, r: 10, rir: null }; }) });
  const RIR = [['0', 0], ['1 o 2', 1.5], ['3 o 4', 4], ['5 o más', 6]];
  const chipsRir = (a, v) => `<div class="chips">${RIR.map(([t, k]) => chip(a, k, v === k, t)).join('')}</div>`;
  const pasoBarra = (n, i, x = '') => `<div class="cab-c"><div class="ancho barra-s"><button class="ico" data-a="cerrar" aria-label="Salir">${ico('x')}</button><div class="pasos" aria-label="${i + 1} de ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'h' : k === i ? 'a' : ''}"></i>`).join('')}</div><span style="width:44px;text-align:end">${x || `${Math.min(i + 1, n)}/${n}`}</span></div></div>`;
  const barrasNivel = p => { const l = Plan.resumenNivel(p); return `<div class="lista">${l.map(x => `<div class="lin"><span class="t"><b>${x.t}</b><small>${x.n === null ? 'Sin medir' : ['Empezando', 'Intermedio', 'Avanzado'][x.n]}${x.rep !== undefined ? `, ${x.rep} ${x.u}` : x.de ? `, ${n1(x.de.kg)} kg × ${x.de.r} en ${nom(x.de.id).toLowerCase()}` : ''}</small></span><span class="nivel">${[0, 1, 2].map(k => `<i class="${x.n !== null && k <= x.n ? 's' : ''}"></i>`).join('')}</span></div>`).join('')}</div>`; };
  const pantallaPrueba = h => {
    const p = P(), n = h.r.length;
    if (h.i < 0) return `<div class="ent">${pasoBarra(n, -1, ' ')}<div class="ancho col" style="align-content:center;padding-block:26px"><h1>Tu primera toma</h1><p>Una sola serie de cada gesto. Calienta cinco minutos y para siempre <b>antes</b> de que la técnica se rompa: no se trata de llegar al límite.</p><p>Al terminar cada una dices cuántas más podrías haber hecho. Con eso la app estima tu fuerza y calcula pesos, series y repeticiones en todos los demás ejercicios.</p>${p.lumbar ? '<p class="aviso">Tienes marcada la zona lumbar: en el peso muerto quédate con peso cómodo, o sáltatelo.</p>' : ''}<p class="gris">Unos 15 minutos. Puedes saltarte lo que quieras.</p></div><div class="bajo"><div class="ancho" style="padding-block:14px"><button class="btn campo lleno" data-a="prSig" data-x="1">Empezar</button></div></div></div>`;
    if (h.i >= n) return `<div class="ent">${pasoBarra(n, n, ' ')}<div class="ancho" style="padding-block:24px"><h1>Tu punto de partida</h1><p class="gris" style="margin-block:8px 14px">Se afina solo con cada entreno.</p>${barrasNivel(p)}</div><div class="bajo"><div class="ancho" style="padding-block:14px"><button class="btn campo lleno" data-a="prFin">Ver mi sesión</button></div></div></div>`;
    const x = h.r[h.i], e = EJ[x.id], f = Plan.fuerza(e), l = f ? Motor.cargas(mat(), e.eq, e.rusa) : null, ix = f ? l.findIndex(y => Math.abs(y.kg - x.kg) < .01) : 0, u = e.seg ? 's' : 'reps';
    return `<div class="ent">${pasoBarra(n, h.i)}<div><div class="escena" data-anima="${x.id}"></div><div class="ancho col" style="padding-block:18px"><h1>${e.n}</h1><p class="gris">${f ? 'Entre 8 y 12 repeticiones, dejando alguna sin hacer.' : x.id === 'plancha' ? 'Aguanta hasta que la cadera se hunda.' : x.id === 'dominada' ? 'Si tienes barra a mano. Si no te sale ninguna, deja un 0.' : 'Las que salgan bien hechas.'}</p>${f ? `<div class="carga"><button class="mm" data-a="prKg" data-x="-1" ${ix <= 0 ? 'disabled' : ''} aria-label="Menos peso">−</button><div><div class="num">${cargaTxt(x.id, { kg: x.kg })}</div><p class="peq gris">${montajeTxt(x.id, l[ix])}</p></div><button class="mm" data-a="prKg" data-x="1" ${ix >= l.length - 1 ? 'disabled' : ''} aria-label="Más peso">+</button></div>` : ''}<div class="fila entre"><h3>${e.seg ? 'Segundos' : 'Repeticiones'}</h3><span class="paso2"><button class="mm p" data-a="prR" data-x="-1" aria-label="Menos">−</button><b class="num" style="font-size:24px">${x.r}</b><button class="mm p" data-a="prR" data-x="1" aria-label="Más">+</button></span></div>${f ? `<div class="rir"><b>¿Cuántas más podrías haber hecho?</b>${chipsRir('prRir', x.rir)}</div>` : ''}<details><summary>Cómo se hace</summary><ol class="pt">${e.pasos.map(t => `<li>${t}</li>`).join('')}</ol></details><p class="peq gris">${e.ojo}</p></div></div><div class="bajo"><div class="ancho dos" style="padding-block:12px"><button class="btn sec2" data-a="prSig" data-x="0">Saltar</button><button class="btn campo" data-a="prSig" data-x="1" ${f && x.rir === null ? 'disabled' : ''}>Siguiente</button></div></div></div>`;
  };

  /* ================= Modo entrenar ================= */
  let bucle = null, crono = null, audio = null, vela = null;
  const suena = () => { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { } };
  const pitar = (n = 2) => { try { navigator.vibrate?.([250, 120, 250]); } catch { } try { suena(); for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .28; o.frequency.value = 880; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .24); } } catch { } };
  const despierta = async () => { try { vela = await navigator.wakeLock?.request('screen'); } catch { } };
  const duerme = () => { vela?.release?.().catch(() => { }); vela = null; };
  const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const nuevoEj = (p, x, suave) => { const h = Motor.historial(p, x.id, suave), u = h[h.length - 1]?.series; return { id: x.id, pres: x.pres, carga: x.carga, sinPeso: x.sinPeso, series: Array.from({ length: x.pres.series }, (_, i) => ({ r: x.carga.sube || !u ? x.pres.min : Motor.lim((u[i] || u[u.length - 1]).r, 1, 300), ok: false })) }; };
  const arrancar = (s, entera) => {
    const p = P(), r = preparar(p, s, entera), base = { p: p.id, f: hoy(), t0: Date.now(), titulo: s.n, lugar: s.lug?.length > 1 ? s.lug : s.lug === 'p' ? 'parque' : 'casa', suave: !!r.suave || Plan.especial(p), v: 2, ses: s.ses || 's-' + s.id, k: s.k, est: r.min };
    if (s.tipo === 'cardio') K.db.enCurso = { ...base, tipo: 'cardio', bl: s.bl, fig: s.fig, i: 0, resta: s.bl[0].min * 60, fin: null };
    else if (s.tipo === 'circuito') { const bl = []; for (let v = 0; v < s.vueltas; v++) r.ej.forEach((x, i) => { bl.push({ t: EJ[x.id].n, min: s.trabajo / 60, e: s.calma ? 2 : 3, id: x.id, v }); if (v < s.vueltas - 1 || i < r.ej.length - 1) bl.push({ t: s.calma ? 'Cambio' : 'Pausa', min: s.pausa / 60, e: 1, id: r.ej[(i + 1) % r.ej.length].id, pausa: 1, v }); }); K.db.enCurso = { ...base, tipo: 'cardio', circuito: 1, vueltas: s.vueltas, k: s.calma ? 'calma' : 'circuito', bl, i: 0, resta: bl[0].min * 60, fin: null }; }
    else K.db.enCurso = { ...base, tipo: 'pesas', k: base.lugar === 'parque' ? 'parque' : 'casa', i: 0, nota: s.nota || '', ejs: [...(r.cal?.length ? [{ cal: r.cal }] : []), ...r.ej.map(x => nuevoEj(p, x, !!r.suave)), ...(r.calma?.length ? [{ cal: r.calma, fin: 1 }] : [])] };
    guardar(); abrir({ t: 'entrenar' });
  };
  const pide = (s, entera) => { if (K.db.enCurso) { abrir({ t: 'confirma', tit: 'Entreno a medias', d: `Tienes sin terminar: ${esc(K.db.enCurso.titulo)}. Si empiezas otro, se pierde.`, si: 'Empezar uno nuevo', hacer: () => { K.db.enCurso = null; setTimeout(() => arrancar(s, entera), 60); } }); } else arrancar(s, entera); };
  const hechos = c => c.ejs.filter(e => e.series?.some(s => s.ok));
  const comidaTras = () => { const p = P(), m = K.objetivoDe(p, hoy()), t = K.sumar(K.diarioDe(p, hoy())), f = Math.round(m.p - t.p); return f > 10 ? `<div class="aviso"><p>Te faltan <b>${f} g de proteína</b> hoy. Repártelos en las próximas comidas: es lo que convierte este entreno en músculo.</p></div>` : ''; };
  const pantalla = () => {
    const c = K.db.enCurso; if (!c) return '';
    if (c.tipo === 'cardio') {
      const n = c.bl.length;
      if (c.i >= n) return `<div class="ent">${pasoBarra(1, 1, ' ')}<div class="ancho col" style="align-content:center"><h1>Terminado</h1><p>${esc(c.titulo)}, ${Math.round(c.bl.reduce((s, b) => s + b.min, 0))} minutos.</p>${c.k === 'calma' ? '' : comidaTras()}</div><div class="bajo"><div class="ancho" style="padding-block:14px"><button class="btn campo lleno" data-a="terminar">Guardar entreno</button></div></div></div>`;
      const b = c.bl[c.i], sig = c.bl[c.i + 1], prox = c.bl.slice(c.i + 1).find(x => !x.pausa);
      return `<div class="ent">${c.circuito ? pasoBarra(c.vueltas, b.v, `${b.v + 1}/${c.vueltas}`) : pasoBarra(Math.min(n, 20), Math.floor(c.i / n * Math.min(n, 20)), ' ')}<div><div class="escena" data-anima="${b.id || c.fig}"></div><div class="ancho col" style="padding-block:18px"><h1 style="text-align:center">${b.pausa && prox ? `${b.t}. Luego: ${esc(prox.t).toLowerCase()}` : esc(b.t)}</h1><div class="num reloj" id="reloj">${reloj(Math.ceil(resta(c)))}</div>${c.circuito ? '' : bloques(c.bl, c.i)}<p class="gris" style="text-align:center">${c.circuito ? b.pausa ? 'Respira' : esc(EJ[b.id]?.ojo || '') : ['', 'Muy cómodo', 'Puedes hablar en frases cortas', 'Fuerte: apenas puedes hablar'][b.e] + (sig ? `. Después: ${sig.t.toLowerCase()}, ${mt(sig.min)}` : '')}</p></div></div><div class="bajo"><div class="ancho dos" style="padding-block:14px"><button class="btn campo" data-a="pausa">${c.fin ? 'Pausar' : c.resta < b.min * 60 || c.i ? 'Seguir' : 'Empezar'}</button><button class="btn sec2" data-a="saltar">Siguiente</button></div></div></div>`;
    }
    const n = c.ejs.length;
    if (c.i >= n) { const h = hechos(c), ns = h.reduce((s, e) => s + e.series.filter(x => x.ok).length, 0), m = Math.max(1, Math.round((Date.now() - c.t0) / 6e4)); return `<div class="ent">${pasoBarra(n, n, ' ')}<div class="ancho col" style="align-content:center;padding-block:30px"><h1>${h.length ? 'Un bloque más en tu pirámide' : 'No has marcado ninguna serie'}</h1><p>${h.length ? `${pl(h.length, 'ejercicio', 'ejercicios')} y ${pl(ns, 'serie', 'series')} en ${pl(m, 'minuto', 'minutos')}.` : 'Vuelve atrás y marca las que hayas hecho.'}</p>${h.length ? comidaTras() : ''}${c.nota && !/calentamiento/.test(c.nota) ? `<p class="aviso">${c.nota}</p>` : ''}</div><div class="bajo"><div class="ancho col" style="padding-block:14px"><button class="btn campo lleno" data-a="terminar" ${h.length ? '' : 'disabled'}>Guardar entreno</button><div class="dos"><button class="btn sec2" data-a="paso" data-x="-1">Volver</button><button class="btn peligro" data-a="descartar">Descartar</button></div></div></div></div>`; }
    const x = c.ejs[c.i], nav = l => `<div class="bajo"><div id="crono"></div><div class="ancho dos" style="padding-block:12px"><button class="btn sec2" data-a="paso" data-x="-1" ${c.i ? '' : 'disabled'}>Anterior</button><button class="btn ${l ? 'campo' : 'sec2'}" data-a="paso" data-x="1">${c.i === n - 1 ? 'Terminar' : 'Siguiente'}</button></div></div>`;
    if (x.cal) return `<div class="ent">${pasoBarra(n, c.i)}<div class="ancho" style="padding-block:20px"><h1>${x.fin ? 'Vuelta a la calma' : 'Calentamiento'}</h1><p class="gris" style="margin-block:6px 10px">${x.fin ? 'Tres minutos, sin rebotes. Si tienes prisa, sáltatelo.' : 'Unos 6 minutos. En los ejercicios con peso, haz además una primera serie suave con la mitad.'}</p><div class="lista">${x.cal.map(y => `<button class="lin" data-a="fichaCurso" data-x="${y.id}">${mini(y.id)}<span class="t"><b>${nom(y.id)}</b><small>${y.t}</small></span></button>`).join('')}</div></div>${nav(1)}</div>`;
    const e = EJ[x.id] || { n: 'Ejercicio borrado', eq: 'corporal', pasos: [], ojo: '', mus: '', fig: EJ.sentCorp.fig };
    const conKg = ['barra', 'par', 'una'].includes(e.eq) && !x.sinPeso, l = conKg ? Motor.cargas(mat(), e.eq, e.rusa) : null, ix = l ? l.findIndex(y => Math.abs(y.kg - x.carga.kg) < .01) : x.carga.goma ?? -1, ult = l ? l.length - 1 : mat().gomas.length - 1;
    const carga = !conKg && e.eq !== 'goma' ? '' : `<div class="carga"><button class="mm" data-a="kg" data-x="-1" aria-label="Menos carga" ${ix <= 0 ? 'disabled' : ''}>−</button><div><div class="num">${cargaTxt(x.id, x.carga)}</div><p class="peq gris">${montajeTxt(x.id, x.carga)}</p></div><button class="mm" data-a="kg" data-x="1" aria-label="Más carga" ${ix >= ult ? 'disabled' : ''}>+</button></div>${l ? dibujoDiscos(x.id, x.carga) : ''}`;
    const ok = x.series.filter(s => s.ok).length, todas = ok === x.series.length, f = conKg && Plan.fuerza(e) && !c.suave;
    const rir = f && x.carga.primera && ok === 1 && x.rir1 === undefined ? `<div class="rir"><b>Primera toma. ¿Cuántas más podrías haber hecho?</b><p class="peq">Con esto ajusto el peso de las siguientes.</p>${chipsRir('rir1')}</div>` : f && todas ? `<div class="rir"><b>En la última, ¿cuántas más te quedaban?</b>${chipsRir('rir', x.rir)}</div>` : '';
    return `<div class="ent">${pasoBarra(n, c.i)}<div><div class="escena" data-anima="${x.id}"></div><div class="ancho col" style="padding-block:18px"><div><h1>${nom(x.id)}</h1><p class="gris">${presTxt(x.id, x.pres)}. ${esc(e.mus)}.</p></div>${carga}${x.carga.nota ? `<p class="aviso peq">${esc(x.carga.nota)}</p>` : ''}${x.carga.sigue ? `<button class="btn sec2 peque" data-a="subeEscalon" data-x="${x.carga.sigue}">Cambiar a ${nom(x.carga.sigue).toLowerCase()}</button>` : ''}
<div>${x.series.map((s, i) => `<div class="serie"><span>Serie ${i + 1}${s.kg && conKg && Math.abs(s.kg - x.carga.kg) > .01 ? `<br><span class="peq gris">${n1(s.kg)} kg</span>` : ''}</span><span class="rep"><button class="mm p" data-a="rep" data-x="${i},-1" aria-label="Menos">−</button><b>${s.r}${x.pres.unidad === 's' ? ' s' : ''}</b><button class="mm p" data-a="rep" data-x="${i},1" aria-label="Más">+</button></span><button class="hecho" data-a="hecha" data-x="${i}" aria-pressed="${s.ok}" aria-label="Serie ${i + 1} hecha">${ico('ok')}</button></div>`).join('')}</div>${rir}
<details><summary>Cómo se hace</summary><ol class="pt">${e.pasos.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>${e.ojo ? `<p class="peq gris">${esc(e.ojo)}</p>` : ''}<div class="fila"><button class="enlace crece" data-a="serieMas">Otra serie</button><button class="enlace" data-a="cambiarCurso">Cambiar ejercicio</button></div></div></div>${nav(todas)}</div>`;
  };
  const resta = c => c.fin ? Math.max(0, (c.fin - Date.now()) / 1000) : c.resta;
  const pintaCrono = () => {
    const d = $('#crono'); if (!d) return; if (!crono) { d.innerHTML = ''; return; }
    const s = Math.max(0, Math.ceil((crono.fin - Date.now()) / 1000));
    if (!d.firstChild) d.innerHTML = `<div class="crono"><div class="fila entre" style="max-width:564px;margin:auto"><span class="num" id="cr-n"></span><span class="crece">Descanso</span><button class="ico" data-a="cr" data-x="15" style="width:52px">+15</button><button class="ico" data-a="cr" data-x="0" aria-label="Quitar">${ico('x')}</button></div></div>`;
    $('#cr-n').textContent = reloj(s); if (!s) { crono = null; pitar(); pintaCrono(); }
  };
  const tic = () => {
    clearInterval(bucle);
    bucle = setInterval(() => {
      if (ui.hoja?.t !== 'entrenar') { if (!crono) clearInterval(bucle); else if (Date.now() >= crono.fin) { crono = null; pitar(); } return; }
      pintaCrono(); const c = K.db.enCurso;
      if (c?.tipo === 'cardio' && c.fin) {
        const r = resta(c), el = $('#reloj'); if (el) el.textContent = reloj(Math.ceil(r));
        if (r <= 0) { const atraso = c.fin; c.i++; if (c.i < c.bl.length) { c.resta = c.bl[c.i].min * 60; c.fin = atraso + c.resta * 1000; pitar(c.bl[c.i].e === 3 ? 3 : 2); } else { c.fin = null; pitar(4); } guardar(); pintaHoja(); }
      }
    }, 250);
  };

  /* ================= Acciones ================= */
  const prog = p => p.prog ||= { ini: hoy(), semilla: {}, cambios: {} };
  const cur = () => { const c = K.db.enCurso; return c && c.ejs?.[c.i]; };
  const repinta = arriba => { guardar(); pintaHoja(arriba); };
  const A = {
    ent: x => { ui.ent = x; pintar(); }, lugar: x => { ui.lugar = x; ui.letra = null; pintar(); }, letra: x => { ui.letra = x; pintar(); }, entera: () => { ui.entera = true; ui.hoja ? pintaHoja() : pintar(); },
    min: x => { const p = P(); p.min = +x; ui.min = null; guardar(); pintar(); }, fses: x => { ui.fses = x; pintar(); },
    fej: x => { const [k, v] = x.split(','), f = ui.hoja?.f || (ui.fej ||= {}); f[k] = f[k] === v ? '' : v; f.n = 0; ui.hoja ? pintaHoja() : pintar(); },
    masEj: () => { const f = ui.hoja?.f || ui.fej; f.n = (f.n || 24) + 36; refresca(); },
    empezar: () => pide(sesionHoy(P(), lugarHoy(P()), ui.letra), ui.entera), empezarSes: x => pide(buscaSesion(P(), x), ui.entera),
    verSesion: x => abrir({ t: 'sesion', id: x }), seguir: () => abrir({ t: 'entrenar' }),
    variar: () => { const p = P(), s = sesionHoy(p, lugarHoy(p), ui.letra), g = prog(p); (g.semilla ||= {})[s.letra] = (g.semilla[s.letra] || 0) + 1; for (const k in g.cambios || {}) if (k.startsWith(s.letra)) delete g.cambios[k]; guardar(); pintar(); },
    cambiar: x => { const [l, i, id] = x.split(','); abrir({ t: 'cambiar', letra: l, i: +i, id, hueco: (Plan.SES[l]?.h || EMB_H)[+i] }); },
    cambiarCurso: () => { const x = cur(); abrir({ t: 'cambiar', curso: 1, id: x.id }); },
    ponCambio: x => {
      const h = ui.hoja, p = P();
      if (h.curso) { const c = K.db.enCurso, r = Plan.prepara(p, { ej: [{ id: x }] }, mat(), disp(p)); if (r.ej[0]) c.ejs[c.i] = nuevoEj(p, r.ej[0], !!r.suave); guardar(); abrir({ t: 'entrenar' }); return; }
      const g = prog(p); (g.cambios ||= {})[h.letra + h.i] = { id: x, b: Plan.bloque(p) }; guardar(); cerrar();
    },
    copiarHoy: () => { const p = P(), s = sesionHoy(p, lugarHoy(p), ui.letra), r = preparar(p, s, true); abrir({ t: 'editor', b: { ...borrSes({ n: s.n + ' (mía)', ej: r.ej.map(x => ({ id: x.id })) }), id: null } }); },
    // Sesiones propias
    crearSesion: () => abrir({ t: 'editor', b: borrSes() }),
    editarSesion: x => { const p = P(), s = buscaSesion(p, x), mia = (p.sesiones || []).includes(s), b = borrSes(s); if (!mia) { b.id = null; b.n = s.n + ' (mía)'; } abrir({ t: 'editor', b }); },
    borrarSesion: x => abrir({ t: 'confirma', tit: 'Borrar sesión', d: 'Los entrenos que ya hiciste con ella se conservan.', si: 'Borrar', hacer: () => { const p = P(); p.sesiones = p.sesiones.filter(s => s.id !== x); } }),
    edTipo: x => { ui.hoja.b.tipo = x; pintaHoja(); }, edAbre: x => { ui.hoja.ab = ui.hoja.ab === +x ? null : +x; pintaHoja(); },
    edN: x => { const [k, d] = x.split(','), b = ui.hoja.b, m = k.match(/^([sr])(\d+)$/); if (!m) { b[k] = Motor.lim(b[k] + (+d) * (k === 'vueltas' ? 1 : 5), k === 'vueltas' ? 1 : 5, k === 'vueltas' ? 10 : 180); } else { const e = b.ej[+m[2]], q = Plan.prepara(P(), b, mat(), null).ej.find(y => y.pos === +m[2]).pres; if (m[1] === 's') e.s = Motor.lim(q.series + +d, 1, 8); else { const paso = q.unidad === 's' ? 5 : 1; e.r = [Math.max(1, q.min + d * paso), Math.max(1, q.max + d * paso)]; } } pintaHoja(); },
    edAuto: x => { const e = ui.hoja.b.ej[+x]; e.s = e.r = null; pintaHoja(); }, edQuita: x => { ui.hoja.b.ej.splice(+x, 1); ui.hoja.ab = null; pintaHoja(); },
    edMueve: x => { const [i, d] = x.split(',').map(Number), l = ui.hoja.b.ej;[l[i], l[i + d]] = [l[i + d], l[i]]; ui.hoja.ab = i + d; pintaHoja(); },
    edAnade: () => abrir({ t: 'elegirEj', b: ui.hoja.b, sel: [], f: {} }), marcaEj: x => { const s = ui.hoja.sel, i = s.indexOf(x); i < 0 ? s.push(x) : s.splice(i, 1); const y = $('.hoja').scrollTop; pintaHoja(); $('.hoja').scrollTop = y; },
    edListo: () => { const h = ui.hoja; h.b.ej.push(...h.sel.map(id => ({ id, s: null, r: null }))); abrir({ t: 'editor', b: h.b }); },
    guardarSesion: () => { const b = ui.hoja.b, p = P(); if (!b.n.trim()) { brindis('Ponle un nombre'); $('#f-n')?.focus(); return; } if (!b.ej.length) { brindis('Añade al menos un ejercicio'); return; } const lugs = b.ej.map(x => EJ[x.id]?.lug || 'c'), s = { id: b.id || 's' + Date.now().toString(36), n: b.n.trim().slice(0, 40), tipo: b.tipo, lug: !lugs.every(l => l.includes('c')) ? 'p' : 'c', ej: b.ej.map(x => ({ id: x.id, ...(x.s ? { s: x.s } : {}), ...(x.r ? { r: x.r } : {}) })), ...(b.tipo === 'circuito' ? { vueltas: b.vueltas, trabajo: b.trabajo, pausa: b.pausa } : {}) }; p.sesiones ||= []; const i = p.sesiones.findIndex(y => y.id === s.id); i >= 0 ? p.sesiones[i] = s : p.sesiones.push(s); p.tm = Date.now(); guardar(); ui.tab = 'entreno'; ui.ent = 'sesiones'; abrir({ t: 'sesion', id: s.id }); pintar(); brindis('Sesión guardada'); },
    aSesion: x => (P().sesiones || []).length ? abrir({ t: 'aSesion', id: x }) : A.meteEn(',' + x),
    meteEn: x => { const [s, e] = x.split(','), b = borrSes(s ? P().sesiones.find(y => y.id === s) : null); b.ej.push({ id: e, s: null, r: null }); abrir({ t: 'editor', b }); },
    ficha: x => abrir({ t: 'ficha', id: x }), fichaCurso: x => abrir({ t: 'ficha', id: x, fijo: 1, curso: 1 }),
    // Ejercicios propios
    crearEj: () => abrir({ t: 'ejercicio', b: borrEj() }), editarEj: x => abrir({ t: 'ejercicio', b: borrEj(EJ[x]) }),
    ejBase: () => abrir({ t: 'base', b: ui.hoja.b, f: {} }),
    ponBase: x => { const b = ui.hoja.b, e = EJ[x], q = e.reps || e.seg; b.fig = suelta(e.fig); b.eq = e.eq; if (!b.mg.length) b.mg = [...e.mg]; b.pat = e.pat; b.ini = e.ini; b.fm = e.fm; b.lado = !!e.lado; b.cuenta = e.seg ? 'seg' : 'reps'; if (q) { b.min = String(q[0]); b.max = String(q[1]); } b.lug = e.lug; if (!b.pasos) b.pasos = e.pasos.join('\n'); viste(b); if (e.eq === 'goma') { const f = b.fig, o = JSON.parse(JSON.stringify(e.fig)); for (const k of ['goma', 'goma2', 'gomaK', 'gomaP', 'gomaS', 'gomaMM', 'gomaMP']) o[k] !== undefined ? f[k] = o[k] : delete f[k]; f.fondo = o.fondo || []; } abrir({ t: 'ejercicio', b }); },
    ejP: x => { const [k, v] = x.split(','), b = ui.hoja.b; if (k === 'lado') b.lado = !b.lado; else b[k] = v; if (k === 'eq') viste(b); if (k === 'cuenta') { [b.min, b.max] = v === 'seg' ? ['20', '40'] : ['10', '15']; } pintaHoja(); },
    ejM: x => { const m = ui.hoja.b.mg, i = m.indexOf(x); i < 0 ? m.push(x) : m.splice(i, 1); pintaHoja(); }, ejLug: x => { const b = ui.hoja.b; b.lug = b.lug.includes(x) ? b.lug.replace(x, '') || x : [...'cp'].filter(c => c === x || b.lug.includes(c)).join(''); pintaHoja(); },
    ejSinFotos: () => { ui.hoja.b.fotos = []; pintaHoja(); },
    ejPostura: () => abrir({ t: 'postura', b: ui.hoja.b, pose: 'b', antes: JSON.stringify(ui.hoja.b.fig) }),
    poPose: x => { ui.hoja.pose = x; pintaHoja(); }, poGira: x => { const z = ui.hoja.b.fig[ui.hoja.pose]; z[x] = -(z[x] || 1); if (x === 'rd') delete z.k; pintaHoja(); },
    poExtra: x => { const f = ui.hoja.b.fig; if (f.a[x]) { delete f.a[x]; delete f.b[x]; } else for (const z of [f.a, f.b]) { z[x] = x === 'm2' ? [z.s[0] - 8, Math.min(88, z.s[1] + 23)] : [z.c[0] - 10, 88]; } pintaHoja(); },
    poFondo: x => { const f = ui.hoja.b.fig, c = f.a.c; f.fondo = (f.fondo || []).filter(y => y[0] === 'ancla'); if (x) f.fondo.unshift({ banco: ['banco', 10, 69, 30], cajon: ['cajon', 54, 76, 30], barra: ['barra', Math.round(f.a.m[0]), 8], pared: ['pared', c[0] > 50 ? 8 : 90] }[x]); pintaHoja(); },
    poGoma: x => { const f = ui.hoja.b.fig; for (const k of ['goma2', 'gomaK', 'gomaP', 'gomaS', 'gomaMM', 'gomaMP']) delete f[k]; f.goma = x.split(',').map(Number); f.fondo = (f.fondo || []).filter(y => y[0] !== 'ancla'); if (f.goma[1] < 86 || f.goma[0] > 80) f.fondo.push(['ancla', ...f.goma]); pintaHoja(); },
    poListo: () => abrir({ t: 'ejercicio', b: ui.hoja.b }),
    guardarEj: () => {
      const b = ui.hoja.b, e = [], mn = Math.round(num(b.min)), mx = Math.round(num(b.max));
      if (!b.n.trim()) e.push('Ponle un nombre.'); if (!b.fig) e.push('Elige a qué movimiento se parece: así tiene figura.'); if (!b.mg.length) e.push('Marca al menos un músculo.'); if (!(mn > 0 && mx >= mn && mx <= 600)) e.push('Revisa las repeticiones o los segundos.');
      if (e.length) { $('#err').innerHTML = `<div class="aviso"><b>Falta algo</b><ul class="pt">${e.map(x => `<li>${x}</li>`).join('')}</ul></div>`; $('#err').scrollIntoView({ block: 'center' }); return; }
      const id = b.id || 'x' + Date.now().toString(36), conKg = ['barra', 'par', 'una'].includes(b.eq), db = K.db;
      const o = { id, n: b.n.trim().slice(0, 50), eq: b.eq, pat: b.pat && EJ[b.pat] === undefined && b.mg[0] ? b.pat : PAT[b.mg[0]], mg: b.mg.slice(0, 3), rol: b.mg[0] === 'mov' ? 'mov' : 'acc', lug: b.lug, emb: '', dif: 1, [b.cuenta]: [mn, mx], ...(b.lado ? { lado: 1 } : {}), ...(conKg ? { ini: b.ini || .1, fm: b.fm || .75, ...(b.eq === 'una' ? { rusa: 1 } : {}) } : {}), pasos: b.pasos.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 8), ojo: b.ojo.trim().slice(0, 200), fig: b.fig, propio: true };
      if (PAT[o.mg[0]] && !Object.values(PAT).includes(o.pat) && !['rodilla1', 'post', 'tironV', 'core1', 'agarre', 'hombro'].includes(o.pat)) o.pat = PAT[o.mg[0]];
      db.ejercicios ||= []; const i = db.ejercicios.findIndex(x => x.id === id); i >= 0 ? db.ejercicios[i] = o : db.ejercicios.push(o);
      db.fotos ||= {}; if (b.fotos.length || db.fotos[id]) db.fotos[id] = b.fotos.filter(Boolean); // vacío, no borrado: así la nube sabe que se quitaron
      K.registra(); guardar(); if (K.sinGuardar()) { brindis('No cabe más en el móvil: quita alguna foto'); return; } ui.fej = { m: 'mios' }; pintar(); abrir({ t: 'ficha', id }); brindis('Ejercicio guardado');
    },
    borrarEj: () => { const id = ui.hoja.b.id; abrir({ t: 'confirma', tit: 'Borrar ejercicio', d: 'Desaparece de la biblioteca y de tus sesiones. Lo que ya entrenaste con él se conserva.', si: 'Borrar', hacer: () => { const db = K.db, e = db.ejercicios.find(x => x.id === id); if (e) e.borrado = true; if (db.fotos?.[id]) db.fotos[id] = []; for (const p of db.perfiles) for (const s of p.sesiones || []) s.ej = s.ej.filter(x => x.id !== id); K.registra(); } }); },
    // Descanso
    chH: x => { const b = ui.hoja.b; b.h = Motor.lim(b.h + Number(x), 0, 14); pintaHoja(); }, ch: x => { const [k, v] = x.split(','); ui.hoja.b[k] = +v; pintaHoja(); },
    guardarChk: () => { const p = P(); (p.chk ||= {})[hoy()] = { ...ui.hoja.b }; ui.entera = false; guardar(); cerrar(); brindis(Plan.disposicion(p).t); },
    // Prueba
    prueba: () => { if (Plan.especial(P())) return; abrir(nuevaPrueba(P())); },
    prKg: x => { const h = ui.hoja, r = h.r[h.i], e = EJ[r.id], l = Motor.cargas(mat(), e.eq, e.rusa); r.kg = l[Motor.lim(l.findIndex(y => Math.abs(y.kg - r.kg) < .01) + +x, 0, l.length - 1)].kg; pintaHoja(); },
    prR: x => { const h = ui.hoja, r = h.r[h.i]; r.r = Motor.lim(r.r + x * (EJ[r.id].seg ? 5 : 1), 0, 300); pintaHoja(); }, prRir: x => { const h = ui.hoja; h.r[h.i].rir = +x; pintaHoja(); },
    prSig: x => { const h = ui.hoja, p = P(), r = h.r[h.i]; if (r && x === '1' && (r.r > 0 || r.id === 'dominada')) { p.pruebas = (p.pruebas || []).filter(y => !(y.id === r.id && y.f === hoy())); p.pruebas.push({ id: r.id, r: r.r, f: hoy(), ...(r.kg ? { kg: r.kg, rir: r.rir } : {}) }); } h.i++; if (h.i >= h.r.length) { const g = Plan.nivelGlobal(p); if (g !== null) p.nivel = g; p.tm = Date.now(); } guardar(); pintaHoja(true); },
    prFin: () => { ui.tab = 'entreno'; ui.ent = 'hoy'; cerrar(); scrollTo(0, 0); },
    // En marcha
    paso: x => { const c = K.db.enCurso; c.i = Motor.lim(c.i + Number(x), 0, c.ejs.length); repinta(true); },
    kg: x => { const e = cur(), j = EJ[e.id]; if (j.eq === 'goma') e.carga = { ...e.carga, goma: Motor.lim(e.carga.goma + Number(x), 0, mat().gomas.length - 1), nota: '' }; else { const l = Motor.cargas(mat(), j.eq, j.rusa), i = l.findIndex(y => Math.abs(y.kg - e.carga.kg) < .01); e.carga = { ...l[Motor.lim(i + Number(x), 0, l.length - 1)], primera: e.carga.primera }; } repinta(); },
    rep: x => { const [i, d] = x.split(',').map(Number), e = cur(), s = e.series[i]; s.r = Motor.lim(s.r + d * (e.pres.unidad === 's' ? 5 : 1), 0, 300); repinta(); },
    hecha: x => { const c = K.db.enCurso, e = cur(), s = e.series[+x]; s.ok = !s.ok; if (s.ok) { if (e.carga.kg) s.kg = e.carga.kg; const ultima = e.series.every(y => y.ok) && !c.ejs.slice(c.i + 1).some(y => y.series); crono = ultima ? null : { fin: Date.now() + e.pres.desc * 1000 }; suena(); tic(); } else delete s.kg; repinta(); },
    rir1: x => { const e = cur(), j = EJ[e.id], s = e.series.find(y => y.ok); e.rir1 = +x; const n = Plan.afinar(j, s.kg, s.r, +x, e.pres, mat()); const antes = s.kg; e.carga = { ...n, primera: true, nota: Math.abs(n.kg - antes) < .01 ? 'Buen peso: sigue con el mismo.' : n.kg > antes ? `Te sobraba: subo de ${n1(antes)} a ${n1(n.kg)} kg.` : `Iba justo: bajo de ${n1(antes)} a ${n1(n.kg)} kg.` }; repinta(); },
    rir: x => { cur().rir = +x; repinta(); },
    serieMas: () => { const e = cur(), u = e.series[e.series.length - 1]; if (e.series.length < 10) e.series.push({ r: u.r, ok: false }); repinta(); },
    subeEscalon: x => { ui.hoja = { t: 'cambiar', curso: 1, id: cur().id }; A.ponCambio(x); },
    cr: x => { if (+x) crono.fin += x * 1000; else crono = null; pintaCrono(); },
    pausa: () => { const c = K.db.enCurso; if (c.fin) { c.resta = resta(c); c.fin = null; } else { c.fin = Date.now() + c.resta * 1000; suena(); tic(); } repinta(); },
    saltar: () => { const c = K.db.enCurso, iba = !!c.fin; c.i++; if (c.i < c.bl.length) { c.resta = c.bl[c.i].min * 60; c.fin = iba ? Date.now() + c.resta * 1000 : null; } else c.fin = null; repinta(true); },
    terminar: () => {
      const c = K.db.enCurso, p = K.db.perfiles.find(x => x.id === c.p), ej = {}, rir = {};
      if (c.ejs) for (const e of c.ejs) { const s = (e.series || []).filter(x => x.ok && x.r > 0); if (!s.length) continue; ej[e.id] = [...(ej[e.id] || []), ...s.map(x => ({ r: x.r, kg: x.kg ?? e.carga.kg ?? 0, ...(e.carga.goma !== undefined && e.carga.goma !== null ? { goma: e.carga.goma } : {}) }))]; const v = e.rir ?? e.rir1; if (v !== undefined) rir[e.id] = v; }
      const real = Math.max(1, Math.round((Date.now() - c.t0) / 6e4)), min = Math.min(c.est && real > Math.max(c.est * 2, c.est + 30) ? c.est : real, 240); // si se dejó abierto, cuenta lo previsto
      p.entrenos.push({ id: 'e' + Date.now().toString(36), f: c.f, ses: c.ses, titulo: c.titulo, suave: c.suave, min, k: c.k, ej, ...(Object.keys(rir).length ? { rir } : {}) }); prog(p);
      const t = tipoDia(p, c.f); if (t !== c.lugar && c.k !== 'calma' && ['casa', 'parque', 'bici'].includes(c.lugar) && t !== 'activo') (p.dias ||= {})[c.f] = c.lugar;
      K.db.enCurso = null; crono = null; ui.letra = ui.lugar = null; ui.entera = false; ui.tab = 'hoy'; ui.fecha = hoy(); guardar(); cerrar(); scrollTo(0, 0); brindis('Entreno guardado');
    },
    descartar: () => { K.db.enCurso = null; crono = null; guardar(); cerrar(); },
    verEntreno: x => abrir({ t: 'entreno', id: x }), borrarEntreno: x => { const p = P(); p.entrenos = p.entrenos.filter(e => e.id !== x); guardar(); cerrar(); }
  };
  const refresca = () => { const h = ui.hoja, f = h?.f || ui.fej, d = $(h?.f ? '#res-ej2' : '#res-ej'); if (!d) return; d.innerHTML = resEj(P(), f, h?.sel); if (h?.t === 'base') d.innerHTML = d.innerHTML.replaceAll('data-a="ficha"', 'data-a="ponBase"'); };
  const alEscribir = el => { if (!/^busca-ej2?$/.test(el.id)) return; const f = ui.hoja?.f || (ui.fej ||= {}); f.q = el.value; f.n = 0; refresca(); };
  const alElegirFoto = async el => { const m = el.id.match(/^foto-(\d)$/); if (!m || !el.files[0]) return; try { const b = ui.hoja.b, d = await reducir(el.files[0]); b.fotos = [...(b.fotos || [])]; b.fotos[+m[1]] = d; if (!b.fotos[0]) b.fotos = [d]; pintaHoja(); } catch { brindis('No se ha podido leer esa imagen'); } };
  // Lo que hay que animar o montar tras pintar una hoja
  const trasPintar = h => { if (h.t === 'postura') montaLienzo(); if (h.t === 'entrenar') pintaCrono(); };
  const animable = id => id === 'borrador' ? [{ fig: ui.hoja.b.fig || EJ.sentCorp.fig }, ui.hoja.b.fotos] : [EJ[id] || CARDIO[id], fotos(id)];
  return { vista, HOJAS, A, sesionHoy, preparar, disp, bloqueo, mini, nom, barrasNivel, trasPintar, animable, alEscribir, alElegirFoto, tic, despierta, duerme, ojear: () => { if (ui.hoja?.t === 'entrenar') despierta(); } };
};
