// The painted art of the tiles, drawn from scratch on a canvas: each scenario has its own landscape (BIOMI), each Cover
// value six different layouts (DISEGNI), plus hills, impassable tiles and the places of the objectives. Light comes from
// the top left and shadows fall to the bottom right, so that what stands high reads at a glance. The same tile is always
// painted the same way, and each painting is kept: a map is painted once.

const LATO = 256;

export const BIOMI = {
  sotterraneo: { nome: 'Sotterranei allagati', terra: ['#5e635d', '#787e73', '#3f443e'], muro: ['#aaa997', '#7c7b6d'], tetto: ['#5d6b66', '#47524e'], liquido: ['#234340', '#6aa79c'], verde: ['#5a6a42', '#3c4a2c'], metallo: ['#878e90', '#565d60'] },
  santuario: { nome: 'Via dei santuari', terra: ['#9f875f', '#bfa87b', '#78633f'], muro: ['#d8c9a6', '#aa997b'], tetto: ['#a25f40', '#7f4530'], liquido: ['#46606b', '#8ab0b9'], verde: ['#79783d', '#575728'], metallo: ['#9a8a62', '#6d6044'] },
  fango: { nome: 'Fango di trincea', terra: ['#6f5e45', '#8c7959', '#4a3e2d'], muro: ['#ab9e84', '#7e735f'], tetto: ['#65573f', '#4a3f31'], liquido: ['#48402f', '#93895f'], verde: ['#626d3b', '#444c28'], metallo: ['#7e7a6c', '#55514a'] },
  stazione: { nome: 'Altopiano del relè', terra: ['#7d8073', '#9a9d8e', '#54574d'], muro: ['#babcb1', '#888b81'], tetto: ['#5e6e77', '#45525a'], liquido: ['#33505b', '#78a9b7'], verde: ['#5f6d45', '#434f30'], metallo: ['#98a0a4', '#626a6f'] },
  cenere: { nome: 'Deserto di cenere', terra: ['#8f8b85', '#b3aea6', '#69655e'], muro: ['#c7c2b7', '#938e84'], tetto: ['#736d66', '#565149'], liquido: ['#47454a', '#918d92'], verde: ['#6f6d57', '#4f4e3d'], metallo: ['#8d8a86', '#5f5c59'] },
  zolfo: { nome: 'Gola di zolfo', terra: ['#8e7c46', '#b9a25a', '#64542e'], muro: ['#c9b98c', '#9b8a60'], tetto: ['#7e5335', '#5e3d27'], liquido: ['#877515', '#e6cf45'], verde: ['#7a7530', '#57531f'], metallo: ['#90805a', '#62563b'] },
  deposito: { nome: 'Deposito di promethium', terra: ['#77736b', '#938f85', '#514e47'], muro: ['#bcb7aa', '#8a857a'], tetto: ['#8c4c33', '#6c3a27'], liquido: ['#1b1914', '#86622f'], verde: ['#606641', '#454a2d'], metallo: ['#9b9a93', '#63625d'] },
  alveare: { nome: 'Alveare industriale', terra: ['#787282', '#948e9e', '#524e5a'], muro: ['#b6b0be', '#85808f'], tetto: ['#5e5171', '#443a53'], liquido: ['#26354f', '#63a2e0'], verde: ['#57624a', '#3d4534'], metallo: ['#9994a3', '#625e6c'] },
  spazioporto: { nome: 'Spazioporto', terra: ['#8d8c86', '#a9a8a0', '#65645e'], muro: ['#d2cfc4', '#9e9b91'], tetto: ['#5a666d', '#434d53'], liquido: ['#2d3234', '#707c80'], verde: ['#667241', '#49522d'], metallo: ['#aaaeb0', '#6d7275'] },
  piazza: { nome: 'Piazza delle Nove Campane', terra: ['#877e73', '#a29889', '#615950'], muro: ['#d0c2ae', '#9d9080'], tetto: ['#7e4b4b', '#603838'], liquido: ['#36234f', '#9a74e6'], verde: ['#5e6644', '#42482f'], metallo: ['#b19a62', '#7c6a42'] },
  relitto: { nome: 'Relitto nel vuoto', terra: ['#50565c', '#6c737a', '#33383d'], muro: ['#9ea5aa', '#6f767b'], tetto: ['#6f5441', '#513b2c'], liquido: ['#0c0f17', '#51659a'], verde: ['#4d5b47', '#364031'], metallo: ['#8b949b', '#555d64'] },
  rovine: { nome: 'Città in rovina', terra: ['#928877', '#aea491', '#6a6253'], muro: ['#c3b8a3', '#908674'], tetto: ['#8f5c45', '#6c4333'], liquido: ['#3b423a', '#808d7d'], verde: ['#626745', '#444832'], metallo: ['#8f8a80', '#5d5952'] },
  campi: { nome: 'Campi e alture', terra: ['#7c7d45', '#9f9c58', '#54582d'], muro: ['#ccc09e', '#998e72'], tetto: ['#a05e3d', '#7c452d'], liquido: ['#3d5e66', '#83b6bf'], verde: ['#57702c', '#3a4a1c'], metallo: ['#9c9a8c', '#67655b'] },
  vetro: { nome: 'Cresta di vetro nero', terra: ['#47403f', '#605755', '#2a2627'], muro: ['#928886', '#645c5b'], tetto: ['#4c3c45', '#352a30'], liquido: ['#181217', '#8a3f5e'], verde: ['#5c4b3a', '#42352a'], metallo: ['#807878', '#524c4c'] },
};
export const BIOMA_DI_SCENARIO = { 1: 'sotterraneo', 2: 'santuario', 3: 'fango', 4: 'stazione', 5: 'cenere', 6: 'zolfo', 7: 'deposito', 8: 'alveare', 9: 'spazioporto', 10: 'piazza', 11: 'relitto', 12: 'rovine', 13: 'campi', 14: 'vetro', 15: 'fango' };

/** The names of the layouts, by Cover. */
export const DISEGNI = [
  ['crateri', 'strada', 'detriti', 'pozze', 'crepe', 'sterpi'],
  ['sacchi', 'muro rotto', 'rottame', 'cavalli di frisia', 'casse', 'boschetto'],
  ['casa diroccata', 'trincea', 'serbatoi', 'aereo caduto', 'cortile', 'massi'],
  ['bunker', 'cattedrale', 'isolato', 'fabbrica', 'fortino', 'rupe'],
];
export const COLLINE = ['cresta', 'altura', 'due cime'];
export const INVALICABILI = ['baratro', 'canale', 'falla', 'squarcio'];
export const LUOGHI = ['santuario', 'antenna', 'vox', 'cassa', 'serbatoi', 'generatore', 'portone', 'campana', 'reliquia', 'osservatorio', 'piazzola', 'nodo', 'avamposto'];
// for each scenario: the places of the objectives worth 1, 2 and 3 points
const LUOGO_DI_SCENARIO = {
  2: ['avamposto', 'reliquia', 'santuario'], 3: ['avamposto'], 4: ['vox', 'avamposto'], 5: ['cassa'], 7: ['avamposto', 'serbatoi', 'serbatoi'],
  8: ['vox', 'vox', 'generatore'], 9: ['portone'], 10: ['campana', 'reliquia'], 11: ['cassa', 'reliquia'], 12: ['avamposto', 'vox', 'portone'],
  13: ['osservatorio', 'antenna'], 15: ['osservatorio'],
};

/** The place painted on a tile of a map: the beacon, the landing pad, or what the scenario's objectives are. */
export function luogoDi(scenario, casella, mappa) {
  if (mappa.pad === casella.t) return 'piazzola';
  if (mappa.faro === casella.t) return scenario === 10 ? 'nodo' : 'antenna';
  const l = LUOGO_DI_SCENARIO[scenario];
  return casella.punti && l ? l[Math.min(casella.punti, l.length) - 1] : null;
}

/** Which layout each tile of a map gets: tiles of the same kind take different ones, as far as there are. */
export function disposizione(caselle, seme) {
  const r = caso(seme * 7919 + 13);
  const mescola = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ordini = [0, 1, 2, 3].map(() => mescola(6)), colline = mescola(3), vuoti = mescola(4), presi = [0, 0, 0, 0];
  let nc = 0, nv = 0;
  return caselle.map((c) => c.invalicabile ? vuoti[nv++ % 4] : c.collina ? colline[nc++ % 3] : ordini[c.cop][presi[c.cop]++ % 6]);
}

// ---------------------------------------------------------------- tools
function caso(seme) {
  let a = seme >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const tinta = (h, k) => { const v = rgb(h).map((x) => Math.max(0, Math.min(255, Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k))))); return '#' + v.map((x) => x.toString(16).padStart(2, '0')).join(''); };
const TAU = Math.PI * 2;

// a pen over one canvas, in tile units (0 to 100)
function pennello(canvas, seme, bio) {
  const c = canvas.getContext('2d');
  const K = canvas.width / 100;
  c.setTransform(K, 0, 0, K, 0, 0);
  const r = caso(seme);
  const tra = (a, b) => a + (b - a) * r();
  const scegli = (l) => l[Math.floor(r() * l.length)];
  // a soft shadow as long as the thing is high (0 none, 1 a sandbag, 4 a tower)
  const ombra = (h) => { c.shadowColor = h ? 'rgba(12,9,4,.6)' : 'transparent'; c.shadowBlur = h ? (0.6 + h * 0.8) * K : 0; c.shadowOffsetX = h * 1.15 * K; c.shadowOffsetY = h * 1.45 * K; };
  const p = { c, r, K, tra, scegli, ombra, bio };

  p.forma = (punti, colore, h = 0) => { c.beginPath(); punti.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); ombra(h); c.fillStyle = colore; c.fill(); ombra(0); };
  // an irregular closed blob, smooth
  p.blob = (cx, cy, rx, ry = rx, n = 11, irr = .28, giro = 0) => {
    const pt = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + giro, k = 1 - irr + 2 * irr * r(); const x = rx * k * Math.cos((i / n) * TAU), y = ry * k * Math.sin((i / n) * TAU); pt.push([cx + x * Math.cos(giro) - y * Math.sin(giro), cy + x * Math.sin(giro) + y * Math.cos(giro)]); }
    return pt;
  };
  p.liscia = (pt, colore, h = 0, bordo = null, sp = 0) => {
    const n = pt.length;
    c.beginPath(); c.moveTo((pt[n - 1][0] + pt[0][0]) / 2, (pt[n - 1][1] + pt[0][1]) / 2);
    for (let i = 0; i < n; i++) { const [x, y] = pt[i], [u, v] = pt[(i + 1) % n]; c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); }
    c.closePath();
    if (colore) { ombra(h); c.fillStyle = colore; c.fill(); ombra(0); }
    if (bordo) { c.strokeStyle = bordo; c.lineWidth = sp; c.stroke(); }
  };
  p.cerchio = (x, y, raggio, colore, h = 0) => { c.beginPath(); c.arc(x, y, raggio, 0, TAU); ombra(h); c.fillStyle = colore; c.fill(); ombra(0); };
  p.anello = (x, y, raggio, colore, sp) => { c.beginPath(); c.arc(x, y, raggio, 0, TAU); c.strokeStyle = colore; c.lineWidth = sp; c.stroke(); };
  p.linea = (punti, colore, sp, h = 0, capo = 'round', tratto = null) => { c.beginPath(); punti.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); ombra(h); c.strokeStyle = colore; c.lineWidth = sp; c.lineCap = capo; c.lineJoin = 'round'; if (tratto) c.setLineDash(tratto); c.stroke(); c.setLineDash([]); ombra(0); };
  p.sfumato = (x, y, r0, r1, colori) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); colori.forEach(([q, col]) => g.addColorStop(q, col)); return g; };
  p.ruota = (cx, cy, ang, f) => { c.save(); c.translate(cx, cy); c.rotate(ang); f(); c.restore(); };
  return p;
}

