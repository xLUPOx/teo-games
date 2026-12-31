// Square tiles painted from above in earthy colours, drawn from scratch: more Cover, more ruins; hills and impassable
// tiles recognisable at a glance; at the bottom the Cover shield and the tile name. The same tile of the same map is
// always drawn the same way (the seed is the map and the tile).

function caso(seme) {
  let a = seme >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const f = (n) => n.toFixed(1);
const TERRENI = [
  { base: '#8d7f62', chiaro: '#a9997a', scuro: '#6d6149' },   // dust
  { base: '#7c7a55', chiaro: '#97936a', scuro: '#5c5b3f' },   // dry grass
  { base: '#80776a', chiaro: '#9a9184', scuro: '#615a50' },   // ash
  { base: '#8a6f55', chiaro: '#a5886b', scuro: '#69533f' },   // red earth
];

// an irregular closed shape round a centre
function macchia(r, cx, cy, raggio, punti = 9, irreg = .34) {
  const p = [];
  for (let i = 0; i < punti; i++) { const a = (i / punti) * 2 * Math.PI, k = raggio * (1 - irreg + 2 * irreg * r()); p.push([cx + k * Math.cos(a), cy + k * Math.sin(a)]); }
  let d = `M${f((p[0][0] + p[punti - 1][0]) / 2)} ${f((p[0][1] + p[punti - 1][1]) / 2)}`;
  for (let i = 0; i < punti; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % punti]; d += `Q${f(x)} ${f(y)} ${f((x + u) / 2)} ${f((y + v) / 2)}`; }
  return d + 'Z';
}

function macerie(r, cx, cy, quante, raggio) {
  let s = '';
  for (let i = 0; i < quante; i++) {
    const x = cx + (r() - .5) * 2 * raggio, y = cy + (r() - .5) * 2 * raggio, k = 1 + 2.4 * r();
    s += `<path d="M${f(x - k)} ${f(y)}l${f(k)} ${f(-k * .8)} ${f(k * 1.1)} ${f(k * .6)} ${f(-k * .7)} ${f(k)}z" fill="${r() < .5 ? '#b9b0a0' : '#5c554a'}" opacity=".9"/>`;
  }
  return s;
}

// a ruined building seen from above: broken walls with shadow, a floor, rubble, sometimes columns
function rovina(r, cx, cy, l, a) {
  const g = r() * 16 - 8, x = -l / 2, y = -a / 2, s = 3.6;
  const lati = [[x, y, x + l, y], [x + l, y, x + l, y + a], [x + l, y + a, x, y + a], [x, y + a, x, y]];
  const salta = Math.floor(r() * 4);
  let muri = '';
  lati.forEach(([x1, y1, x2, y2], i) => {
    if (i === salta && r() < .7) return;
    const t1 = r() * .25, t2 = .75 + r() * .25;
    muri += `M${f(x1 + (x2 - x1) * (i === salta ? .55 : t1 * (r() < .5 ? 1 : 0)))} ${f(y1 + (y2 - y1) * (i === salta ? .55 : 0))}L${f(x1 + (x2 - x1) * t2)} ${f(y1 + (y2 - y1) * t2)}`;
  });
  let dentro = `<rect x="${f(x)}" y="${f(y)}" width="${f(l)}" height="${f(a)}" fill="#4a4339" opacity=".55"/>`;
  if (l > 24) for (let i = 1; i < 3; i++) dentro += `<circle cx="${f(x + l * i / 3)}" cy="${f(y + a * .5)}" r="2.300" fill="#c3b9a6" stroke="#2f2a23" stroke-width=".8"/>`;
  return `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(g)})">${dentro}<path d="${muri}" stroke="#1f1b16" stroke-opacity=".5" stroke-width="${s + 1.6}" fill="none" transform="translate(2.200 2.600)"/><path d="${muri}" stroke="#cbc1ad" stroke-width="${s}" fill="none" stroke-linecap="square"/><path d="${muri}" stroke="#8d8472" stroke-width="1" stroke-dasharray="4 3" fill="none"/></g>${macerie(r, cx + l * .45 * (r() - .5) * 2, cy + a * .5, 5, 7)}`;
}

function cratere(r, cx, cy, k) {
  return `<path d="${macchia(r, cx, cy, k * 1.35, 10, .2)}" fill="#b8a887" opacity=".5"/><path d="${macchia(r, cx, cy, k, 10, .18)}" fill="#3d352a" opacity=".75"/><path d="${macchia(r, cx + 1, cy + 1, k * .5, 8, .2)}" fill="#211c15" opacity=".8"/>`;
}

/**
 * tipo: {cop 0..3, collina, invalicabile, nome, seme}. Returns SVG (viewBox 0 0 100 100).
 */
