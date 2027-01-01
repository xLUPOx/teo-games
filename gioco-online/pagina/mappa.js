// The board as one SVG: painted tiles, pieces that slide, tokens, and on top only the highlights of what can be clicked.
import { tessera } from './tessere.js';
import * as S from './segnalini.js';

const L = 100;
const NS = 'http://www.w3.org/2000/svg';
const el = (nome, attr = {}, figli = '') => {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (figli) e.innerHTML = figli;
  return e;
};
// a drawn token placed in the board: centre x, y and width w (the viewBox keeps the shape)
function incolla(svg, x, y, w, h = w) {
  return svg.replace(/^<svg class="([^"]*)"/, (_, c) => `<svg x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w}" height="${h}" class="g-in ${c.replace(/g-(pedina|segnalino|obiettivo)\b/g, 'g-in-$1')}"`);
}
// where n pieces go inside a tile: centres and width
function posti(n) {
  if (n <= 1) return { w: 40, p: [[50, 49]] };
  if (n === 2) return { w: 38, p: [[29, 49], [71, 49]] };
  if (n === 3) return { w: 31, p: [[18.5, 49], [50, 49], [81.5, 49]] };
  if (n === 4) return { w: 31, p: [[32, 35], [68, 35], [32, 66], [68, 66]] };
  if (n <= 6) return { w: 29, p: [[19, 35], [50, 35], [81, 35], [19, 65], [50, 65], [81, 65]] };
  if (n <= 8) return { w: 24, p: [[14, 36], [38, 36], [62, 36], [86, 36], [14, 64], [38, 64], [62, 64], [86, 64]] };
  return { w: 20, p: [[11, 37], [30.5, 37], [50, 37], [69.5, 37], [89, 37], [11, 63], [30.5, 63], [50, 63], [69.5, 63], [89, 63]] };
}

// `gira`: null keeps the board as in the book; 0 or 1 lets it turn a quarter on a tall screen, that player's side at the bottom.
// the effects that have no token of their own: a shape and a mark each, never colour alone
function distintivo(x, y, r, forma, segno) {
  const d = forma === 'scudo' ? `M${-r} ${-r}H${r}V${r * 0.2}Q${r * 0.8} ${r * 1.05} 0 ${r * 1.35}Q${-r * 0.8} ${r * 1.05} ${-r} ${r * 0.2}Z`
    : forma === 'goccia' ? `M0 ${-r * 1.4}C${r * 0.5} ${-r * 0.7} ${r} ${-r * 0.2} ${r} ${r * 0.3}A${r} ${r} 0 0 1 ${-r} ${r * 0.3}C${-r} ${-r * 0.2} ${-r * 0.5} ${-r * 0.7} 0 ${-r * 1.4}Z`
      : `M${-r * 0.45} ${-r * 1.2}H${r * 0.45}V${-r * 0.5}L${r} ${r * 0.8}Q${r} ${r * 1.2} ${r * 0.6} ${r * 1.2}H${-r * 0.6}Q${-r} ${r * 1.2} ${-r} ${r * 0.8}L${-r * 0.45} ${-r * 0.5}Z`;
  return `<g class="g-distintivo" transform="translate(${x} ${y})"><path d="${d}"/><text class="g-stencil" y="${r * 0.5}" font-size="${r * 1.3}" text-anchor="middle">${segno}</text></g>`;
}

export function creaMappa(contenitore, mappa, { carte, sigle, seme = 1, anteprima = false, gira = null }) {
  let girata = false, ultimoStato = null, ultimaEvidenza = null;
  const maxCol = Math.max(...mappa.caselle.map((c) => c.col)), maxY = Math.max(...mappa.caselle.map((c) => c.y));
  const X = (c) => (!girata ? c.col * L : ((gira === 1 ? maxY - c.y : c.y) * L) / 2);
  const Y = (c) => (!girata ? (c.y * L) / 2 : (gira === 1 ? c.col : maxCol - c.col) * L);
  const misure = () => { const xs = mappa.caselle.map(X), ys = mappa.caselle.map(Y); const x0 = Math.min(...xs), y0 = Math.min(...ys); return { x0, y0, w: Math.max(...xs) - x0 + L, h: Math.max(...ys) - y0 + L }; };
  const riquadra = () => { const { x0, y0, w, h } = misure(); svg.setAttribute('viewBox', `${x0 - 7} ${y0 - 7} ${w + 14} ${h + 16}`); };
  const svg = el('svg', { class: 'g-mappa', preserveAspectRatio: 'xMidYMid meet' });
  riquadra();
  const strati = {};
  for (const n of ['tessere', 'sotto', 'evidenza', 'segni', 'pezzi', 'sopra']) { strati[n] = el('g', { class: 'g-strato-' + n }); svg.append(strati[n]); }
  const centro = (t) => { const c = mappa.caselle[t]; return [X(c) + L / 2, Y(c) + L / 2]; };

  const tasselli = [];
  for (const c of mappa.caselle) {
    const g = el('g', { class: 'g-casella', 'data-t': c.t, transform: `translate(${X(c)} ${Y(c)})` });
    g.innerHTML = `<rect x="2" y="4" width="${L}" height="${L}" class="g-casella-ombra"/>` +
      tessera({ cop: c.cop, collina: c.collina, invalicabile: c.invalicabile, nome: c.nome, seme: seme * 100 + c.t }).replace('<svg class="g-tessera"', `<svg x="0" y="0" width="${L}" height="${L}" class="g-in-tessera"`) +
      `<rect class="g-casella-alone" width="${L}" height="${L}"/>`;
    strati.tessere.append(g);
    tasselli[c.t] = g;
  }
  contenitore.append(svg);

  function orienta(nuova) {
    if (nuova === girata) return;
    girata = nuova;
    for (const c of mappa.caselle) tasselli[c.t].setAttribute('transform', `translate(${X(c)} ${Y(c)})`);
    riquadra();
    if (ultimoStato) aggiorna(ultimoStato);
    if (ultimaEvidenza) segnala(ultimaEvidenza);
  }
  if (gira !== null) new ResizeObserver(([r]) => {
    const { width: cw, height: ch } = r.contentRect;
    if (!cw || !ch) return;
    const prima = girata;
    girata = false; const dritta = misure(); girata = prima;
    orienta(Math.min(cw / dritta.h, ch / dritta.w) > 1.1 * Math.min(cw / dritta.w, ch / dritta.h));
  }).observe(contenitore);

  let suClick = () => {}, suPassa = () => {};
  svg.addEventListener('click', (e) => {
    const p = e.target.closest('[data-pezzo]');
    if (p) { const [lato, u] = p.dataset.pezzo.split(':').map(Number); return suClick({ tipo: 'pezzo', lato, u, t: Number(p.dataset.t) }); }
    const c = e.target.closest('[data-t]');
    if (c) return suClick({ tipo: 'casella', t: Number(c.dataset.t) });
    suClick({ tipo: 'fuori' });
  });
  svg.addEventListener('pointerover', (e) => {
    const p = e.target.closest('[data-pezzo]'), c = e.target.closest('[data-t]');
    if (p) { const [lato, u] = p.dataset.pezzo.split(':').map(Number); suPassa({ tipo: 'pezzo', lato, u, t: Number(p.dataset.t) }); }
    else suPassa(c ? { tipo: 'casella', t: Number(c.dataset.t) } : null);
  });

  const pezzi = new Map();     // "lato:u" -> { g, firma, x, y }

  function disegnaPezzo(lato, p, info) {
    const sigla = sigle[lato];
    const unita = carte.fazioni[lato][p.ascesa && carte.fazioni[lato].unitaNere ? 'unitaNere' : 'unita'][p.u];
    const carta = S.cartaDellUnita(sigla, p.ascesa ? carte.fazioni[lato].nere : carte.fazioni[lato].carte, p.u, p.ascesa);
    return S.pedina({ sigla, nome: p.nome, sq: unita.sq, df: unita.df, carta, lato, soppressa: p.soppressa, rotta: p.rotta, ascesa: p.ascesa });
  }

  /** Brings the board to a picture of the game (the engine's stato). */
  function aggiorna(stato) {
    ultimoStato = stato;
    // pieces: by tile, side 0 first
    const inCasella = new Map();
    for (const lato of [0, 1]) for (const p of stato.lati[lato].pedine) {
      if (!inCasella.has(p.t)) inCasella.set(p.t, []);
      inCasella.get(p.t).push({ lato, p });
    }
    const vivi = new Set();
    for (const [t, lista] of inCasella) {
      const { w: larg, p: dove } = posti(lista.length);
      const c = mappa.caselle[t];
      lista.forEach(({ lato, p }, i) => {
        const chiave = `${lato}:${p.u}`;
        vivi.add(chiave);
        const [dx, dy] = dove[Math.min(i, dove.length - 1)];
        const x = X(c) + dx, y = Y(c) + dy;
        let z = pezzi.get(chiave);
        const oath = stato.lati[1 - lato].oath === p.u;
        const firma = [p.nome, p.soppressa, p.rotta, p.ascesa, p.marcata, oath, p.armatura, p.trincea, p.veleno, p.intruglio, p.marchi, p.portale, larg].join('|');
        if (!z) {
          z = { g: el('g', { class: 'g-pezzo g-nuovo' }), firma: '' };
          pezzi.set(chiave, z);
          strati.pezzi.append(z.g);
        }
        if (z.firma !== firma) {
          z.firma = firma;
          const h = larg * 1.03;
          let dentro = incolla(disegnaPezzo(lato, p), 0, 0, larg, h);
          if (oath) dentro += incolla(S.tokenOath(), larg * 0.38, -larg * 0.4, larg * 0.42);
          if (p.marcata) dentro += incolla(S.markerlight(1 - lato, sigle[1 - lato]), -larg * 0.38, -larg * 0.4, larg * 0.4);
          if (p.trincea) dentro += incolla(S.tokenTrench(), -larg * 0.4, larg * 0.36, larg * 0.4);
          if (p.marchi) dentro += `<g transform="translate(${-larg * 0.4} ${-larg * 0.42})"><circle r="${larg * 0.16}" fill="#1b1d22"/><text class="g-stencil" y="${larg * 0.07}" font-size="${larg * 0.2}" text-anchor="middle" fill="#fff">${p.marchi}</text></g>`;
          if (p.armatura) dentro += distintivo(larg * 0.4, larg * 0.36, larg * 0.19, 'scudo', p.armatura === 2 ? '6' : '7');
          if (p.veleno) dentro += distintivo(-larg * 0.46, 0, larg * 0.17, 'goccia', '−' + p.veleno);
          if (p.intruglio) dentro += distintivo(larg * 0.46, 0, larg * 0.17, 'fiala', p.intruglio === 2 ? '✓' : 'J');
          if (p.portale) dentro += incolla(S.tokenPortaleAssalto(), 0, larg * 0.48, larg * 0.4);
          z.g.innerHTML = `<g class="g-pezzo-corpo"><circle class="g-anello" r="${larg * 0.55}"/>${dentro}<title></title></g>`;
        }
        z.g.dataset.pezzo = chiave;
        z.g.dataset.t = t;
        z.g.querySelector('title').textContent = [p.nome, p.soppressa && 'soppressa', p.rotta && 'in rotta', p.ascesa && 'ascesa', oath && 'Oath of Moment', p.marcata && 'Markerlight', p.trincea && 'in trincea: Difesa +1', p.marchi && `Mark: ${p.marchi}`,
          p.armatura && `Difesa almeno ${p.armatura === 2 ? 6 : 7}`, p.veleno && `avvelenata: Difesa −${p.veleno}`, p.intruglio && (p.intruglio === 2 ? 'Fighting Juice: ha già fermato un colpo' : 'Fighting Juice'), p.portale && 'entrata da un Portal: +1 all’attacco'].filter(Boolean).join(' — ');
        z.g.style.transform = `translate(${x}px, ${y}px)`;
        z.x = x; z.y = y; z.larg = larg;
      });
    }
    // a piece that leaves fades away, and is no longer a piece that can be tapped or lit
    for (const [chiave, z] of pezzi) if (!vivi.has(chiave)) { pezzi.delete(chiave); z.g.removeAttribute('data-pezzo'); z.g.setAttribute('class', 'g-pezzo g-via'); setTimeout(() => z.g.remove(), 450); }

    // tokens of the tiles
    let segni = '', sotto = '';
    for (const c of mappa.caselle) {
      const x = X(c), y = Y(c);
      if (c.punti) segni += incolla(S.obiettivo(c.punti), x + 50, y + 13, 25, 20);
      for (const lato of [0, 1]) {
        const s = stato.lati[lato].segni[c.t];
        if (s) segni += incolla(S.controllo(sigle[lato], lato, s === 2), x + (lato ? 87 : 13), y + 13, 21, 21.6);
        if (stato.lati[lato].portali.includes(c.t)) segni += incolla(S.tokenPortale(), x + (lato ? 80 : 20), y + 76, 20);
        if (stato.lati[lato].fumo.includes(c.t)) sotto += incolla(S.fumo(), x + 50, y + 50, 86);
      }
      if (mappa.faro === c.t || mappa.pad === c.t) segni += incolla(S.faro(mappa.faro === c.t ? stato.faroStelle : 0), x + 88, y + 74, 21);
    }
    // where the recruits of each side enter
    for (const lato of [0, 1]) {
      const [a, b] = mappa.entrate[lato];
      for (const [t, sq] of a === b ? [[a, 0]] : [[a, 1], [b, 2]]) if (t >= 0) { const c = mappa.caselle[t]; segni += incolla(S.entrata(sigle[lato], lato, sq), X(c) + (lato ? 90 : 10), Y(c) + 87, 15); }
    }
    for (const lato of [0, 1]) {
      let n = 0;
      for (const p of stato.lati[lato].pedine) if (p.overwatch >= 0) { const c = mappa.caselle[p.overwatch]; segni += incolla(S.overwatch(sigle[lato], lato, carte.fazioni[lato].unita[p.u].sq), X(c) + 14 + (n % 3) * 22 + lato * 30, Y(c) + 76, 21); n++; }
      for (const [a, b] of stato.lati[lato].mine) { const [ax, ay] = centro(a), [bx, by] = centro(b); segni += incolla(S.mina(sigle[lato], lato), (ax + bx) / 2, (ay + by) / 2, 20); }
    }
    strati.segni.innerHTML = segni;
    strati.sotto.innerHTML = sotto;
  }

  /**
   * Only highlights: { caselle: Map(t -> 'valida'|'scelta'|'origine'|'poi'), pezzi: Map('l:u' -> 'attore'|'bersaglio'|'scelto'|'spento'),
   * etichette: [{chiave | t, testo, sotto}], fantasmi: [{t, lato, u}] }
   */
  function segnala(evidenza = {}) {
    const { caselle = new Map(), pezzi: evid = new Map(), etichette = [], cammino = [], attiva = false } = evidenza;
    ultimaEvidenza = evidenza;
    for (const g of tasselli) { if (!g) continue; const s = caselle.get(Number(g.dataset.t)); g.classList.remove('g-valida', 'g-scelta', 'g-origine', 'g-spenta', 'g-poi'); if (s) g.classList.add('g-' + s); else if (attiva && caselle.size) g.classList.add('g-spenta'); }
    for (const [chiave, z] of pezzi) { const s = evid.get(chiave); z.g.classList.remove('g-attore', 'g-bersaglio', 'g-scelto', 'g-spento', 'g-nuovo'); if (s) z.g.classList.add('g-' + s); }
    let sopra = '';
    if (cammino.length > 1) sopra += `<polyline class="g-cammino" points="${cammino.map((t) => centro(t).join(',')).join(' ')}"/>`;
    for (const e of etichette) {
      let x, y;
      if (e.chiave) { const z = pezzi.get(e.chiave); if (!z) continue; x = z.x; y = z.y - z.larg * 0.72; } else { [x, y] = centro(e.t); y -= 22; }
      const largo = Math.max(30, e.testo.length * 7.4 + 10);
      sopra += `<g class="g-etichetta-mappa" transform="translate(${x} ${y})"><rect x="${-largo / 2}" y="-10" width="${largo}" height="19" rx="9"/><text class="g-stencil" y="4.500" text-anchor="middle">${e.testo}</text></g>`;
    }
    strati.sopra.innerHTML = sopra;
  }

  return {
    elemento: svg,
    aggiorna,
    segnala,
    centro,
    pezzo: (lato, u) => pezzi.get(`${lato}:${u}`),
    suClick: (f) => { suClick = f; },
    suPassa: (f) => { suPassa = f; },
    anteprima,
  };
}
