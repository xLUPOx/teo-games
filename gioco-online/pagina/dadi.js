// Dice drawn as solids: the black ten-sided die (0 counts as 10) and the Fate Die with the three card symbols, two faces
// each. A die lies still until the player clicks it; only then it tumbles and comes to rest on its result.

const TAU = Math.PI * 2;
const somma = (a, b) => a.map((x, i) => x + b[i]);
const meno = (a, b) => a.map((x, i) => x - b[i]);
const per = (a, k) => a.map((x) => x * k);
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vettore = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unita = (a) => per(a, 1 / Math.hypot(...a));

// rotations as quaternions [w, x, y, z]
const asse = (v, ang) => { const s = Math.sin(ang / 2); return [Math.cos(ang / 2), v[0] * s, v[1] * s, v[2] * s]; };
const poi = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const ruota = (q, v) => { const t = per(vettore(q.slice(1), v), 2); return somma(somma(v, per(t, q[0])), vettore(q.slice(1), t)); };
// the rotation that brings three perpendicular directions onto right, up and towards the eye
function verso(r, su, n) {
  const m = [r, su, n], t = m[0][0] + m[1][1] + m[2][2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [s / 4, (m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s]; }
  if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; return [(m[2][1] - m[1][2]) / s, s / 4, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s]; }
  if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; return [(m[0][2] - m[2][0]) / s, (m[0][1] + m[1][0]) / s, s / 4, (m[1][2] + m[2][1]) / s]; }
  const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2;
  return [(m[1][0] - m[0][1]) / s, (m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, s / 4];
}
// resting, a die shows a little of its other faces
const POSATO = poi(asse([1, 0, 0], -.3), asse([0, 1, 0], .24));
const LUCE = unita([-.45, .65, .62]);
const colore = (scuro, chiaro, k) => `rgb(${scuro.map((x, i) => Math.round(x + (chiaro[i] - x) * k)).join(',')})`;
const f = (n) => n.toFixed(2);

// the outline of the projected corners (convex hull)
function contorno(pt) {
  const p = [...pt].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const giro = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const meta = (lista) => { const h = []; for (const q of lista) { while (h.length > 1 && giro(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...meta(p), ...meta([...p].reverse())];
}
// a face with its corners rounded
const smussato = (pt, k) => pt.map((p, i) => {
  const a = somma(p, per(meno(pt.at(i - 1), p), k)), b = somma(p, per(meno(pt[(i + 1) % pt.length], p), k));
  return `${i ? 'L' : 'M'}${f(a[0])} ${f(a[1])}Q${f(p[0])} ${f(p[1])} ${f(b[0])} ${f(b[1])}`;
}).join('') + 'Z';
// something flat drawn on a face, in its own units (50 = 1): x runs along `r`, y downwards, against `su`
const suFaccia = (q, S, c, r, su, dentro) => {
  const o = ruota(q, c), a = ruota(q, r), b = ruota(q, su);
  return `<g transform="matrix(${f(a[0] * S / 50)} ${f(-a[1] * S / 50)} ${f(-b[0] * S / 50)} ${f(b[1] * S / 50)} ${f(o[0] * S)} ${f(-o[1] * S)})">${dentro}</g>`;
};

// ---------------------------------------------------------------- the ten-sided die: a pentagonal trapezohedron
const Q = .105, C36 = Math.cos(Math.PI / 5), ALTO = Q * (1 + C36) / (1 - C36);
const V10 = [...Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? -Q : Q]), [0, 0, ALTO], [0, 0, -ALTO]];
// face k is centred on corner k of the ring; opposite faces add up to 9, as on a real die
const NUMERI = { 1: 1, 3: 7, 5: 5, 7: 3, 9: 9, 6: 8, 8: 2, 0: 4, 2: 6, 4: 0 };
const F10 = Array.from({ length: 10 }, (_, k) => {
  const punta = k % 2 ? 10 : 11, giro = [punta, (k + 9) % 10, k, (k + 1) % 10];
  const v = giro.map((i) => V10[i]);
  let n = unita(vettore(meno(v[1], v[0]), meno(v[2], v[0])));
  if (punto(n, v[2]) < 0) n = per(n, -1);
  const lungo = meno(v[0], v[2]), su = unita(meno(lungo, per(n, punto(lungo, n))));
  return { giro, n, su, r: vettore(su, n), centro: somma(v[0], per(meno(v[2], v[0]), .64)), numero: NUMERI[k] };
});
const D10 = {
  posa(valore) { const x = F10.find((g) => g.numero === valore % 10); return poi(POSATO, verso(x.r, x.su, x.n)); },
  disegna(q, { valore, esito = '', salto = 0, etichetta = null }) {
    const S = 43, pt = V10.map((v) => { const [x, y] = ruota(q, v); return [x * S, -y * S]; });
    let facce = '', numeri = '';
    for (const g of F10) {
      const n = ruota(q, g.n);
      if (n[2] <= .02) continue;
      const k = Math.max(0, punto(n, LUCE));
      facce += `<polygon points="${g.giro.map((i) => `${f(pt[i][0])},${f(pt[i][1])}`).join(' ')}" fill="${colore([14, 15, 19], [88, 92, 104], k ** 1.4)}" stroke="#fff" stroke-opacity="${f(.08 + .22 * k)}" stroke-width=".9" stroke-linejoin="round"/>`;
      if (n[2] > .34) numeri += suFaccia(q, S, g.centro, g.r, g.su, `<text class="g-stencil" y="${etichetta ? 10 : 9}" font-size="${etichetta ? 30 : 26}" text-anchor="middle" fill="#fff">${etichetta ?? (g.numero === 6 || g.numero === 9 ? g.numero + '.' : g.numero)}</text>`);
    }
    const orlo = contorno(pt).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
    return `<svg class="g-d10 ${esito}" viewBox="-50 -52 100 104" role="img" aria-label="${valore == null ? 'dado da tirare' : 'dado: ' + valore}"><ellipse cx="4" cy="40" rx="36" ry="10" fill="#140f08" opacity=".3"/><g transform="translate(0 ${f(-salto)})"><polygon class="g-d10-corpo" points="${orlo}" fill="#101115" stroke-linejoin="round"/>${facce}${numeri}</g></svg>`;
  },
};

// ---------------------------------------------------------------- the Fate Die: a cube, each symbol on two opposite faces
const L = .74;
const F6 = [[[0, 0, 1], [1, 0, 0], [0, 1, 0], 0], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], 0], [[1, 0, 0], [0, 0, -1], [0, 1, 0], 1], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], 1], [[0, 1, 0], [1, 0, 0], [0, 0, -1], 2], [[0, -1, 0], [1, 0, 0], [0, 0, 1], 2]]
  .map(([n, r, su, simbolo]) => ({ n, r, su, simbolo, angoli: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => per(somma(somma(n, per(r, a)), per(su, b)), L)) }));
