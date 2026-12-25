// figuras.js: figura con articulaciones, al estilo de las pinturas murales. Codo y rodilla se calculan solos.
'use strict';
const Figuras = (() => {
  const L = { torso: 26, brazo: 13, muslo: 20 };
  const mez = (a, b, t) => a + (b - a) * t;
  const mezP = (a, b, t) => a && b ? [mez(a[0], b[0], t), mez(a[1], b[1], t)] : a || b;
  // punto medio de una extremidad de dos tramos iguales; lado 0 la deja recta
  const doblar = (o, f, l, lado) => {
    const dx = f[0] - o[0], dy = f[1] - o[1], d = Math.hypot(dx, dy) || .01, m = Math.min(d, 2 * l - .01);
    const fx = o[0] + dx / d * m, fy = o[1] + dy / d * m, h = Math.sqrt(Math.max(0, l * l - m * m / 4));
    return [[(o[0] + fx) / 2 - dy / d * h * lado, (o[1] + fy) / 2 + dx / d * h * lado], [fx, fy]];
  };
  const completar = z => {
    const c = z.c, r = (z.t || 0) * Math.PI / 180;
    const s = z.s || [c[0] + L.torso * Math.sin(r), c[1] - L.torso * Math.cos(r)];
    const m = z.m || (z.ms ? [s[0] + z.ms[0], s[1] + z.ms[1]] : null), m2 = z.m2 || (z.ms2 ? [s[0] + z.ms2[0], s[1] + z.ms2[1]] : null);
    const d = Math.hypot(s[0] - c[0], s[1] - c[1]) || 1;
    const h = z.h || [s[0] + (s[0] - c[0]) / d * 9.5, s[1] + (s[1] - c[1]) / d * 9.5];
    return { ...z, s, m, m2, h, ar: z.ar || 0, cd: z.cd ?? 1, rd: z.rd ?? -1, cd2: z.cd2 ?? z.cd ?? 1, rd2: z.rd2 ?? z.rd ?? -1 };
  };
  // La postura final hereda de la inicial lo que no cambia. Si cambia la cadera pero no se dan hombro ni ángulo propios, el tronco se recalcula
  const final = fig => { const b = { ...fig.a, ...fig.b }; if (fig.b.t !== undefined && !fig.b.s) delete b.s; if (fig.b.ms && !fig.b.m) delete b.m; return completar(b); };
  const entre = (A, B, t) => {
    const r = { ...A };
    for (const k of ['c', 's', 'm', 'm2', 'h', 'p', 'p2', 'k', 'k2']) r[k] = mezP(A[k], B[k], t);
    for (const k of ['ar', 'cd', 'cd2', 'rd', 'rd2']) r[k] = mez(A[k], B[k], t);
    return r;
  };
  const f = x => Math.round(x * 10) / 10;
  const ln = (pts, cls, w) => `<polyline class="${cls}" points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" stroke-width="${w}"/>`;
  const seg = (a, b, cls, w) => ln([a, b], cls, w);
  const hacia = (a, b, k) => [mez(a[0], b[0], k), mez(a[1], b[1], k)];

  const fondo = it => {
    const [q, x, y, w, h] = it;
    if (q === 'banco') return `<rect class="mueble" x="${x}" y="${y}" width="${w}" height="4" rx="1.5"/><path class="pata" d="M${x + 4} ${y + 4}V91M${x + w - 4} ${y + 4}V91"/>`;
    if (q === 'inclinado') return `<path class="tabla" d="M${x} ${y}L${w} ${h}h14"/><path class="pata" d="M${w + 4} ${h + 2}V91M${(x + w) / 2 - 2} ${(y + h) / 2 + 3}V91"/>`;
    if (q === 'respaldo') return `<path class="tabla" d="M${x} ${y}V${h}H${w}"/><path class="pata" d="M${x + 4} ${h + 2}V91M${w - 4} ${h + 2}V91"/>`;
    if (q === 'cajon') return `<rect class="mueble" x="${x}" y="${y}" width="${w}" height="${91 - y}" rx="1.5"/>`;
    if (q === 'camilla') return `<rect class="mueble" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`;
    if (q === 'pared') return `<path class="tabla" d="M${x} -8V91"/>`;
    if (q === 'ancla') return `<circle class="ancla" cx="${x}" cy="${y}" r="2.6"/>`;
    if (q === 'barra') return `<circle class="ancla" cx="${x}" cy="${y}" r="2.4"/><path class="pata" d="M${x} ${y}V91" opacity=".35"/>`;
    if (q === 'paralela') return `<path class="tabla" d="M${x} ${y}h${w}"/><path class="pata" d="M${x + 3} ${y}V91M${x + w - 3} ${y}V91" opacity=".5"/>`;
    if (q === 'bici') return `<circle class="rueda" cx="74" cy="76" r="13"/><path class="tabla" d="M40 56L52 76H74L70 46M66 46h9M36 55h9"/><path class="pata" d="M30 91H86M52 76V91"/><circle class="rueda" cx="52" cy="76" r="8"/>`;
    return '';
  };
  const equipo = (eq, q) => {
    if (!q) return '';
    const [x, y] = q.map(f);
    if (eq === 'disco') return `<g class="disco"><circle cx="${x}" cy="${y}" r="9"/><circle class="aro" cx="${x}" cy="${y}" r="6"/><circle class="eje" cx="${x}" cy="${y}" r="1.8"/></g>`;
    if (eq === 'manc') return `<g class="disco"><circle cx="${x}" cy="${y}" r="5.2"/><circle class="eje" cx="${x}" cy="${y}" r="1.5"/></g>`;
    if (eq === 'mancF') return `<g class="disco"><rect x="${f(x - 6)}" y="${f(y - 3.6)}" width="3.6" height="7.2" rx="1"/><rect x="${f(x + 2.4)}" y="${f(y - 3.6)}" width="3.6" height="7.2" rx="1"/><path class="mango" d="M${f(x - 3)} ${y}h6"/></g>`;
    return '';
  };
  const goma = (a, b) => a && b ? `<path class="goma" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/>` : '';
  const articular = z => {
    const lado = (o, fin, l, sg, exp) => !fin ? null : exp ? [exp, fin] : doblar(o, fin, l, sg);
    return { br: lado(z.s, z.m, L.brazo, z.cd), br2: lado(z.s, z.m2, L.brazo, z.cd2), pi: lado(z.c, z.p, L.muslo, z.rd, z.k), pi2: lado(z.c, z.p2, L.muslo, z.rd2, z.k2) };
  };
  const cuerpo = (z, fig, cls = '') => {
    const out = [], { br, br2, pi, pi2 } = articular(z);
    const punta = (q, pt) => [pt ? pt[0] : q[0] + (fig.pie || 6), pt ? pt[1] : q[1] + .6];
    const pie = (q, c, pt) => fig.pie === 0 || !q ? '' : seg(q, punta(q, pt), c, 4.2);
    const falda = (leg, c) => leg ? seg(hacia(z.c, leg[0], .02), hacia(z.c, leg[0], .52), c, 8.4) : '';
    const tob = leg => leg ? seg(hacia(leg[0], leg[1], .74), hacia(leg[0], leg[1], .94), 'tobi', 7) : '';
    if (br2) out.push(ln([z.s, ...br2], 'm2', 4.2));
    if (pi2) out.push(ln([z.c, ...pi2], 'm2', 5.2), fig.frente ? '' : pie(pi2[1], 'm2'), falda(pi2, 'falda2'), fig.tob2 ? tob(pi2) : '');
    if (fig.eq2 && br2) out.push(equipo(fig.eq, br2[1]));
    if (pi) out.push(ln([z.c, ...pi], 'm1', 5.4), pie(pi[1], 'm1', z.pt));
    const mx = (z.c[0] + z.s[0]) / 2, my = (z.c[1] + z.s[1]) / 2, dx = z.s[0] - z.c[0], dy = z.s[1] - z.c[1], d = Math.hypot(dx, dy) || 1, nx = dy / d, ny = -dx / d;
    out.push(`<path class="m1" stroke-width="8" d="M${f(z.c[0])} ${f(z.c[1])}Q${f(mx + nx * z.ar * 2)} ${f(my + ny * z.ar * 2)} ${f(z.s[0])} ${f(z.s[1])}"/>`);
    if (pi) out.push(falda(pi, 'falda'), fig.tob ? tob(pi) : '');
    out.push(`<circle class="cab" cx="${f(z.h[0])}" cy="${f(z.h[1])}" r="5.6"/>`);
    // collar: arco dorado entre cuello y pecho
    const cu = hacia(z.s, z.c, .06), an = 5;
    out.push(`<path class="collar" d="M${f(cu[0] + nx * an)} ${f(cu[1] + ny * an)}Q${f(cu[0] - dx / d * 5)} ${f(cu[1] - dy / d * 5)} ${f(cu[0] - nx * an)} ${f(cu[1] - ny * an)}"/>`);
    const mano = br && br[1], pos = fig.en === 'c' ? [z.c[0], z.c[1] - 9] : mano;
    if (fig.goma) out.push(goma(fig.goma, pos));
    if (fig.goma2) out.push(goma(fig.goma, br2 && br2[1]));
    if (fig.gomaP) out.push(goma(fig.gomaP, pi && pi[1]));
    if (fig.gomaS) out.push(goma(fig.gomaS, z.s));
    if (fig.gomaMP) out.push(goma(mano, pi && pi[1]));
    if (fig.gomaMM) out.push(goma(mano, br2 ? br2[1] : mano && [mano[0] - 9, mano[1] + 3]));
    if (fig.gomaK && pi && pi2) out.push(goma(pi[0], pi2[0]));
    if (fig.eq && pos && !fig.delante) out.push(equipo(fig.eq, pos));
    if (br) out.push(ln([z.s, ...br], 'm3', 4.4));
    if (fig.eq && pos && fig.delante) out.push(equipo(fig.eq, pos));
    return `<g class="mono ${cls}">${out.join('')}</g>`;
  };
  const suelo = '<path class="suelo" d="M3 91.5H97"/>';
  const base = fig => (fig.fondo || []).map(fondo).join('') + (fig.sinSuelo ? '' : suelo);
  const marco = (dentro, extra = '') => `<svg class="fig" viewBox="0 -11 100 107" ${extra} aria-hidden="true">${dentro}</svg>`;
  const quieta = fig => {
    const A = completar(fig.a), B = fig.b ? final(fig) : null;
    return marco(base(fig) + (B ? cuerpo(A, fig, 'fant') + cuerpo(B, fig) : cuerpo(A, fig)));
  };
  // Demostración de un ejercicio: fotos propias si las hay; si no, la figura
  const demo = (e, fotos) => fotos?.length ? `<img class="foto" src="${fotos[fotos.length - 1]}" alt="">` : quieta(e.fig);
  const animar = (el, e, fotos) => {
    const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (fotos?.length) {
      el.innerHTML = `<div class="fotos">${fotos.map((s, i) => `<img src="${s}" alt="${i ? 'Posición final' : 'Posición inicial'}">`).join('')}</div>`;
      if (fotos.length < 2) return () => { };
      let i = 0; const ims = el.querySelectorAll('img'), ver = () => ims.forEach((x, k) => x.style.opacity = k === i ? 1 : 0); ver();
      const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); i = 1 - i; ver(); }, 1300);
      return () => clearInterval(t);
    }
    const fig = e.fig; el.innerHTML = quieta(fig);
    if (!fig.b || quieto) return () => { };
    const A = completar(fig.a), B = final(fig), svg = el.querySelector('svg'), fijo = base(fig);
    let vivo = true, t0 = null; const T = fig.vel || 2800;
    const paso = t => {
      if (!vivo || !el.isConnected) return;
      t0 ??= t; const u = ((t - t0) % T) / T, k = .5 - .5 * Math.cos(u * 2 * Math.PI);
      svg.innerHTML = fijo + cuerpo(entre(A, B, k), fig); requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
    return () => { vivo = false; };
  };
  return { quieta, animar, demo, completar, final, cuerpo, base, marco, articular, L };
})();
if (typeof module !== 'undefined') module.exports = Figuras;