export function tessera({ cop = 0, collina = false, invalicabile = false, nome = '', seme = 1, etichetta = true }) {
  const r = caso(seme * 2654435761 + 97);
  const t = TERRENI[Math.floor(r() * TERRENI.length)];
  let s = `<rect width="100" height="100" fill="${t.base}"/>`;
  for (let i = 0; i < 16; i++) s += `<path d="${macchia(r, r() * 100, r() * 100, 7 + 17 * r())}" fill="${r() < .5 ? t.chiaro : t.scuro}" opacity="${f(.22 + .25 * r())}"/>`;
  let puntini = '';
  for (let i = 0; i < 90; i++) puntini += `M${f(r() * 100)} ${f(r() * 100)}h${f(.6 + r())}`;
  s += `<path d="${puntini}" stroke="#2b251b" stroke-opacity=".35" stroke-width="1.100" stroke-linecap="round"/>`;
  // a track or a crack across the ground
  if (r() < .7) { const y0 = r() * 100, y1 = r() * 100; s += `<path d="M-5 ${f(y0)}C${f(25 + r() * 20)} ${f(y0 + 30 * (r() - .5))} ${f(55 + r() * 20)} ${f(y1 + 30 * (r() - .5))} 105 ${f(y1)}" stroke="${t.chiaro}" stroke-width="${f(4 + 4 * r())}" stroke-opacity=".55" fill="none" stroke-linecap="round"/>`; }

  if (invalicabile) {
    // a chasm full of spilled fuel: rocky rim, dark depth, a sick glow
    s += `<path d="${macchia(r, 50, 48, 47, 13, .16)}" fill="#4d4538"/><path d="${macchia(r, 50, 49, 40, 13, .17)}" fill="#161b1c"/><path d="${macchia(r, 49, 52, 28, 11, .22)}" fill="#1f4744"/><path d="${macchia(r, 46, 54, 14, 9, .3)}" fill="#3f8a72" opacity=".8"/>`;
    for (let i = 0; i < 26; i++) { const a = r() * 2 * Math.PI, k = 41 + r() * 9; s += macerie(r, 50 + k * Math.cos(a), 48 + k * Math.sin(a), 1, 2); }
    s += '<path d="M14 20l72 58M86 20L14 78" stroke="#e8c34a" stroke-width="3.400" stroke-opacity=".9" stroke-dasharray="7 6"/>';
  } else if (collina) {
    // contour rings, lighter towards the top, shadow to the south-east
    s += `<path d="${macchia(r, 55, 52, 45, 12, .14)}" fill="#1d190f" opacity=".35"/>`;
    [[44, t.scuro], [34, t.base], [24, t.chiaro], [13, '#c2b28d']].forEach(([k, c], i) => { s += `<path d="${macchia(r, 49 - i * 1.500, 45 - i * 1.500, k, 12, .12)}" fill="${c}" stroke="#2f2718" stroke-opacity=".5" stroke-width="1.100"/>`; });
    for (let i = 0; i < 22; i++) { const a = r() * 2 * Math.PI, k = 30 + r() * 12; const x = 49 + k * Math.cos(a), y = 45 + k * Math.sin(a); s += `<path d="M${f(x)} ${f(y)}l${f(5 * Math.cos(a))} ${f(5 * Math.sin(a))}" stroke="#2f2718" stroke-opacity=".55" stroke-width="1.200"/>`; }
    s += cop >= 3 ? rovina(r, 46, 40, 24, 18) + macerie(r, 62, 56, 10, 9) : '';
  } else {
    const posti = [[30, 30], [69, 33], [36, 64], [70, 63]];
    for (let i = posti.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [posti[i], posti[j]] = [posti[j], posti[i]]; }
    if (cop === 0) { if (r() < .8) s += cratere(r, posti[0][0], posti[0][1], 5 + 4 * r()); if (r() < .5) s += cratere(r, posti[1][0], posti[1][1], 3 + 3 * r()); s += macerie(r, posti[2][0], posti[2][1], 6, 9); }
    if (cop === 1) { s += rovina(r, posti[0][0], posti[0][1], 22 + 8 * r(), 16 + 5 * r()) + cratere(r, posti[1][0], posti[1][1], 4 + 3 * r()) + macerie(r, posti[2][0], posti[2][1], 8, 10); }
    if (cop === 2) { s += rovina(r, posti[0][0], posti[0][1], 28 + 7 * r(), 20 + 6 * r()) + rovina(r, posti[1][0], posti[1][1], 20 + 7 * r(), 16 + 6 * r()) + macerie(r, posti[2][0], posti[2][1], 12, 11) + cratere(r, posti[3][0], posti[3][1], 4); }
    if (cop === 3) { s += rovina(r, 34, 33, 40, 30) + rovina(r, 68, 58, 34, 28) + rovina(r, 28 + 8 * r(), 70, 22, 16) + macerie(r, 70, 28, 18, 13) + macerie(r, 52, 50, 12, 9); }
  }
  s += '<rect x=".6" y=".6" width="98.800" height="98.800" fill="none" stroke="#1c1710" stroke-opacity=".55" stroke-width="1.200"/>';
  if (etichetta) {
    const scudo = 'M0-9l8.500 2.700v6.600C8.500 5 4.800 8.200 0 10.300-4.800 8.200-8.500 5-8.500.3v-6.600z';
    s += `<g transform="translate(50 87.500)">${invalicabile ? '' : `<path d="${scudo}" transform="translate(-7 0)" fill="#22261f" stroke="#ece4d0" stroke-width="1.200"/><text class="g-stencil" x="-7" y="4.600" font-size="12.500" text-anchor="middle" fill="#fff">${cop}</text>`}<text class="g-stencil" x="${invalicabile ? 0 : 5}" y="5.200" font-size="13" text-anchor="${invalicabile ? 'middle' : 'start'}" fill="#f1ead8" stroke="#1c1710" stroke-width="2.600" paint-order="stroke" stroke-linejoin="round">${nome}</text></g>`;
    if (collina) s += '<g transform="translate(88 12)"><circle r="9" fill="#f1ead8" opacity=".92"/><path d="M-6.500 4.500L-1.500-4.500 1.500.5 3.500-2.500 7 4.500z" fill="#3a3021"/></g>';
  }
  return `<svg class="g-tessera" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="tessera ${nome}, copertura ${cop}${collina ? ', collina' : ''}${invalicabile ? ', invalicabile' : ''}">${s}</svg>`;
}