// ---------------------------------------------------------------- the ground
// soft blotches: a tiny canvas of random colours stretched over the tile
function chiazze(p, n, colori, alfa) {
  const t = document.createElement('canvas'); t.width = t.height = n;
  const x = t.getContext('2d'), img = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) img.data.set([...rgb(p.scegli(colori)), Math.floor(p.r() * alfa * 255)], i * 4);
  x.putImageData(img, 0, 0);
  p.c.imageSmoothingEnabled = true; p.c.imageSmoothingQuality = 'high';
  p.c.drawImage(t, -100 / n, -100 / n, 100 + 200 / n, 100 + 200 / n);
}
function grana(p, quanti, colore, a0, a1, s0 = .35, s1 = 1) {
  const { c } = p;
  c.fillStyle = colore;
  for (let i = 0; i < quanti; i++) { c.globalAlpha = p.tra(a0, a1); const s = p.tra(s0, s1); c.fillRect(p.r() * 100, p.r() * 100, s, s * p.tra(.6, 1.4)); }
  c.globalAlpha = 1;
}
function ciuffi(p, quanti, colori, zona = [0, 0, 100, 100]) {
  for (let i = 0; i < quanti; i++) {
    const x = p.tra(zona[0], zona[2]), y = p.tra(zona[1], zona[3]), col = p.scegli(colori);
    for (let k = 0; k < 4; k++) p.linea([[x + p.tra(-1.2, 1.2), y + 1], [x + p.tra(-2, 2), y - p.tra(1.2, 2.8)]], col, .55);
  }
}
function crepa(p, x, y, lungo, ang, sp = .7) {
  const pt = [[x, y]];
  for (let i = 0; i < lungo / 5; i++) { ang += p.tra(-.7, .7); x += 5 * Math.cos(ang); y += 5 * Math.sin(ang); pt.push([x, y]); if (p.r() < .25) p.linea([[x, y], [x + p.tra(-6, 6), y + p.tra(-6, 6)]], 'rgba(20,14,8,.45)', sp * .6); }
  p.linea(pt, 'rgba(20,14,8,.55)', sp);
  p.linea(pt.map(([a, b]) => [a + .6, b + .7]), 'rgba(255,245,220,.18)', sp * .6);
}
function lastre(p, lato, sfalsa, colore, fughe, buchi = 0) {
  const { c } = p;
  for (let j = -1; j * lato < 100; j++) for (let i = -1; i * lato < 100; i++) {
    const x = i * lato + (j % 2 ? sfalsa : 0) + p.tra(-.6, .6), y = j * lato + p.tra(-.6, .6);
    if (p.r() < buchi) continue;
    c.fillStyle = rgba(colore, p.tra(.08, .32)); c.fillRect(x + .6, y + .6, lato - 1.2, lato - 1.2);
    p.linea([[x + .6, y + lato - .6], [x + .6, y + .6], [x + lato - .6, y + .6]], 'rgba(255,248,230,.16)', .7, 0, 'butt');
    p.linea([[x + lato - .5, y + .6], [x + lato - .5, y + lato - .5], [x + .6, y + lato - .5]], fughe, .9, 0, 'butt');
    if (p.r() < .14) crepa(p, x + p.tra(2, lato - 2), y + p.tra(2, lato - 2), 9, p.r() * TAU, .5);
  }
}
function piastre(p, lato, m) {
  const { c } = p;
  for (let j = 0; j * lato < 100; j++) for (let i = 0; i * lato < 100; i++) {
    const x = i * lato, y = j * lato;
    const g = c.createLinearGradient(x, y, x + lato, y + lato);
    const k = p.tra(-.14, .12);
    g.addColorStop(0, tinta(m[0], k + .08)); g.addColorStop(1, tinta(m[1], k));
    c.fillStyle = g; c.globalAlpha = .55; c.fillRect(x, y, lato, lato); c.globalAlpha = 1;
    p.linea([[x + .4, y + lato], [x + .4, y + .4], [x + lato, y + .4]], 'rgba(255,255,255,.22)', .6, 0, 'butt');
    p.linea([[x + lato - .4, y], [x + lato - .4, y + lato - .4], [x, y + lato - .4]], 'rgba(0,0,0,.5)', .9, 0, 'butt');
    for (const [a, b] of [[2.2, 2.2], [lato - 2.2, 2.2], [2.2, lato - 2.2], [lato - 2.2, lato - 2.2]]) { p.cerchio(x + a, y + b, .85, 'rgba(0,0,0,.45)'); p.cerchio(x + a - .25, y + b - .25, .55, 'rgba(255,255,255,.35)'); }
    if (p.r() < .16) for (let q = 0; q < 5; q++) p.linea([[x + 4, y + 4 + q * 2.4], [x + lato - 4, y + 4 + q * 2.4]], 'rgba(0,0,0,.45)', 1, 0, 'round');
  }
}
function strada(p, colore, largo, ang, ruote = true) {
  p.ruota(50, 50, ang, () => {
    const y0 = p.tra(-16, 16), curva = p.tra(-14, 14);
    const pt = []; for (let x = -75; x <= 75; x += 10) pt.push([x, y0 + curva * Math.sin(x / 48)]);
    p.linea(pt, rgba(colore, .55), largo, 0, 'butt');
    p.linea(pt.map(([x, y]) => [x, y - largo / 2]), 'rgba(40,30,15,.3)', 1.6);
    p.linea(pt.map(([x, y]) => [x, y + largo / 2]), 'rgba(40,30,15,.3)', 1.6);
    if (ruote) for (const o of [-largo / 4, largo / 4]) p.linea(pt.map(([x, y]) => [x, y + o]), 'rgba(35,26,14,.38)', 2.4, 0, 'butt', [1.6, .9]);
  });
}
function pozza(p, x, y, rx, ry, liq) {
  const pt = p.blob(x, y, rx, ry, 10, .3);
  p.liscia(p.blob(x, y, rx * 1.18, ry * 1.18, 10, .25), 'rgba(25,18,8,.35)');
  p.liscia(pt, liq[0], 0, 'rgba(10,8,5,.5)', .8);
  p.c.save(); p.c.globalAlpha = .55; p.linea([[x - rx * .5, y - ry * .25], [x - rx * .15, y - ry * .45], [x + rx * .25, y - ry * .4]], liq[1], 1.3); p.linea([[x + rx * .05, y + ry * .3], [x + rx * .4, y + ry * .2]], liq[1], .9); p.c.restore();
}

