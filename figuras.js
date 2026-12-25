// figuras.js: monigote con articulaciones. Se dan cadera, hombro, mano y pie; codo y rodilla se calculan.
'use strict';
const Figuras = (() => {
  const L = { torso: 26, brazo: 13, muslo: 20 };
  const mez = (a, b, t) => a + (b - a) * t;
  const mezP = (a, b, t) => a && b ? [mez(a[0], b[0], t), mez(a[1], b[1], t)] : a || b;
  // punto medio de una extremidad de dos tramos iguales
  const doblar = (o, f, l, lado) => {
    let dx = f[0] - o[0], dy = f[1] - o[1], d = Math.hypot(dx, dy) || .01;
    const m = Math.min(d, 2 * l - .01);
    const fx = o[0] + dx / d * m, fy = o[1] + dy / d * m;
    const h = Math.sqrt(Math.max(0, l * l - m * m / 4));
    return [[(o[0] + fx) / 2 - dy / d * h * lado, (o[1] + fy) / 2 + dx / d * h * lado], [fx, fy]];
  };
  const completar = z => {
    const c = z.c, r = (z.t || 0) * Math.PI / 180;
    const s = z.s || [c[0] + L.torso * Math.sin(r), c[1] - L.torso * Math.cos(r)];
    const m = z.m || (z.ms ? [s[0] + z.ms[0], s[1] + z.ms[1]] : null);
    const m2 = z.m2 || (z.ms2 ? [s[0] + z.ms2[0], s[1] + z.ms2[1]] : null);
    const d = Math.hypot(s[0] - c[0], s[1] - c[1]) || 1;
    const h = z.h || [s[0] + (s[0] - c[0]) / d * 9.5, s[1] + (s[1] - c[1]) / d * 9.5];
    return { ...z, s, m, m2, h, ar: z.ar || 0, cd: z.cd ?? 1, rd: z.rd ?? -1, cd2: z.cd2 ?? z.cd ?? 1, rd2: z.rd2 ?? z.rd ?? -1 };
  };
  const entre = (A, B, t) => {
    const r = { ...A };
    for (const k of ['c', 's', 'm', 'm2', 'h', 'p', 'p2', 'k', 'k2']) r[k] = mezP(A[k], B[k], t);
    r.ar = mez(A.ar, B.ar, t);
    return r;
  };
  const f = x => Math.round(x * 10) / 10;
  const ln = (pts, cls, w) => `<polyline class="${cls}" points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" stroke-width="${w}"/>`;

  const fondo = (it) => {
    const [q, x, y, w, h] = it;
    if (q === 'banco') return `<rect class="mueble" x="${x}" y="${y}" width="${w}" height="4" rx="1.5"/><path class="pata" d="M${x + 4} ${y + 4}V91M${x + w - 4} ${y + 4}V91"/>`;
    if (q === 'inclinado') return `<path class="tabla" d="M${x} ${y}L${w} ${h}h14"/><path class="pata" d="M${w + 4} ${h + 2}V91M${(x + w) / 2 - 2} ${(y + h) / 2 + 3}V91"/>`;
    if (q === 'respaldo') return `<path class="tabla" d="M${x} ${y}V${h}H${w}"/><path class="pata" d="M${x + 4} ${h + 2}V91M${w - 4} ${h + 2}V91"/>`;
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
  const cuerpo = (z, fig, cls = '') => {
    const out = [];
    const lado = (o, fin, l, sg, exp) => sg === 0 && fin ? [[(o[0] + fin[0]) / 2, (o[1] + fin[1]) / 2], fin] : exp && fin ? [exp, fin] : fin ? doblar(o, fin, l, sg) : null;
    const br = lado(z.s, z.m, L.brazo, z.cd), br2 = lado(z.s, z.m2, L.brazo, z.cd2);
    const pi = lado(z.c, z.p, L.muslo, z.rd, z.k), pi2 = lado(z.c, z.p2, L.muslo, z.rd2, z.k2);
    const pie = (q, n) => fig.pie === 0 || !q ? '' : ln([q, [q[0] + (fig.pie || 6) * n, q[1] + .6]], 'm1', 4.2);
    if (br2) out.push(ln([z.s, ...br2], 'm2', 4.2));
    if (pi2) out.push(ln([z.c, ...pi2], 'm2', 5.2), fig.frente ? '' : pie(pi2[1], 1).replace('m1', 'm2'));
    if (fig.eq2 && br2) out.push(equipo(fig.eq, br2[1]));
    if (pi) out.push(ln([z.c, ...pi], 'm1', 5.4), pie(pi[1], 1));
    const mx = (z.c[0] + z.s[0]) / 2, my = (z.c[1] + z.s[1]) / 2, dx = z.s[0] - z.c[0], dy = z.s[1] - z.c[1], d = Math.hypot(dx, dy) || 1;
    out.push(`<path class="m1" stroke-width="8" d="M${f(z.c[0])} ${f(z.c[1])}Q${f(mx + dy / d * z.ar * 2)} ${f(my - dx / d * z.ar * 2)} ${f(z.s[0])} ${f(z.s[1])}"/>`);
    out.push(`<circle class="cab" cx="${f(z.h[0])}" cy="${f(z.h[1])}" r="5.6"/>`);
    const mano = br && br[1];
    const pos = fig.en === 'c' ? [z.c[0], z.c[1] - 9] : fig.en === 'k' && pi2 ? pi2[0] : mano;
    if (fig.goma && pos) out.push(`<path class="goma" d="M${fig.goma[0]} ${fig.goma[1]}L${f(pos[0])} ${f(pos[1])}"/>`);
    if (fig.goma2 && br2) out.push(`<path class="goma" d="M${fig.goma[0]} ${fig.goma[1]}L${f(br2[1][0])} ${f(br2[1][1])}"/>`);
    if (fig.gomaK && pi && pi2) out.push(`<path class="goma" d="M${f(pi[0][0])} ${f(pi[0][1])}L${f(pi2[0][0])} ${f(pi2[0][1])}"/>`);
    if (fig.eq && pos && !fig.delante) out.push(equipo(fig.eq, pos));
    if (br) out.push(ln([z.s, ...br], 'm3', 4.4));
    if (fig.eq && pos && fig.delante) out.push(equipo(fig.eq, pos));
    return `<g class="mono ${cls}">${out.join('')}</g>`;
  };
  const suelo = '<path class="suelo" d="M3 91.5H97"/>';
  const marco = (dentro, extra = '') => `<svg class="fig" viewBox="0 -11 100 107" ${extra} aria-hidden="true">${dentro}</svg>`;
  const quieta = fig => {
    const A = completar(fig.a), B = fig.b ? completar({ ...fig.a, ...fig.b }) : null;
    return marco((fig.fondo || []).map(fondo).join('') + suelo + (B ? cuerpo(A, fig, 'fant') + cuerpo(B, fig) : cuerpo(A, fig)));
  };
  // Animación: va y vuelve mientras el elemento siga en pantalla
  const animar = (el, fig) => {
    el.innerHTML = quieta(fig);
    if (!fig.b || matchMedia('(prefers-reduced-motion:reduce)').matches) return () => { };
    const A = completar(fig.a), B = completar({ ...fig.a, ...fig.b });
    const svg = el.querySelector('svg'), base = (fig.fondo || []).map(fondo).join('') + suelo;
    let vivo = true, t0 = null; const T = fig.vel || 2800;
    const paso = t => {
      if (!vivo || !el.isConnected) return;
      t0 ??= t;
      const u = ((t - t0) % T) / T, k = .5 - .5 * Math.cos(u * 2 * Math.PI);
      svg.innerHTML = base + cuerpo(entre(A, B, k), fig);
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
    return () => { vivo = false; };
  };
  return { quieta, animar };
})();
if (typeof module !== 'undefined') module.exports = Figuras;
