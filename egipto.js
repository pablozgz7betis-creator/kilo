// egipto.js: los dibujos de la casa. La balanza de Anubis, los pilares djed, la pirámide y el ojo de Horus.
'use strict';
const Egipto = (() => {
  const ORO = '#f6c515', OSC = '#c98a00', N = '#15151a';
  const chacal = `<path d="M262 74C256 48 258 22 266 2C282 20 294 44 296 72Z" fill="${N}"/><path d="M288 72C290 48 298 28 310 14C320 36 322 60 316 88Z" fill="${N}"/><path d="M270 66C267 48 268 34 271 24C279 36 285 50 287 66Z" fill="${ORO}"/><path d="M266 62C240 68 214 86 186 94C172 98 172 112 184 116C204 121 226 120 242 126C248 138 246 156 236 176H330C334 140 332 100 312 70C300 58 282 57 266 62Z" fill="${N}"/><g stroke="${ORO}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M282 98C300 96 312 98 322 104"/><path d="M276 120C296 116 314 118 327 124"/><path d="M270 143C292 138 314 139 329 145"/></g><path d="M232 91C240 82 254 82 262 90C254 98 240 98 232 91Z" fill="${ORO}"/><circle cx="248" cy="90" r="5" fill="${N}"/>`;
  const manzana = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-24C-14-38-44-32-44 0C-44 28-22 44-10 44C-4 44-4 41 0 41S4 44 10 44C22 44 44 28 44 0C44-32 14-38 0-24Z" fill="#e5303f"/><path d="M0-22C-1-36 3-44 8-50" stroke="#6b3f1d" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M6-34C12-52 30-54 40-50C36-36 20-28 6-34Z" fill="#43b566"/></g>`;
  const brocoli = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 6L-10 52H12L16 6Z" fill="#a9dc7c"/><g fill="#2f9e4f"><circle cx="-26" cy="0" r="22"/><circle cx="26" cy="0" r="22"/><circle cx="0" cy="-20" r="28"/><circle cx="0" cy="6" r="20"/></g></g>`;
  const muslo = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g fill="#fff"><rect x="-8" y="20" width="16" height="44" rx="6"/><circle cx="-9" cy="64" r="11"/><circle cx="9" cy="64" r="11"/></g><path d="M0-44C28-44 40-20 34 2C30 18 16 30 8 36H-8C-16 30-30 18-34 2C-40-20-28-44 0-44Z" fill="#d9772b"/></g>`;
  const huevo = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-30C18-30 27 0 27 14C27 34 14 42 0 42S-27 34-27 14C-27 0-18-30 0-30Z" fill="#fff6e6"/></g>`;
  const pan = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-44 30C-50 0-26-26 0-26S50 0 44 30Z" fill="#d99a4e"/><path d="M-20-8L-12 14M2-12L8 12M24-4L28 14" stroke="#fbe0b4" stroke-width="7" stroke-linecap="round"/></g>`;
  const mancuerna = `<rect x="-22" y="-5" width="44" height="10" fill="#aeb6c4"/><g fill="#f4f6fa"><rect x="-29" y="-24" width="14" height="48" rx="4"/><rect x="15" y="-24" width="14" height="48" rx="4"/></g><g fill="#e5303f"><rect x="-40" y="-16" width="10" height="32" rx="3.500"/><rect x="30" y="-16" width="10" height="32" rx="3.500"/></g>`;
  // Platillo colgado: el origen es el extremo de la viga
  const platillo = dentro => `<path d="M0 0L-44 92M0 0L44 92" stroke="${ORO}" stroke-width="4" stroke-linecap="round" fill="none"/>${dentro}<path d="M-51 91H51C48 114 25 124 0 124S-48 114-51 91Z" fill="${ORO}"/><path d="M-46 104C-36 118-18 124 0 124S36 118 46 104C32 112 16 116 0 116S-32 112-46 104Z" fill="${OSC}"/>`;
  const P0 = [180, 92], LAR = 112;
  const pos = a => { const r = a * Math.PI / 180, x = LAR * Math.cos(r), y = LAR * Math.sin(r); return { viga: `rotate(${a.toFixed(2)}deg)`, izq: `translate(${(P0[0] - x).toFixed(1)}px,${(P0[1] - y).toFixed(1)}px)`, der: `translate(${(P0[0] + x).toFixed(1)}px,${(P0[1] + y).toFixed(1)}px)` }; };
  /* frac: lo comido sobre lo que toca. Ángulo negativo: pesa más el platillo del gasto */
  const angulo = frac => Math.max(-13, Math.min(13, (frac - 1) * 13));
  const balanza = (frac, antes) => {
    const a = angulo(frac), v = pos(antes ?? -13), f = pos(a), n = Math.min(5, Math.ceil(frac * 5 - .02)), bien = Math.abs(frac - 1) <= .07;
    const com = [pan(-18, 78, .5), manzana(18, 76, .46), brocoli(0, 48, .46), huevo(-26, 52, .5), muslo(32, 52, .42, 20)].slice(0, Math.max(0, n)).reverse().join('');
    const t = k => `style="transform:${v[k]}" data-t="${f[k]}"`;
    return `<svg class="balanza" viewBox="0 0 360 262" aria-hidden="true"><circle cx="176" cy="58" r="56" fill="${bien ? ORO : 'var(--sol)'}"/>
<path d="M173 92H187L192 238H168Z" fill="${ORO}"/><path d="M180 92H187L192 238H180Z" fill="${OSC}"/><path d="M140 254C140 243 152 236 164 236H196C208 236 220 243 220 254Z" fill="${ORO}"/><path d="M180 236H196C208 236 220 243 220 254H180Z" fill="${OSC}"/>
<g class="mv" style="transform-origin:180px 92px;transform:${v.viga}" data-t="${f.viga}"><path d="M70 92H290" stroke="${ORO}" stroke-width="10" stroke-linecap="round"/><path d="M76 87L59 79Q64 92 59 105L76 97ZM284 87L301 79Q296 92 301 105L284 97Z" fill="${ORO}"/></g>
<g class="mv" ${t('izq')}>${platillo(`<g transform="translate(0 66)">${mancuerna}</g>`)}</g><g class="mv" ${t('der')}>${platillo(com)}</g>
<g transform="translate(${bien ? 52 : 52} 4) scale(.5)">${chacal}</g><path d="M155 90H207C207 100 196 106 181 106S155 100 155 90Z" fill="${ORO}"/><path d="M167 92L169 103M181 92V105M195 92L193 103" stroke="var(--campo)" stroke-width="3.500"/></svg>`;
  };
  // Pilar djed, símbolo de la estabilidad: se llena de abajo arriba
  let nc = 0;
  const djed = (v, ok) => {
    const id = 'dj' + (++nc % 50), forma = '<path d="M12 80H48V74L40 68V40H20V68L12 74Z"/><rect x="21" y="6" width="18" height="36"/><rect x="10" y="9" width="40" height="6" rx="2"/><rect x="10" y="18" width="40" height="6" rx="2"/><rect x="10" y="27" width="40" height="6" rx="2"/><rect x="10" y="36" width="40" height="6" rx="2"/>', y = 80 - 74 * v;
    return `<svg class="djed" viewBox="0 0 60 84" aria-hidden="true"><defs><clipPath id="${id}"><rect x="0" y="${y.toFixed(1)}" width="60" height="84"/></clipPath></defs><g fill="var(--linea)">${forma}</g><g clip-path="url(#${id})" fill="${ok ? 'var(--oro)' : 'var(--turq)'}">${forma}</g></svg>`;
  };
  // Un bloque por entreno. Al completarla empieza otra más ancha
  const piramide = n => {
    let base = 4, hechas = 0, r = n; while (r >= base * (base + 1) / 2) { r -= base * (base + 1) / 2; hechas++; base++; }
    const tot = base * (base + 1) / 2, W = 340, bw = W / base, bh = Math.min(30, 150 / base), H = bh * base + 6, out = []; let k = 0;
    for (let f = 0; f < base; f++) { const c = base - f; for (let i = 0; i < c; i++) { const x = f * bw / 2 + i * bw + 1.500, y = H - (f + 1) * bh, on = k++ < r; out.push(c === 1 ? `<path d="M${x} ${y + bh - 2}L${x + bw / 2 - 1.500} ${y}L${x + bw - 3} ${y + bh - 2}Z" fill="${on ? 'var(--corn)' : 'none'}" stroke="${on ? 'none' : 'var(--linea)'}" stroke-width="2"/>` : `<rect x="${x}" y="${y}" width="${bw - 3}" height="${bh - 3}" rx="1.500" fill="${on ? (i + f) % 3 ? 'var(--oro)' : 'var(--oro2)' : 'none'}" stroke="${on ? 'none' : 'var(--linea)'}" stroke-width="1.500"/>`); } }
    return { svg: `<svg class="piram" viewBox="0 0 ${W} ${H}" role="img" aria-label="${r} de ${tot} bloques">${out.join('')}</svg>`, faltan: tot - r, hechas };
  };
  const ojo = '<svg class="ojo" viewBox="0 0 48 38" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9C14 2 32 2 45 9"/><path d="M3 18C12 9 30 9 45 17"/><path d="M3 18C13 25 31 25 45 17"/><path d="M19 24L16 35"/><path d="M27 24C29 31 34 35 39 32.500S41 25 37 27"/></g><circle cx="23" cy="17" r="4.600" fill="currentColor"/></svg>';
  const animar = raiz => requestAnimationFrame(() => requestAnimationFrame(() => raiz.querySelectorAll('.mv').forEach(g => g.style.transform = g.dataset.t)));
  return { balanza, angulo, djed, piramide, ojo, animar };
})();