// what each landscape paints on the ground before anything stands on it
const DETTAGLI = {
  sotterraneo(p) {
    lastre(p, 26, 11, p.bio.terra[1], 'rgba(12,14,10,.55)', .06);
    for (let i = 0; i < 3; i++) pozza(p, p.tra(8, 92), p.tra(8, 92), p.tra(6, 13), p.tra(4, 9), p.bio.liquido);
    const x = p.tra(12, 78), y = p.scegli([3, 91]);
    p.c.fillStyle = '#23261f'; p.c.fillRect(x, y, 12, 6); for (let q = 1; q < 6; q++) p.linea([[x + q * 2, y + .5], [x + q * 2, y + 5.5]], '#7d8479', .8, 0, 'butt');
    tubo(p, [[-4, p.scegli([9, 90])], [104, p.scegli([12, 87])]], 3.6);
  },
  santuario(p) { strada(p, '#d9c794', p.tra(20, 28), p.r() < .5 ? 0 : Math.PI / 2, false); for (let i = 0; i < 70; i++) p.cerchio(p.r() * 100, p.r() * 100, p.tra(.5, 1.4), rgba(p.scegli(['#d8c9a0', '#8d774f', '#efe0b6']), .7)); ciuffi(p, 14, p.bio.verde); },
  fango(p) {
    strada(p, '#4d3f29', 17, p.tra(-.9, .9), true);
    for (let i = 0; i < 5; i++) pozza(p, p.tra(5, 95), p.tra(5, 95), p.tra(2.5, 7), p.tra(1.8, 4.5), p.bio.liquido);
    ciuffi(p, 10, p.bio.verde);
  },
  stazione(p) {
    for (let i = 0; i < 9; i++) roccia(p, p.r() * 100, p.r() * 100, p.tra(1.5, 3.4), p.bio.muro[1], .7);
    const y = p.tra(10, 90); p.linea([[-4, y], [30, y + p.tra(-9, 9)], [62, y + p.tra(-9, 9)], [104, y + p.tra(-9, 9)]], 'rgba(20,20,18,.65)', 1.1);
    ciuffi(p, 18, p.bio.verde);
  },
  cenere(p) {
    for (let i = 0; i < 24; i++) { const x = p.r() * 100, y = p.r() * 100, l = p.tra(8, 22); p.linea([[x, y], [x + l * .5, y - p.tra(1, 3)], [x + l, y - p.tra(0, 2)]], rgba('#e4dfd3', p.tra(.14, .34)), p.tra(1, 2.6)); }
    grana(p, 160, '#2b2824', .25, .6, .5, 1.4);
    for (let i = 0; i < 3; i++) p.liscia(p.blob(p.r() * 100, p.r() * 100, p.tra(10, 18), p.tra(4, 7), 10, .2, p.tra(-.4, .4)), rgba('#c9c3b7', .45), 1);
  },
  zolfo(p) {
    for (let i = 0; i < 6; i++) { const x = p.r() * 100, y = p.r() * 100, k = p.tra(4, 11); p.liscia(p.blob(x, y, k, k * .7, 12, .4), rgba('#d9c443', .55), 0, rgba('#f5e79a', .55), 1.2); p.liscia(p.blob(x, y, k * .45, k * .3, 9, .4), rgba('#8f7812', .6)); }
    for (let i = 0; i < 4; i++) crepa(p, p.r() * 100, p.r() * 100, p.tra(20, 40), p.r() * TAU, .8);
  },
  deposito(p) {
    lastre(p, 34, 0, p.bio.terra[1], 'rgba(25,22,15,.5)');
    for (let i = 0; i < 5; i++) p.liscia(p.blob(p.r() * 100, p.r() * 100, p.tra(4, 12), p.tra(3, 9), 12, .45), rgba('#15110a', p.tra(.22, .5)));
    const x = p.scegli([9, 91]); p.linea([[x, -4], [x, 104]], 'rgba(222,180,40,.75)', 2.2, 0, 'butt', [9, 4]);
  },
  alveare(p) {
    piastre(p, 25, p.bio.metallo);
    for (let i = 0; i < 2; i++) { const y = p.tra(5, 95); p.linea([[-4, y], [35, y + p.tra(-22, 22)], [68, y + p.tra(-22, 22)], [104, y + p.tra(-9, 9)]], 'rgba(12,10,16,.6)', 1.5, .8); }
  },
  spazioporto(p) {
    lastre(p, 38, 0, p.bio.terra[1], 'rgba(30,30,26,.45)');
    const o = p.r() < .5, q = p.tra(16, 84);
    p.linea(o ? [[-4, q], [104, q]] : [[q, -4], [q, 104]], 'rgba(238,238,225,.6)', 2.4, 0, 'butt', [10, 6]);
    p.linea(o ? [[-4, q + 7], [104, q + 7]] : [[q + 7, -4], [q + 7, 104]], 'rgba(224,178,40,.6)', 1.6, 0, 'butt');
    for (let i = 0; i < 4; i++) { const x = p.r() * 100, y = p.r() * 100, k = p.tra(5, 12); p.cerchio(x, y, k, p.sfumato(x, y, 0, k, [[0, 'rgba(20,16,10,.45)'], [1, 'rgba(20,16,10,0)']])); }
  },
  piazza(p) {
    lastre(p, 14, 7, p.bio.muro[0], 'rgba(30,24,16,.45)', .04);
    const x = p.tra(30, 70), y = p.tra(30, 70);
    for (const k of [26, 30]) p.anello(x, y, k, rgba('#e7d9b8', .15), 1.2);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; p.linea([[x + 26 * Math.cos(a), y + 26 * Math.sin(a)], [x + 30 * Math.cos(a), y + 30 * Math.sin(a)]], rgba('#e7d9b8', .15), .9); }
  },
  relitto(p) {
    piastre(p, 33.34, p.bio.metallo);
    const o = p.r() < .5;
    p.c.save(); p.c.beginPath(); if (o) p.c.rect(0, 92, 100, 8); else p.c.rect(92, 0, 8, 100); p.c.clip();
    for (let q = -100; q < 200; q += 9) p.linea([[q, -4], [q - 24, 104]], 'rgba(226,182,40,.75)', 3.6, 0, 'butt');
    p.c.restore();
    for (let i = 0; i < 9; i++) { const x = p.r() * 100, y = p.r() * 100; p.linea([[x, y], [x + p.tra(-2, 2), y + p.tra(4, 14)]], rgba('#8a4a22', p.tra(.25, .5)), p.tra(.8, 2)); }
  },
  rovine(p) {
    lastre(p, 20, 10, p.bio.terra[1], 'rgba(28,22,12,.4)', .3);
    for (let i = 0; i < 60; i++) { const x = p.r() * 100, y = p.r() * 100; p.forma([[0, 0], [2.4, .3], [2, 1.6], [.3, 1.2]].map(([a, b]) => [a + x, b + y]), rgba(p.scegli([p.bio.muro[0], p.bio.muro[1], p.bio.tetto[0]]), .75), .4); }
  },
  campi(p) {
    const ang = p.scegli([0, Math.PI / 2, .35, -.35]);
    p.ruota(50, 50, ang, () => { for (let y = -75; y < 75; y += 5.5) { p.linea([[-75, y], [75, y + p.tra(-1.5, 1.5)]], rgba(p.bio.terra[2], .5), 1.8); p.linea([[-75, y + 2], [75, y + 2 + p.tra(-1.5, 1.5)]], rgba('#d8d084', .18), 1.1); } });
    ciuffi(p, 34, [p.bio.verde[0], p.bio.verde[1], '#b3a95a']);
  },
  vetro(p) {
    for (let i = 0; i < 34; i++) {
      const x = p.r() * 100, y = p.r() * 100, k = p.tra(2, 7), a = p.r() * TAU;
      const pt = [0, 2.3, 4.1].map((d) => [x + k * Math.cos(a + d) * (d ? .6 : 1.4), y + k * Math.sin(a + d) * (d ? .6 : 1.4)]);
      p.forma(pt, p.scegli(['#1a1719', '#2a2428', '#0f0d10']), .6);
      p.linea([pt[0], pt[1]], 'rgba(235,215,235,.45)', .45);
    }
    for (let i = 0; i < 4; i++) { const x = p.r() * 100, y = p.r() * 100, k = p.tra(12, 24); p.cerchio(x, y, k, p.sfumato(x, y, 0, k, [[0, 'rgba(150,60,40,.28)'], [1, 'rgba(150,60,40,0)']])); }
  },
};

function fondo(p) {
  const { c, bio } = p;
  const [base, chiaro, scuro] = [tinta(bio.terra[0], .1), tinta(bio.terra[1], .16), tinta(bio.terra[2], .08)];
  c.fillStyle = base; c.fillRect(0, 0, 100, 100);
  chiazze(p, 5, [chiaro, scuro], .7);
  chiazze(p, 13, [chiaro, scuro], .45);
  chiazze(p, 41, [chiaro, scuro, '#ffffff', '#000000'], .16);
  grana(p, 420, '#15100a', .12, .38);
  grana(p, 230, '#fff4d8', .08, .28);
}