const SIMBOLI = ['wrath', 'strat', 'warp'], NOMI = ['Wrath', 'Stratagem', 'Warp'];
const FATO = {
  posa(simbolo) { const x = F6.find((g) => g.simbolo === (simbolo ?? 0)); return poi(POSATO, verso(x.r, x.su, x.n)); },
  disegna(q, { valore, salto = 0, etichetta = null }) {
    const S = 38, pt = (v) => { const [x, y] = ruota(q, v); return [x * S, -y * S]; };
    let facce = '';
    for (const g of F6) {
      const n = ruota(q, g.n);
      if (n[2] <= .02) continue;
      const k = Math.max(0, punto(n, LUCE));
      facce += `<path class="g-fato-faccia" d="${smussato(g.angoli.map(pt), .17)}" style="fill:${colore([150, 138, 112], [250, 245, 230], .25 + .75 * k)}"/>`;
      if (n[2] > (etichetta ? .6 : .3)) facce += `<g class="g-fato-${SIMBOLI[g.simbolo]}">${suFaccia(q, S, per(g.n, L), g.r, g.su, etichetta ? '<text class="g-stencil" y="16" font-size="46" text-anchor="middle" fill="#1b1d22">?</text>' : `<use href="#${SIMBOLI[g.simbolo]}" x="-24" y="-24" width="48" height="48"/>`)}</g>`;
    }
    const nome = valore == null ? 'Fate Die da tirare' : 'Fate Die: ' + NOMI[valore];
    return `<svg class="g-fato${valore == null ? '' : ' g-fato-' + SIMBOLI[valore]}" viewBox="-50 -52 100 104" role="img" aria-label="${nome}"><ellipse cx="4" cy="39" rx="34" ry="10" fill="#140f08" opacity=".28"/><g transform="translate(0 ${f(-salto)})"><path d="${smussato(contorno(F6.flatMap((g) => g.angoli).map(pt)), .12)}" fill="#a99c7c"/>${facce}</g></svg>`;
  },
};

/** A ten-sided die showing a face (1..10, 10 written as 0), or "?" before the roll. */
export function d10(valore = null, { esito = '' } = {}) {
  return D10.disegna(D10.posa(valore ?? 1), { valore, esito, etichetta: valore === null ? '?' : null });
}
d10.solido = D10;

/** The Fate Die: 0 Wrath, 1 Stratagem, 2 Warp, or "?" before the roll. */
export function fato(simbolo = null) {
  return FATO.disegna(FATO.posa(simbolo), { valore: simbolo, etichetta: simbolo === null ? '?' : null });
}
fato.solido = FATO;

/**
 * The roll: the die tumbles, bounces and comes to rest on the result. A click on it stops it at once.
 * `disegna` is d10 or fato. Returns a promise.
 */
export function tira(elemento, disegna, risultato, durata = 700) {
  const solido = disegna.solido, fine = solido.posa(risultato);
  const ferma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const caso = () => unita([Math.random() - .5, Math.random() - .5, Math.random() - .5]);
  const a = caso(), b = caso(), giri = TAU * (1.6 + Math.random()), altri = TAU * (.6 + Math.random() * .6);
  return new Promise((pronto) => {
    let fotogramma = 0, guardia = 0, finito = false;
    const chiudi = () => {
      if (finito) return;
      finito = true;
      cancelAnimationFrame(fotogramma); clearTimeout(guardia);
      elemento.removeEventListener('click', chiudi);
      elemento.innerHTML = disegna(risultato); elemento.classList.remove('g-gira');
      pronto();
    };
    if (ferma || !durata) return chiudi();
    elemento.classList.add('g-gira');
    elemento.addEventListener('click', chiudi, { once: true });
    const inizio = performance.now();
    const passo = (ora) => {
      const t = Math.min(1, Math.max(0, ora - inizio) / durata), resta = (1 - t) ** 2.4;
      if (t >= 1) return chiudi();
      const q = poi(asse(a, resta * giri), poi(asse(b, resta * resta * altri), fine));
      elemento.innerHTML = solido.disegna(q, { valore: risultato, salto: Math.abs(Math.sin(Math.PI * 3 * t)) * (1 - t) * 16 });
      fotogramma = requestAnimationFrame(passo);
    };
    passo(inizio);
    // a window in the background gets no frames: the result must still arrive
    guardia = setTimeout(chiudi, durata + 400);
  });
}