// ---------------------------------------------------------------- the things that stand on it
function macerie(p, cx, cy, quante, raggio, colori = null) {
  const col = colori ?? [p.bio.muro[0], p.bio.muro[1], tinta(p.bio.muro[1], -.3)];
  for (let i = 0; i < quante; i++) {
    const a = p.r() * TAU, d = Math.sqrt(p.r()) * raggio, x = cx + d * Math.cos(a), y = cy + d * Math.sin(a), k = p.tra(.9, 2.8), g = p.r() * TAU;
    p.forma([0, 1.4, 2.9, 4.4].map((q) => [x + k * p.tra(.6, 1.2) * Math.cos(g + q), y + k * p.tra(.6, 1.2) * Math.sin(g + q)]), p.scegli(col), p.tra(.4, 1));
  }
}
function cratere(p, x, y, k) {
  for (let i = 0; i < 16; i++) { const a = p.r() * TAU, l = k * p.tra(1.3, 2.1); p.linea([[x + k * Math.cos(a), y + k * Math.sin(a)], [x + l * Math.cos(a), y + l * Math.sin(a)]], rgba(p.scegli(['#2a2015', '#d9c9a6']), p.tra(.18, .42)), p.tra(.6, 1.8)); }
  p.liscia(p.blob(x, y, k * 1.38, k * 1.3, 13, .14), rgba(p.bio.terra[1], .95), 1.1);
  p.liscia(p.blob(x, y, k, k * .94, 12, .12), tinta(p.bio.terra[2], -.35));
  // a hole: its top left wall is in shadow, its bottom right one catches the light
  p.cerchio(x, y, k * .92, p.sfumato(x - k * .45, y - k * .45, k * .15, k * 1.5, [[0, 'rgba(8,6,3,.85)'], [.55, 'rgba(10,8,4,.45)'], [1, 'rgba(255,240,205,.28)']]));
  p.c.beginPath(); p.c.arc(x, y, k * 1.08, .05 * Math.PI, .95 * Math.PI * .9); p.c.strokeStyle = 'rgba(255,245,215,.4)'; p.c.lineWidth = 1.1; p.c.stroke();
  macerie(p, x, y, 5, k * 1.9, [p.bio.terra[2], p.bio.terra[1]]);
}
function roccia(p, x, y, k, colore, h = 2) {
  const n = 7, pt = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + p.tra(-.2, .2), d = k * p.tra(.75, 1.2); pt.push([x + d * Math.cos(a), y + d * Math.sin(a) * .86]); }
  p.forma(pt, colore, h);
  const cima = [x - k * .18, y - k * .22];
  for (let i = 0; i < n; i++) {
    const [a, b] = [pt[i], pt[(i + 1) % n]], mx = (a[0] + b[0]) / 2 - x, my = (a[1] + b[1]) / 2 - y;
    const luce = -(mx + my) / (Math.hypot(mx, my) * Math.SQRT2 || 1);
    p.forma([a, b, cima], luce > 0 ? `rgba(255,248,226,${.34 * luce})` : `rgba(12,8,4,${-.46 * luce})`);
    p.linea([cima, a], 'rgba(20,14,8,.25)', .35);
  }
}
function muro(p, a, b, sp, h = 2.6) {
  const [x1, y1] = a, [x2, y2] = b, l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / (l || 1), uy = (y2 - y1) / (l || 1);
  p.linea([a, b], p.bio.muro[1], sp, h, 'butt');
  p.linea([[x1 - .45, y1 - .6], [x2 - .45, y2 - .6]], p.bio.muro[0], sp * .66, 0, 'butt');
  for (let d = p.tra(2, 4); d < l - 1; d += p.tra(3, 5)) { const x = x1 + ux * d, y = y1 + uy * d; p.linea([[x - uy * sp * .5, y + ux * sp * .5], [x + uy * sp * .5, y - ux * sp * .5]], 'rgba(35,28,18,.42)', .55, 0, 'butt'); }
  for (const [x, y] of [a, b]) macerie(p, x, y, 3, sp * .9);
}
function casa(p, cx, cy, w, h, ang, tetto = .6, colori = null) {
  const T = colori ?? p.bio.tetto;
  p.ruota(cx, cy, ang, () => {
    const { c } = p, x = -w / 2, y = -h / 2;
    p.forma([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], '#302b23', 2.8);
    for (let i = 0; i < 12; i++) { const bx = p.tra(x, x + w - 3), by = p.tra(y, y + h - 3); p.forma([[0, 0], [2.6, .4], [1.8, 2], [.2, 1.6]].map(([a, b]) => [a + bx, b + by]), rgba(p.scegli([p.bio.muro[1], T[0]]), .75)); }
    // what is left of the roof: two slopes, the torn edge towards one side
    if (tetto > 0) {
      const taglio = x + w * tetto;
      const bordo = [[x, y], [taglio + p.tra(-3, 3), y]];
      for (let q = 1; q < 5; q++) bordo.push([taglio + p.tra(-6, 5), y + (h * q) / 5]);
      bordo.push([taglio + p.tra(-3, 3), y + h], [x, y + h]);
      c.save(); c.beginPath(); bordo.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.clip();
      c.fillStyle = tinta(T[0], .1); c.fillRect(x, y, w, h / 2);
      c.fillStyle = tinta(T[1], -.18); c.fillRect(x, y + h / 2, w, h / 2);
      for (let r = y + 2.6; r < y + h; r += 2.8) p.linea([[x, r], [x + w, r]], 'rgba(20,12,6,.34)', .5, 0, 'butt');
      for (let q = x + 2; q < x + w; q += 3.4) p.linea([[q, y], [q + p.tra(-.5, .5), y + h]], 'rgba(255,235,205,.13)', .45, 0, 'butt');
      p.linea([[x, y + h / 2], [x + w, y + h / 2]], tinta(T[0], .35), 1.2, 0, 'butt');
      c.restore();
      p.linea(bordo.slice(1, -1), 'rgba(15,10,5,.6)', .8);
      for (let q = 0; q < 2; q++) { const bx = p.tra(x + 2, taglio - 7), by = p.tra(y + 2, y + h - 6); if (taglio - x > 10) p.liscia(p.blob(bx + 2, by + 2, p.tra(1.5, 3.4), p.tra(1.3, 2.8), 7, .5), '#231d16'); }
    }
    // beams across the open part, and the broken walls around
    for (let q = x + w * Math.max(tetto, .1) + 3; q < x + w - 2; q += p.tra(5, 7)) p.linea([[q, y + 1], [q + p.tra(-1.5, 1.5), y + h - p.tra(1, h * .5)]], '#6b5338', 1.2, 1);
    const salta = Math.floor(p.r() * 4);
    [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]].forEach(([a, b], i) => {
      if (i === salta) { const m = (q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; muro(p, a, m(.22), 2.6, 1.4); muro(p, m(.68), b, 2.6, 1.4); return; }
      muro(p, a, b, 2.6, 1.6);
    });
  });
  macerie(p, cx + p.tra(-w, w) * .45, cy + h * .62, 7, 6);
}
function sacchi(p, punti) {
  for (let i = 0; i < punti.length - 1; i++) {
    const [x1, y1] = punti[i], [x2, y2] = punti[i + 1], l = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(l / 4.6)), a = Math.atan2(y2 - y1, x2 - x1);
    for (const strato of [0, 1]) for (let k = strato ? 1 : 0; k < n; k++) {
      const q = (k + (strato ? 0 : .5)) / n, x = x1 + (x2 - x1) * q - strato * .5, y = y1 + (y2 - y1) * q - strato * 1.1;
      p.ruota(x, y, a + p.tra(-.14, .14), () => {
        const { c } = p;
        c.beginPath(); c.ellipse(0, 0, 2.9, 2, 0, 0, TAU); p.ombra(strato ? .6 : 1.3); c.fillStyle = p.scegli(['#a8976c', '#9a8a62', '#b4a478']); c.fill(); p.ombra(0);
        c.beginPath(); c.ellipse(-.4, -.6, 2, .9, 0, 0, TAU); c.fillStyle = 'rgba(255,244,214,.3)'; c.fill();
        p.linea([[-1.6, .5], [1.6, .5]], 'rgba(50,38,20,.5)', .35, 0, 'butt', [.7, .5]);
      });
    }
  }
}
function filo(p, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let d = 0; d < l; d += 2.6) { const q = d / l, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q; p.anello(x + p.tra(-.5, .5), y + p.tra(-.5, .5), 2.2, 'rgba(22,18,12,.75)', .45); }
  for (const q of [0, .5, 1]) p.cerchio(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 1.1, '#4d3c26', 1.4);
}
function albero(p, x, y, k) {
  p.cerchio(x + k * .5, y + k * .6, k * .9, 'rgba(15,14,6,.34)');
  for (let i = 0; i < 9; i++) {
    const a = p.r() * TAU, d = p.r() * k * .62, u = x + d * Math.cos(a), v = y + d * Math.sin(a), rr = k * p.tra(.4, .62);
    p.cerchio(u, v, rr, p.bio.verde[1], 1.6);
    p.cerchio(u - rr * .18, v - rr * .2, rr * .74, p.sfumato(u - rr * .4, v - rr * .45, 0, rr, [[0, tinta(p.bio.verde[0], .28)], [1, p.bio.verde[0]]]));
  }
  for (let i = 0; i < k * 3; i++) { const a = p.r() * TAU, d = p.r() * k; p.cerchio(x + d * Math.cos(a), y + d * Math.sin(a), .45, rgba('#d9d59a', p.tra(.1, .4))); }
}
function cassa(p, x, y, s, ang, colore = '#8a6a43') {
  p.ruota(x, y, ang, () => {
    const h = s / 2;
    p.forma([[-h, -h], [h, -h], [h, h], [-h, h]], colore, 1.8);
    p.forma([[-h, -h], [h, -h], [h - .9, -h + .9], [-h + .9, -h + .9]], 'rgba(255,238,200,.35)');
    p.linea([[-h + .8, -h + .8], [h - .8, -h + .8], [h - .8, h - .8], [-h + .8, h - .8], [-h + .8, -h + .8], [h - .8, h - .8]], 'rgba(40,26,12,.65)', .75, 0, 'butt');
  });
}
function barile(p, x, y, k, colore) {
  p.cerchio(x, y, k, tinta(colore, -.25), 2.2);
  p.cerchio(x - .3, y - .4, k * .84, colore);
  p.anello(x - .3, y - .4, k * .62, 'rgba(20,14,8,.45)', .6);
  p.cerchio(x - .3 - k * .3, y - .4 - k * .3, k * .26, 'rgba(255,245,220,.45)');
  p.cerchio(x + k * .25, y + k * .15, k * .13, 'rgba(20,14,8,.7)');
}
function serbatoio(p, x, y, k) {
  const m = p.bio.metallo;
  p.cerchio(x, y, k, m[1], 3.6);
  p.cerchio(x - .5, y - .7, k * .93, p.sfumato(x - k * .4, y - k * .45, 0, k * 1.5, [[0, tinta(m[0], .35)], [.55, m[0]], [1, tinta(m[1], -.25)]]));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; p.linea([[x - .5, y - .7], [x - .5 + k * .9 * Math.cos(a), y - .7 + k * .9 * Math.sin(a)]], 'rgba(20,18,14,.24)', .6); }
  p.cerchio(x - .5, y - .7, k * .22, m[1], 1); p.cerchio(x - .7, y - 1, k * .15, tinta(m[0], .25));
  p.anello(x - .5, y - .7, k * .93, 'rgba(20,16,10,.4)', .7);
  for (let i = 0; i < 5; i++) { const a = p.r() * TAU; p.linea([[x + k * .45 * Math.cos(a), y + k * .45 * Math.sin(a)], [x + k * .9 * Math.cos(a), y + k * .9 * Math.sin(a)]], rgba('#8a4a22', .45), p.tra(.8, 1.8)); }
}
function tubo(p, punti, sp) {
  const m = p.bio.metallo;
  p.linea(punti, m[1], sp, 1.8, 'butt');
  p.linea(punti.map(([x, y]) => [x - .2, y - sp * .14]), m[0], sp * .56, 0, 'butt');
  p.linea(punti.map(([x, y]) => [x - .3, y - sp * .24]), 'rgba(255,255,255,.35)', sp * .14, 0, 'butt');
  for (let i = 0; i < punti.length - 1; i++) {
    const [x1, y1] = punti[i], [x2, y2] = punti[i + 1], l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / (l || 1), uy = (y2 - y1) / (l || 1);
    for (let d = 9; d < l - 3; d += 17) { const x = x1 + ux * d, y = y1 + uy * d; p.linea([[x - uy * sp * .68, y + ux * sp * .68], [x + uy * sp * .68, y - ux * sp * .68]], tinta(m[1], -.25), 1.5, .6, 'butt'); }
  }
}
function veicolo(p, x, y, ang, k = 1) {
  p.cerchio(x, y, 19 * k, p.sfumato(x, y, 3, 19 * k, [[0, 'rgba(10,7,3,.6)'], [1, 'rgba(10,7,3,0)']]));
  p.ruota(x, y, ang, () => {
    const s = (pt) => pt.map(([a, b]) => [a * k, b * k]);
    const ruggine = p.scegli(['#7b4a2e', '#6a5a3a', '#5f6153']);
    for (const o of [-9.5, 6]) { p.forma(s([[-14, o], [13, o], [13, o + 3.8], [-14, o + 3.8]]), '#26221c', 1.4); for (let q = -13; q < 13; q += 2.6) p.linea(s([[q, o], [q, o + 3.8]]), '#55493a', .8, 0, 'butt'); }
    p.forma(s([[-12.5, -6.4], [8, -6.4], [14, -2.5], [14, 2.5], [8, 6.4], [-12.5, 6.4]]), ruggine, 2.4);
    p.forma(s([[-12.5, -6.4], [8, -6.4], [14, -2.5], [9, -3.4], [-11, -3.4]]), 'rgba(255,238,205,.22)');
    p.linea(s([[-9, -6], [-9, 6]]), 'rgba(20,12,6,.5)', .8); p.linea(s([[4, -6], [4, 6]]), 'rgba(20,12,6,.5)', .8);
    p.cerchio(-2 * k, 0, 5.2 * k, tinta(ruggine, -.12), 2);
    p.cerchio(-3 * k, -1 * k, 3.4 * k, tinta(ruggine, .18));
    p.linea(s([[1, 1], [17, 4.4]]), '#3a322a', 2.2 * k, 1.8, 'butt');
    p.cerchio(-3.4 * k, -.6 * k, 1.5 * k, '#1f1a14');
    for (let q = 0; q < 16; q++) p.cerchio(p.tra(-12, 11) * k, p.tra(-6, 6) * k, p.tra(.4, 1.8) * k, rgba(p.scegli(['#2a160a', '#b5652c']), p.tra(.3, .75)));
  });
  macerie(p, x + p.tra(-14, 14), y + p.tra(-10, 10), 6, 7, ['#5b4632', '#2f2a24', '#8a6a4a']);
}
function aereo(p, x, y, ang) {
  p.cerchio(x, y, 30, p.sfumato(x, y, 4, 30, [[0, 'rgba(10,7,3,.55)'], [1, 'rgba(10,7,3,0)']]));
  p.linea([[x - 38 * Math.cos(ang), y - 38 * Math.sin(ang)], [x - 14 * Math.cos(ang), y - 14 * Math.sin(ang)]], 'rgba(30,20,10,.5)', 9);
  p.ruota(x, y, ang, () => {
    const m = p.bio.metallo;
    p.forma([[-4, -3], [3, -25], [10, -24], [9, -3]], m[1], 2.2);                  // one wing, whole
    p.forma([[-3, -3], [3, -22], [7, -22], [6, -3]], m[0]);
    p.forma([[-6, 3], [-1, 17], [2, 12], [5, 16], [8, 3]], m[1], 2);                // the other, torn off
    p.forma([[-23, -2.6], [-14, -6], [14, -5], [23, 0], [14, 5], [-14, 6], [-23, 2.6]], m[0], 3.4);
    p.forma([[-23, -2.6], [-14, -6], [14, -5], [23, 0], [12, -1.6], [-14, -1.6]], 'rgba(255,255,255,.22)');
    p.forma([[13, -2.6], [19, 0], [13, 2.6], [9, 0]], '#1c2a30');
    for (const q of [-13, -6, 2]) p.linea([[q, -5.6], [q - .6, 5.6]], 'rgba(15,12,8,.45)', .7);
    p.forma([[-23, -2], [-28, -10], [-22, -9], [-17, -3]], m[1], 2);
    p.forma([[-23, 2], [-28, 10], [-22, 9], [-17, 3]], m[1], 2);
    p.liscia(p.blob(-5, 1, 5, 3.4, 9, .5), '#191410');
    p.liscia(p.blob(-5, 1, 2.4, 1.6, 7, .5), 'rgba(214,108,40,.75)');
  });
  macerie(p, x + 22, y + 16, 8, 9, [p.bio.metallo[0], p.bio.metallo[1], '#2f2a24']);
}
function colonna(p, x, y, k = 2.6) { p.cerchio(x, y, k, p.bio.muro[1], 3); p.cerchio(x - .3, y - .45, k * .78, p.bio.muro[0]); p.anello(x - .3, y - .45, k * .46, 'rgba(40,32,20,.4)', .5); }
function trincea(p, punti) {
  p.linea(punti, rgba(p.bio.terra[1], .95), 17, 1, 'round');
  p.linea(punti, tinta(p.bio.terra[2], -.45), 10.5, 0, 'round');
  p.linea(punti.map(([x, y]) => [x + .6, y + 1]), tinta(p.bio.terra[2], -.2), 7, 0, 'round');
  p.linea(punti.map(([x, y]) => [x + .6, y + 1]), '#7a603d', 6, 0, 'butt', [1.9, .8]);
  for (const lato of [-1, 1]) sacchi(p, punti.map(([x, y], i) => { const [a, b] = punti[Math.max(0, i - 1)], [u, v] = punti[Math.min(punti.length - 1, i + 1)], l = Math.hypot(u - a, v - b) || 1; return [x - ((v - b) / l) * 7 * lato, y + ((u - a) / l) * 7 * lato]; }));
}
function bunker(p, x, y, k, ang) {
  p.ruota(x, y, ang, () => {
    const pt = (f) => [[-18, -8], [-10, -14], [10, -14], [18, -8], [18, 10], [12, 14], [-12, 14], [-18, 10]].map(([a, b]) => [a * k * f, b * k * f]);
    p.forma(pt(1.08), tinta(p.bio.muro[1], -.28), 4.4);
    p.forma(pt(.92), p.bio.muro[1]);
    p.forma(pt(.74).map(([a, b]) => [a - .8, b - 1.2]), p.bio.muro[0], 1.4);
    for (const a of [-9, 0, 9]) { p.linea([[(a - 2.6) * k, 12.4 * k], [(a + 2.6) * k, 12.4 * k]], '#17130d', 2.6 * k, 0, 'butt'); }
    p.cerchio(4 * k, -3 * k, 4 * k, p.bio.muro[1], 2); p.anello(4 * k, -3 * k, 2.6 * k, 'rgba(30,24,16,.6)', .7);
    p.linea([[4 * k, -3 * k], [13 * k, -9 * k]], '#37322a', 1.7, 1.6);
    for (let q = 0; q < 30; q++) p.cerchio(p.tra(-14, 14) * k, p.tra(-11, 10) * k, p.tra(.3, 1), 'rgba(40,32,20,.35)');
    p.linea([[-12 * k, -8 * k], [-6 * k, -2 * k], [-8 * k, 3 * k]], 'rgba(30,24,15,.55)', .7);
  });
}
function bandiera(p, x, y) { p.linea([[x, y + 9], [x, y - 7]], '#4a3a24', 1.2, 2.4); p.forma([[x, y - 7], [x + 9, y - 5], [x + 7, y - 2.4], [x + 9.4, y], [x, y - 1]], '#d8cfb4', 2); }
function bagliore(p, x, y, k, colore) { p.cerchio(x, y, k, p.sfumato(x, y, 0, k, [[0, rgba(colore, .85)], [.5, rgba(colore, .3)], [1, rgba(colore, 0)]])); }

// ---------------------------------------------------------------- the layouts, by Cover
const angoli = [[22, 22], [78, 24], [24, 74], [76, 72]];
const mescolati = (p) => { const a = angoli.map((q) => [q[0] + p.tra(-5, 5), q[1] + p.tra(-5, 5)]); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(p.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const quasiDritto = (p) => p.scegli([0, Math.PI / 2]) + p.tra(-.22, .22);

const STRATI = [
  [ // Cover 0: open ground
    (p) => { const [a, b, d] = mescolati(p); cratere(p, a[0], a[1], p.tra(8, 11)); cratere(p, b[0], b[1], p.tra(5, 7.5)); cratere(p, d[0], d[1], p.tra(3, 4.5)); },
    (p) => { strada(p, tinta(p.bio.terra[1], .18), p.tra(27, 34), quasiDritto(p), true); const [a, b] = mescolati(p); macerie(p, a[0], a[1], 7, 7); macerie(p, b[0], b[1], 4, 6); },
    (p) => { for (const [x, y] of mescolati(p).slice(0, 3)) { p.cerchio(x, y, 13, p.sfumato(x, y, 0, 13, [[0, 'rgba(12,8,3,.55)'], [1, 'rgba(12,8,3,0)']])); macerie(p, x, y, 10, 10); for (let i = 0; i < 3; i++) p.linea([[x + p.tra(-9, 9), y + p.tra(-9, 9)], [x + p.tra(-9, 9), y + p.tra(-9, 9)]], '#54402a', 1.3, .8); } },
    (p) => { for (const [x, y] of mescolati(p).slice(0, 3)) pozza(p, x, y, p.tra(10, 15), p.tra(7, 10), p.bio.liquido); ciuffi(p, 14, p.bio.verde); },
    (p) => { for (let i = 0; i < 4; i++) { const x = p.tra(15, 85), y = p.tra(15, 85); crepa(p, x, y, p.tra(28, 48), p.r() * TAU, p.tra(.9, 1.8)); } const [a] = mescolati(p); macerie(p, a[0], a[1], 8, 8); },
    (p) => { for (const [x, y] of mescolati(p)) { ciuffi(p, 11, [p.bio.verde[0], p.bio.verde[1], tinta(p.bio.verde[0], .3)], [x - 10, y - 9, x + 10, y + 9]); if (p.r() < .6) { p.cerchio(x, y, 2.2, '#4d3b26', 1.6); for (let i = 0; i < 5; i++) { const a = p.r() * TAU; p.linea([[x, y], [x + p.tra(3, 7) * Math.cos(a), y + p.tra(3, 7) * Math.sin(a)]], '#4d3b26', .8, .8); } } } },
  ],
  [ // Cover 1: something to lie behind
    (p) => { const [a, b, d, e] = mescolati(p); sacchi(p, [[a[0] - 14, a[1] + 5], [a[0] - 5, a[1] - 3], [a[0] + 6, a[1] - 4], [a[0] + 14, a[1] + 3]]); sacchi(p, [[b[0] - 12, b[1] - 3], [b[0], b[1] + 2], [b[0] + 12, b[1] - 1]]); cassa(p, d[0] - 3, d[1], 8, p.tra(-.5, .5)); cassa(p, d[0] + 6, d[1] + 3, 7, p.tra(-.5, .5), '#76684a'); cratere(p, e[0], e[1], 4.5); },
    (p) => { const [a, b] = mescolati(p); const g = quasiDritto(p); muro(p, [a[0] - 17 * Math.cos(g), a[1] - 17 * Math.sin(g)], [a[0] + 7 * Math.cos(g), a[1] + 7 * Math.sin(g)], 5, 3); muro(p, [a[0] + 13 * Math.cos(g), a[1] + 13 * Math.sin(g)], [a[0] + 22 * Math.cos(g), a[1] + 22 * Math.sin(g)], 5, 2); muro(p, [b[0] - 13, b[1]], [b[0] + 10, b[1] + p.tra(-4, 4)], 4.6, 2.6); muro(p, [b[0] + 10, b[1]], [b[0] + 10, b[1] + 13], 4.6, 2.6); macerie(p, a[0], a[1] + 7, 16, 11); macerie(p, b[0] - 4, b[1] + 8, 7, 7); },
    (p) => { const [a, b, d] = mescolati(p); veicolo(p, a[0] < 50 ? a[0] + 5 : a[0] - 5, a[1], p.r() * TAU, .92); cratere(p, b[0], b[1], p.tra(4.5, 6.5)); barile(p, d[0], d[1], 3.4, '#6f5a3c'); barile(p, d[0] + 7, d[1] + 2, 3.4, '#7b3f2c'); },
    (p) => { const posti = mescolati(p); for (const [x, y] of posti.slice(0, 3)) for (let n = 0; n < 2; n++) { const u = x + (n ? 9 : -4), v = y + p.tra(-4, 4), g = p.tra(-.4, .4); for (const q of [0, 1.15, 2.2]) { p.linea([[u - 5 * Math.cos(q + g), v - 5 * Math.sin(q + g)], [u + 5 * Math.cos(q + g), v + 5 * Math.sin(q + g)]], '#3f372c', 2.2, 2.2, 'butt'); p.linea([[u - 5 * Math.cos(q + g), v - 5 * Math.sin(q + g) - .6], [u + 5 * Math.cos(q + g), v + 5 * Math.sin(q + g) - .6]], '#8a7c62', .8, 0, 'butt'); } } const [x, y] = posti[3]; filo(p, [x - 13, y - 2], [x + 13, y + 3]); },
    (p) => { const [a, b, d] = mescolati(p); const g = p.tra(-.5, .5); cassa(p, a[0] - 5, a[1] - 3, 9, g); cassa(p, a[0] + 5, a[1] - 1, 8, g + p.tra(-.3, .3)); cassa(p, a[0], a[1] + 7, 8, p.tra(-.6, .6), '#76684a'); cassa(p, a[0] - 3, a[1] - 2, 6, p.tra(-.8, .8), '#a07d50'); for (let i = 0; i < 4; i++) barile(p, b[0] + (i % 2) * 7 - 4, b[1] + Math.floor(i / 2) * 7 - 4, 3.3, p.scegli(['#6f5a3c', '#7b3f2c', '#48604f'])); sacchi(p, [[d[0] - 9, d[1]], [d[0] + 9, d[1] + 2]]); },
    (p) => { const [a, b, d, e] = mescolati(p); albero(p, a[0], a[1], p.tra(10, 13)); albero(p, a[0] + (a[0] < 50 ? 13 : -13), a[1] + 4, p.tra(6, 8)); albero(p, b[0], b[1], p.tra(7, 10)); roccia(p, d[0], d[1], p.tra(5, 7), p.bio.muro[1]); roccia(p, d[0] + 8, d[1] + 3, 3.4, p.bio.muro[1]); ciuffi(p, 22, p.bio.verde, [e[0] - 14, e[1] - 12, e[0] + 14, e[1] + 12]); },
  ],
  [ // Cover 2: ruins and earthworks
    (p) => { const [a, b, d] = mescolati(p); casa(p, a[0] < 50 ? 31 : 69, a[1] < 50 ? 29 : 69, p.tra(38, 44), p.tra(28, 32), p.tra(-.16, .16), p.tra(.45, .75)); casa(p, b[0], b[1], 22, 18, p.tra(-.3, .3), p.tra(0, .4)); macerie(p, d[0], d[1], 16, 12); },
    (p) => { const su = p.r() < .5; const y = su ? 27 : 72; trincea(p, [[-6, y + p.tra(-7, 7)], [24, y - 7], [46, y + 6], [70, y - 6], [106, y + p.tra(-7, 7)]]); filo(p, [6, su ? 74 : 26], [40, su ? 80 : 20]); filo(p, [56, su ? 78 : 23], [94, su ? 72 : 28]); const [a] = mescolati(p); cratere(p, a[0], su ? 66 : 34, 5); },
    (p) => { const [a, b, d] = mescolati(p); const x = a[0] < 50 ? 27 : 73, y = a[1] < 50 ? 27 : 72; tubo(p, [[x, y], [x, y < 50 ? 60 : 40], [x < 50 ? 106 : -6, y < 50 ? 60 : 40]], 4.4); serbatoio(p, x, y, p.tra(15, 18)); serbatoio(p, x < 50 ? 74 : 26, y < 50 ? 22 : 78, p.tra(10, 12)); tubo(p, [[x < 50 ? 74 : 26, y < 50 ? 22 : 78], [x, y]], 3); barile(p, b[0], b[1], 3.4, '#7b3f2c'); barile(p, b[0] + 6, b[1] + 4, 3.4, '#6f5a3c'); macerie(p, d[0], d[1], 8, 8); },
    (p) => { const g = p.scegli([.5, 2.4, -.7, 3.9]); aereo(p, p.tra(42, 58), p.tra(38, 60), g); const [a] = mescolati(p); cratere(p, a[0], a[1], 5); },
    (p) => { const [a] = mescolati(p); const x0 = 9, x1 = 91, y0 = 10, y1 = 82, su = a[1] < 50; muro(p, [x0, y0], [x0 + p.tra(28, 38), y0], 3.6); muro(p, [x1 - p.tra(20, 30), y0], [x1, y0], 3.6); muro(p, [x0, y0], [x0, y0 + p.tra(26, 40)], 3.6); muro(p, [x1, y0], [x1, y0 + p.tra(20, 34)], 3.6); muro(p, [x0, y1], [x0, y1 - p.tra(16, 24)], 3.6); muro(p, [x0, y1], [x0 + p.tra(20, 30), y1], 3.6); muro(p, [x1, y1], [x1 - p.tra(26, 36), y1], 3.6); for (const x of [24, 40, 60, 76]) colonna(p, x, su ? 24 : 68); macerie(p, 30, 62, 10, 9); macerie(p, 70, 30, 10, 9); },
    (p) => { for (const [x, y] of mescolati(p)) { const k = p.tra(12, 18); roccia(p, x, y, k, p.bio.muro[1], 3.6); roccia(p, x - k * .35, y - k * .3, k * .6, tinta(p.bio.muro[1], .1), 2.4); roccia(p, x + k * .8, y + p.tra(-3, 6), k * .45, p.bio.muro[1], 2); macerie(p, x - k, y + k * .5, 5, 6, [p.bio.muro[1], p.bio.terra[2]]); } },
  ],
  [ // Cover 3: fortified or densely built
    (p) => { const su = p.r() < .5; bunker(p, p.tra(33, 40), su ? 33 : 62, 1.35, p.tra(-.16, .16)); bunker(p, p.tra(72, 78), su ? 70 : 28, .8, p.tra(-.5, .5)); sacchi(p, [[10, su ? 62 : 32], [26, su ? 74 : 20], [46, su ? 76 : 18]]); filo(p, [6, su ? 88 : 10], [52, su ? 92 : 7]); macerie(p, 84, 48, 9, 9); },
    (p) => { const { c } = p; const su = p.r() < .5; c.fillStyle = rgba(p.bio.muro[1], .5); c.fillRect(22, 6, 56, 86); for (let y = 10; y < 90; y += 9) for (let x = 26; x < 76; x += 9) { c.fillStyle = rgba((x + y) % 18 < 9 ? p.bio.muro[0] : p.bio.terra[2], .42); c.fillRect(x, y, 8.4, 8.4); }
      muro(p, [22, 6], [22, su ? 72 : 92], 5, 4); muro(p, [78, su ? 26 : 6], [78, 92], 5, 4); muro(p, [22, 6], [40, 6], 5, 4); muro(p, [60, 6], [78, 6], 5, 4);
      for (const y of [20, 38, 56, 74]) { for (const x of [13, 87]) { muro(p, [x, y], [x < 50 ? 22 : 78, y], 3.2, 2.6); colonna(p, x, y, 3.2); } colonna(p, 34, y, 3); if (p.r() < .75) colonna(p, 66, y, 3); }
      casa(p, 50, 12, 22, 12, 0, .8); macerie(p, 50, su ? 66 : 40, 22, 17); p.linea([[40, su ? 52 : 62], [60, su ? 60 : 70]], p.bio.muro[0], 3.4, 1.6); },
    (p) => { casa(p, 27, 27, 38, 34, p.tra(-.06, .06), p.tra(.6, .95)); casa(p, 73, 25, 34, 30, p.tra(-.08, .08), p.tra(.2, .6)); casa(p, 25, 71, 34, 30, p.tra(-.08, .08), p.tra(.3, .7)); casa(p, 71, 69, 38, 34, p.tra(-.06, .06), p.tra(.55, .9)); macerie(p, 50, 48, 18, 10); },
    (p) => { const su = p.r() < .5; const y = su ? 30 : 66, T = p.bio.metallo; casa(p, 37, y, 58, 36, 0, 1, T); for (const x of [16, 30, 44, 58]) { p.forma([[x - 4, y - 12], [x + 4, y - 12], [x + 4, y + 12], [x - 4, y + 12]], 'rgba(180,215,225,.28)', 1); p.linea([[x, y - 12], [x, y + 12]], 'rgba(15,20,25,.5)', .7); }
      for (const [x, v] of [[80, su ? 18 : 80], [88, su ? 40 : 58]]) { p.cerchio(x, v, 7.4, tinta(p.bio.tetto[1], -.2), 4.4); p.cerchio(x - .8, v - 1.2, 5.6, p.bio.tetto[0]); p.cerchio(x - .8, v - 1.2, 3, '#17120c'); }
      tubo(p, [[-6, su ? 66 : 30], [40, su ? 66 : 30], [52, su ? 80 : 16], [106, su ? 80 : 16]], 5); serbatoio(p, 22, su ? 82 : 16, 10); macerie(p, 66, su ? 64 : 34, 12, 11); },
    (p) => { const y0 = 12, y1 = 80; muro(p, [14, y0], [86, y0], 6, 4); muro(p, [14, y0], [14, y1], 6, 4); muro(p, [86, y0], [86, y1], 6, 4); muro(p, [14, y1], [38, y1], 6, 4); muro(p, [62, y1], [86, y1], 6, 4); for (const [x, y] of [[14, y0], [86, y0], [14, y1], [86, y1]]) { p.cerchio(x, y, 10, tinta(p.bio.muro[1], -.2), 4.6); p.cerchio(x - .6, y - .9, 7.8, p.bio.muro[1]); p.cerchio(x - 1, y - 1.5, 5.6, p.bio.muro[0], 1); p.cerchio(x - 1, y - 1.5, 2, '#1d1810'); } sacchi(p, [[34, 90], [50, 93], [66, 90]]); casa(p, 50, 34, 30, 22, p.tra(-.1, .1), p.tra(.5, .9)); macerie(p, 60, 62, 12, 11); },
    (p) => { const su = p.r() < .5; const y = su ? 28 : 68; for (let i = 0; i < 9; i++) roccia(p, 4 + i * 11.5 + p.tra(-3, 3), y + p.tra(-13, 13) + Math.sin(i * .9) * 7, p.tra(10, 17), tinta(p.bio.muro[1], p.tra(-.22, .06)), 4.2); for (let i = 0; i < 4; i++) roccia(p, p.tra(10, 90), su ? p.tra(62, 88) : p.tra(10, 36), p.tra(5, 10), p.bio.muro[1], 3); macerie(p, 50, su ? 55 : 42, 16, 22, [p.bio.muro[1], p.bio.terra[2]]); },
  ],
];

// ---------------------------------------------------------------- hills, what cannot be crossed, the places
function collina(p, disegno, cop) {
  const cime = [
    [[50, 48, 50, 29, -.5]],
    [[48, 46, 43, 39, 0]],
    [[32, 33, 30, 27, .3], [67, 62, 32, 28, -.4]],
  ][disegno % 3];
  const t = p.bio.terra;
  for (const [x, y, rx, ry, g] of cime) {
    // four terraces, each a little higher, lighter and nearer to the light
    [[1.06, tinta(t[2], -.08)], [.82, t[0]], [.58, t[1]], [.33, tinta(t[1], .18)]].forEach(([k, col], i) => {
      const pt = p.blob(x - i * 1.7, y - i * 2.1, rx * k, ry * k, 14, .1, g);
      p.liscia(pt, col, 2.6);
      p.liscia(pt, null, 0, 'rgba(255,245,215,.2)', .8);
    });
    for (let i = 0; i < 46; i++) { const a = p.r() * TAU, d = p.tra(.5, 1.02), u = x + rx * d * Math.cos(a) * Math.cos(g) - ry * d * Math.sin(a) * Math.sin(g), v = y + rx * d * Math.cos(a) * Math.sin(g) + ry * d * Math.sin(a) * Math.cos(g); p.linea([[u, v], [u + 3.4 * Math.cos(a), v + 3.4 * Math.sin(a)]], 'rgba(30,22,10,.42)', .65); }
    for (let i = 0; i < 5; i++) { const a = p.r() * TAU, d = p.tra(.55, .95); roccia(p, x + rx * d * Math.cos(a), y + ry * d * Math.sin(a), p.tra(2.4, 5), p.bio.muro[1], 1.8); }
  }
  const [x, y] = cime[0];
  if (cop >= 3) { casa(p, x - 5, y - 8, 22, 16, p.tra(-.3, .3), .35); sacchi(p, [[x - 20, y + 8], [x - 6, y + 15], [x + 10, y + 12]]); }
  else if (cop === 2) { roccia(p, x - 12, y - 8, 9, p.bio.muro[1], 3); roccia(p, x + 2, y - 12, 7, p.bio.muro[1], 3); sacchi(p, [[x - 14, y + 10], [x, y + 13]]); }
  else if (cop === 1) { roccia(p, x - 8, y - 6, 7, p.bio.muro[1], 2.4); albero(p, x + 12, y - 10, 6); }
  else ciuffi(p, 18, p.bio.verde, [x - 14, y - 14, x + 10, y + 8]);
}
function strisce(p) {
  // warning stripes in the four corners: the same sign on every impassable tile, whatever it looks like
  const { c } = p;
  for (const [x, y, dx, dy] of [[0, 0, 1, 1], [100, 0, -1, 1], [0, 100, 1, -1], [100, 100, -1, -1]]) {
    c.save(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 23 * dx, y); c.lineTo(x, y + 23 * dy); c.closePath(); c.clip();
    c.fillStyle = '#e2b32a'; c.fillRect(0, 0, 100, 100);
    for (let q = -100; q < 200; q += 9) p.linea([[q, -4], [q + (dx * dy > 0 ? -108 : 108), 104]], '#1a1712', 3.4, 0, 'butt');
    c.restore();
    p.linea([[x + 23 * dx, y], [x, y + 23 * dy]], 'rgba(15,12,8,.8)', 1.1);
  }
}
function invalicabile(p, disegno) {
  const liq = p.bio.liquido;
  const d = disegno % 4;
  if (d === 0) {
    // a chasm: ledges going down into the dark
    p.liscia(p.blob(50, 50, 48, 46, 15, .13), tinta(p.bio.muro[1], -.1), 1.6);
    [[42, -.3], [35, -.5], [27, -.68], [19, -.86]].forEach(([k, q], i) => p.liscia(p.blob(50 + i * 1.6, 50 + i * 2, k, k * .93, 13, .16), tinta(p.bio.muro[1], q)));
    p.liscia(p.blob(56, 58, 11, 10, 9, .25), '#050403');
    macerie(p, 14, 52, 6, 7); macerie(p, 84, 46, 6, 7);
  } else if (d === 1) {
    // a canal of something nobody wants to touch
    p.ruota(50, 50, p.scegli([.5, -.5, 2.2]), () => {
      const onda = (o) => { const pt = []; for (let x = -75; x <= 75; x += 12) pt.push([x, o + 4 * Math.sin(x / 17)]); return pt; };
      p.linea(onda(0), tinta(p.bio.muro[1], -.25), 50, 2, 'butt');
      p.linea(onda(0), '#17140e', 40, 0, 'butt');
      p.linea(onda(1.5), liq[0], 35, 0, 'butt');
      for (let i = 0; i < 26; i++) { const x = p.tra(-60, 60), y = p.tra(-14, 14) + 4 * Math.sin(x / 17); p.linea([[x, y], [x + p.tra(3, 11), y + p.tra(-1.5, 1.5)]], rgba(liq[1], p.tra(.25, .75)), p.tra(.7, 2)); }
      for (let i = 0; i < 9; i++) { const x = p.tra(-55, 55); p.cerchio(x, p.tra(-12, 12) + 4 * Math.sin(x / 17), p.tra(.8, 2.4), rgba(liq[1], .55)); }
      for (const o of [-22, 22]) for (let x = -70; x < 70; x += 11) p.forma([[x, o + 4 * Math.sin(x / 17) - 3.4], [x + 10, o + 4 * Math.sin((x + 10) / 17) - 3.4], [x + 10, o + 4 * Math.sin((x + 10) / 17) + 3.4], [x, o + 4 * Math.sin(x / 17) + 3.4]], p.bio.muro[1], 1.6);
    });
  } else if (d === 2) {
    // the deck torn open on what lies below
    const pt = [];
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, k = i % 2 ? p.tra(28, 36) : p.tra(39, 47); pt.push([50 + k * Math.cos(a), 50 + k * Math.sin(a)]); }
    p.forma(pt.map(([x, y]) => [50 + (x - 50) * 1.08, 50 + (y - 50) * 1.08]), tinta(p.bio.metallo[1], -.2), 1.4);
    p.forma(pt, '#06070c');
    p.c.save(); p.c.beginPath(); pt.forEach(([x, y], i) => (i ? p.c.lineTo(x, y) : p.c.moveTo(x, y))); p.c.clip();
    bagliore(p, p.tra(30, 70), p.tra(30, 70), 30, liq[1]);
    for (let i = 0; i < 90; i++) p.cerchio(p.tra(8, 92), p.tra(8, 92), p.tra(.18, .75), rgba('#ffffff', p.tra(.35, 1)));
    p.linea([[10, p.tra(20, 40)], [90, p.tra(55, 80)]], tinta(p.bio.metallo[1], -.35), 5, 3);
    p.c.restore();
    pt.forEach(([x, y], i) => p.linea([[x, y], pt[(i + 1) % pt.length]], i > 8 ? 'rgba(255,250,235,.5)' : 'rgba(0,0,0,.6)', 1.3));
  } else {
    // a wound in the world
    bagliore(p, 50, 50, 52, liq[1]);
    const g = p.scegli([.7, -.7, 1.4]);
    p.ruota(50, 50, g, () => {
      const su = [], giu = [];
      for (let x = -46; x <= 46; x += 7.7) { const w = 15 * Math.cos((x / 48) * (Math.PI / 2)); su.push([x, -w + p.tra(-4, 4)]); giu.push([x, w + p.tra(-4, 4)]); }
      const tutto = [...su, ...giu.reverse()];
      p.forma(tutto, '#0d0616');
      p.linea([...tutto, tutto[0]], liq[1], 3.2);
      p.linea([...tutto, tutto[0]], '#f1e6ff', 1);
      for (let i = 0; i < 40; i++) p.cerchio(p.tra(-38, 38), p.tra(-7, 7), p.tra(.2, .8), rgba('#e8dcff', p.tra(.4, 1)));
      for (let i = 0; i < 7; i++) { let x = p.tra(-36, 36), y = p.scegli([-14, 14]); const lampo = [[x, y]]; for (let q = 0; q < 4; q++) { x += p.tra(-7, 7); y += Math.sign(y) * p.tra(3, 8); lampo.push([x, y]); } p.linea(lampo, rgba(liq[1], .9), 1.6); p.linea(lampo, 'rgba(245,235,255,.85)', .55); }
    });
    for (let i = 0; i < 7; i++) { const a = p.r() * TAU, k = p.tra(28, 44); roccia(p, 50 + k * Math.cos(a), 50 + k * Math.sin(a), p.tra(2, 4.6), p.bio.muro[1], 4); }
  }
  strisce(p);
}

const POSTI = {
  santuario(p) { p.forma([[38, 20], [62, 20], [70, 30], [70, 50], [62, 60], [38, 60], [30, 50], [30, 30]], p.bio.muro[1], 2.6); p.forma([[40, 24], [60, 24], [66, 32], [66, 48], [60, 55], [40, 55], [34, 48], [34, 32]], p.bio.muro[0], 1.4);
    p.liscia([[44, 33], [50, 27], [56, 33], [58, 46], [42, 46]], tinta(p.bio.muro[1], -.2), 3.4); p.cerchio(50, 31, 4, p.bio.muro[0], 2); p.anello(50, 31, 6.2, '#c99b34', 1.3);
    for (const [x, y] of [[36, 27], [64, 27], [36, 52], [64, 52], [43, 57], [57, 57]]) { bagliore(p, x, y, 4, '#ffcc55'); p.cerchio(x, y, 1.1, '#fff1b8'); } },
  antenna(p) { for (const [x, y] of [[28, 66], [74, 64], [50, 12]]) { p.linea([[50, 40], [x, y]], 'rgba(30,28,22,.75)', .8, 1.6); p.cerchio(x, y, 2.2, p.bio.metallo[1], 1.6); }
    p.cerchio(50, 40, 17, p.bio.metallo[1], 4); p.cerchio(49.3, 39, 15.4, p.sfumato(43, 33, 0, 24, [[0, tinta(p.bio.metallo[0], .4)], [1, p.bio.metallo[1]]])); for (const k of [11, 6.5]) p.anello(49.3, 39, k, 'rgba(25,22,16,.4)', .7);
    for (let i = 0; i < 3; i++) { const a = -.6 + i * TAU / 3; p.linea([[49.3 + 14 * Math.cos(a), 39 + 14 * Math.sin(a)], [49.3, 36]], '#2f2b24', 1.1, 1.6); } p.cerchio(49.3, 36, 3, '#2f2b24', 3); bagliore(p, 49.3, 36, 7, '#ff5a3c'); p.cerchio(49.3, 36, 1.3, '#ffd0c0'); },
  vox(p) { p.forma([[36, 28], [56, 26], [58, 46], [38, 48]], p.bio.metallo[1], 3); p.forma([[38, 29], [53, 28], [54, 40], [39, 41]], p.bio.metallo[0], 1); for (let q = 31; q < 40; q += 2.4) p.linea([[41, q], [51, q - .5]], 'rgba(15,14,10,.6)', .9);
    p.linea([[54, 30], [68, 14]], '#2f2b24', 1.4, 3); p.linea([[54, 32], [72, 26]], '#2f2b24', .9, 2); p.cerchio(68, 14, 1.8, '#2f2b24', 2); bagliore(p, 68, 14, 5.5, '#57d07a'); p.linea([[38, 46], [24, 56], [16, 74]], 'rgba(20,18,12,.8)', 1.2, .8); cassa(p, 66, 50, 8, .3); },
  cassa(p) { p.liscia(p.blob(50, 44, 26, 20, 11, .25), 'rgba(20,16,10,.35)'); p.ruota(50, 42, p.tra(-.5, .5), () => { p.forma([[-17, -8], [-13, -11], [13, -11], [17, -8], [17, 8], [13, 11], [-13, 11], [-17, 8]], p.bio.metallo[1], 3.4); p.forma([[-14, -8.4], [14, -8.4], [14, 8.4], [-14, 8.4]], p.bio.metallo[0], 1.2); for (const x of [-8, 8]) p.linea([[x, -11], [x, 11]], '#c99b34', 1.8, 0, 'butt'); bagliore(p, 0, 0, 12, '#49c9ff'); p.linea([[-5, 0], [5, 0]], '#d8f6ff', 2.4); }); macerie(p, 72, 62, 7, 8); },
  serbatoi(p) { tubo(p, [[-4, 62], [28, 62], [36, 44]], 4); tubo(p, [[104, 24], [72, 24], [64, 36]], 4); serbatoio(p, 38, 38, 15); serbatoio(p, 66, 46, 12); p.anello(52, 59, 4.4, '#a8432f', 1.7); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; p.linea([[52 - 4.4 * Math.cos(a), 59 - 4.4 * Math.sin(a)], [52 + 4.4 * Math.cos(a), 59 + 4.4 * Math.sin(a)]], '#a8432f', 1); } p.cerchio(52, 59, 1.3, '#5c2418'); },
  generatore(p) { p.forma([[32, 22], [68, 22], [76, 30], [76, 58], [68, 66], [32, 66], [24, 58], [24, 30]], p.bio.metallo[1], 3); p.cerchio(50, 44, 18, tinta(p.bio.metallo[1], -.3), 2); for (const [k, col] of [[15.5, p.bio.metallo[0]], [11.5, '#b87333'], [7.6, p.bio.metallo[0]]]) { p.anello(50, 44, k, col, 2.8); p.anello(50, 44, k + 1.4, 'rgba(10,8,5,.5)', .6); } bagliore(p, 50, 44, 22, '#52e0ff'); p.cerchio(50, 44, 4, '#e8fdff'); for (const [x, y] of [[29, 27], [71, 27], [29, 61], [71, 61]]) { p.cerchio(x, y, 3, p.bio.metallo[0], 2.4); p.linea([[x, y], [50 + (x - 50) * .5, 44 + (y - 44) * .5]], '#2a2620', 1.4, 1); } },
  portone(p) { muro(p, [-4, 32], [30, 32], 8, 4.4); muro(p, [70, 32], [104, 32], 8, 4.4); for (const x of [30, 70]) { p.forma([[x - 10, 20], [x + 10, 20], [x + 10, 45], [x - 10, 45]], p.bio.muro[1], 5); p.forma([[x - 7, 22], [x + 7, 22], [x + 7, 40], [x - 7, 40]], p.bio.muro[0], 1.6); p.cerchio(x, 31, 3.2, tinta(p.bio.muro[1], -.3)); p.cerchio(x, 31, 1.4, '#c99b34'); }
    p.forma([[40, 27], [60, 27], [60, 37], [40, 37]], '#3a2f22', 2); for (let x = 42; x < 60; x += 3.4) p.linea([[x, 27], [x, 37]], '#8a6a3a', 1.1, 0, 'butt'); p.linea([[40, 32], [60, 32]], '#c99b34', 1); },
  campana(p) { for (const k of [24, 18]) p.anello(50, 42, k, rgba(p.bio.muro[0], .8), 2.4); for (const x of [32, 68]) { p.cerchio(x, 42, 4, p.bio.muro[1], 4); p.cerchio(x - .4, 41.4, 3, p.bio.muro[0]); } p.linea([[32, 42], [68, 42]], '#4a3a26', 3.4, 3.6); p.cerchio(50, 42, 10.5, '#8a6a2a', 4.4); p.cerchio(49, 40.6, 8.6, p.sfumato(45, 36, 0, 14, [[0, '#f3d98a'], [.5, '#c79a3c'], [1, '#7a5a1e']])); p.anello(49, 40.6, 5, 'rgba(60,40,10,.6)', .8); p.cerchio(49, 40.6, 1.8, '#4a3410'); },
  reliquia(p) { p.liscia(p.blob(50, 44, 24, 19, 10, .2), 'rgba(10,8,5,.4)'); cassa(p, 34, 52, 10, -.4, '#5f6a70'); p.forma([[38, 30], [62, 30], [66, 36], [62, 54], [38, 54], [34, 36]], '#5b4a2c', 3.4); p.forma([[40, 32], [60, 32], [63, 37], [60, 50], [40, 50], [37, 37]], '#a8853a', 1.4); p.linea([[50, 32], [50, 50]], '#3f3016', 1.2); p.linea([[38, 41], [62, 41]], '#3f3016', 1.2); bagliore(p, 50, 41, 11, '#ffd86a'); p.cerchio(50, 41, 2.6, '#fff3c4'); cassa(p, 68, 26, 8, .5, '#5f6a70'); },
  osservatorio(p) { sacchi(p, [[34, 28], [50, 22], [66, 28], [70, 44], [62, 56]]); sacchi(p, [[34, 28], [30, 44], [38, 56]]); cassa(p, 49, 40, 14, .08, '#7b6444'); p.forma([[43, 34], [55, 35], [54, 46], [42, 45]], '#d9caa2', 1); p.linea([[44, 38], [48, 41], [53, 38]], '#8c2a24', .8); p.linea([[44, 43], [50, 44]], '#2a6570', .8); bandiera(p, 66, 20); },
  piazzola(p) { p.cerchio(50, 46, 34, tinta(p.bio.terra[2], -.12), 1.2); p.anello(50, 46, 29, '#e2b32a', 3); p.anello(50, 46, 23, 'rgba(240,238,225,.85)', 1.4); for (let i = 0; i < 4; i++) p.ruota(50, 46, i * Math.PI / 2, () => { for (const y of [-17, -10]) p.linea([[-6, y - 3.5], [0, y + 2], [6, y - 3.5]], 'rgba(244,242,230,.95)', 2.6, 0, 'butt'); }); p.cerchio(50, 46, 2.6, '#e2b32a'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = 50 + 33 * Math.cos(a), y = 46 + 33 * Math.sin(a); bagliore(p, x, y, 4.4, '#ff9a3c'); p.cerchio(x, y, 1.3, '#ffe2b0'); } },
  nodo(p) { p.cerchio(50, 44, 27, 'rgba(15,8,24,.45)'); bagliore(p, 50, 44, 30, '#9a74e6'); p.anello(50, 44, 19, '#e9dcff', .9); for (let i = 0; i < 3; i++) p.linea([[50 + 19 * Math.cos(-1.57 + i * 2.094), 44 + 19 * Math.sin(-1.57 + i * 2.094)], [50 + 19 * Math.cos(-1.57 + (i + 1) * 2.094), 44 + 19 * Math.sin(-1.57 + (i + 1) * 2.094)]], 'rgba(233,220,255,.75)', .7); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; roccia(p, 50 + 25 * Math.cos(a), 44 + 25 * Math.sin(a), 4.2, p.bio.muro[1], 4); } p.cerchio(50, 44, 4, '#f4ecff'); },
  avamposto(p) { sacchi(p, [[32, 50], [40, 58], [52, 60], [64, 55], [70, 46]]); cassa(p, 42, 38, 11, -.2); cassa(p, 55, 36, 9, .35, '#76684a'); barile(p, 65, 34, 4, '#6f5a3c'); bandiera(p, 36, 22); },
};

// ---------------------------------------------------------------- one tile
function finitura(p) {
  const { c } = p;
  chiazze(p, 23, ['#000000', '#fff2cf'], .07);
  const v = c.createRadialGradient(46, 44, 30, 50, 50, 78);
  v.addColorStop(0, 'rgba(15,10,4,0)'); v.addColorStop(1, 'rgba(15,10,4,.26)');
  c.fillStyle = v; c.fillRect(0, 0, 100, 100);
  // the thickness of the cardboard: lit on the top and left edges, dark on the other two
  p.linea([[.7, 99], [.7, .7], [99, .7]], 'rgba(255,246,222,.42)', 1.2, 0, 'butt');
  p.linea([[99.3, 1], [99.3, 99.3], [1, 99.3]], 'rgba(10,7,3,.7)', 1.6, 0, 'butt');
}

/** One tile painted on a new canvas. */
export function dipingi({ bioma = 'rovine', cop = 0, collina: alta = false, invalicabile: vuoto = false, disegno = 0, luogo = null, seme = 1, lato = LATO }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = lato;
  const bio = BIOMI[bioma] ?? BIOMI.rovine;
  const p = pennello(canvas, (seme * 2654435761 + 97) >>> 0, bio);
  fondo(p);
  // every piece of cardboard has its own shade, a little lighter or darker than the one beside it
  const tono = (((seme * 2654435761) >>> 7) % 5) - 2;
  if (tono) { p.c.fillStyle = tono > 0 ? `rgba(255,244,216,${tono * .04})` : `rgba(12,9,4,${-tono * .055})`; p.c.fillRect(0, 0, 100, 100); }
  DETTAGLI[bioma]?.(p);
  if (vuoto) invalicabile(p, disegno);
  else if (alta) { collina(p, disegno, cop); if (luogo) POSTI[luogo]?.(p); }
  else {
    // a place stands in the middle: the layout is painted first, then the middle is cleared for it
    STRATI[cop][disegno % 6](p);
    if (luogo) { p.cerchio(50, 44, 36, p.sfumato(50, 44, 18, 36, [[0, rgba(bio.terra[0], .92)], [1, rgba(bio.terra[0], 0)]])); grana(p, 60, '#15100a', .12, .3); POSTI[luogo]?.(p); }
  }
  finitura(p);
  return canvas;
}

const tenute = new Map();
const chiaveDi = (q) => [q.bioma, q.cop, q.collina ? 1 : 0, q.invalicabile ? 1 : 0, q.disegno, q.luogo, q.seme, q.lato ?? LATO].join('|');
/** The same, as a picture address, painted once for each set of values. */
export function pittura(q) {
  const chiave = chiaveDi(q);
  let v = tenute.get(chiave);
  // a tile is a full square: no need for transparency, and this is much quicker to write than WebP
  if (!v) { v = dipingi(q).toDataURL('image/jpeg', .88); tenute.set(chiave, v); }
  return v;
}

// Painting a whole map takes a moment, and a click must be answered at once: a tile not painted yet is written as plain
// ground and gets its picture just after, a few at a time. Meanwhile the page is marked with data-dipinge.
const coda = new Map();     // key -> { q, immagini }
let inCorso = false;
/** What to write for a tile now: its picture if it is ready, else its key and the colour of its ground. */
export function tela(q) {
  const chiave = chiaveDi(q), pronta = tenute.get(chiave);
  if (pronta) return { pronta };
  if (!coda.has(chiave)) coda.set(chiave, { q, immagini: [] });
  return { chiave, fondo: (BIOMI[q.bioma] ?? BIOMI.rovine).terra[0] };
}
/** After the tiles are in the page (or in the drawing that will be): their empty pictures are filled as they are painted. */
export function riempi(radice) {
  for (const im of radice.querySelectorAll('image[data-tela]')) {
    const chiave = im.getAttribute('data-tela');
    if (tenute.has(chiave)) { im.setAttribute('href', tenute.get(chiave)); im.removeAttribute('data-tela'); } else coda.get(chiave)?.immagini.push(im);
  }
  if (!inCorso && coda.size) { inCorso = true; document.documentElement.dataset.dipinge = '1'; prossimo(); }
}
// after the screen has been drawn once
const prossimo = () => requestAnimationFrame(() => setTimeout(dipingiUnPo, 0));
function dipingiUnPo() {
  const inizio = performance.now();
  // the newest first: they are the ones on the screen
  for (const [chiave, { q, immagini }] of [...coda].reverse()) {
    const url = pittura(q);
    coda.delete(chiave);
    for (const im of immagini) { im.setAttribute('href', url); im.removeAttribute('data-tela'); }
    if (performance.now() - inizio > 24) break;
  }
  if (coda.size) prossimo(); else { inCorso = false; delete document.documentElement.dataset.dipinge; }
}
