// The /stile page: every token, a card, the tiles, the dice, buttons and windows, in the three modes.
import { caricaMotore, FAZIONI } from '/motore/motore.mjs';
import { applicaModi, interruttori } from './modi.js';
import { preparaCarte, carta, scheda, nomeFazione } from './carte.js';
import * as S from './segnalini.js';
import { tessera } from './tessere.js';
import { d10, fato } from './dadi.js';

applicaModi();
document.getElementById('interruttori').append(interruttori());
await preparaCarte();
await S.preparaSegnalini();

const motore = await caricaMotore(await (await fetch('/motore/motore.wasm')).arrayBuffer());
const mazzi = (await Promise.all(['/motore/mazzi_approvati.txt', '/motore/correzioni_dalle_carte.txt'].map(async (p) => (await fetch(p)).text()))).join('\n');
const { fazioni } = motore.catalogo(mazzi);
const dove = document.getElementById('contenuto');

function sezione(titolo, banda = '') {
  const s = document.createElement('section');
  s.innerHTML = `<h2 class="g-banda ${banda}">${titolo}</h2><div class="g-griglia"></div>`;
  dove.append(s);
  return s.lastElementChild;
}
function pezzo(griglia, html, nome, classe = '') {
  const d = document.createElement('div');
  d.className = 'g-prova ' + classe;
  d.innerHTML = `<div>${html}</div><div>${nome}</div>`;
  griglia.append(d);
  return d;
}

// ---- units: Player 1 face, Player 2 face, suppressed
let pedine = 0;
for (let f = 0; f < 9; f++) {
  const sigla = FAZIONI[f], fz = fazioni[f];
  const g = sezione(`${nomeFazione(sigla)} · pedine`, ['', 'g-banda-2', 'g-banda-3', 'g-banda-4'][f % 4]);
  const visti = new Set();
  const disegna = (unita, ascesa) => {
    for (const u of unita) {
      const c = S.cartaDellUnita(sigla, fz.carte, u.grp, ascesa);
      if (u.u !== u.grp || !c || !c.d) continue;
      const nome = ascesa ? c.t + (u.sq === 1 ? ' A' : u.sq === 2 ? ' B' : '') : u.nome;
      const k = nome + '|' + u.sq;
      if (visti.has(k)) continue;
      visti.add(k);
      pedine++;
      const dati = { sigla, nome: ascesa ? c.t : u.nome, sq: u.sq, df: c.d, carta: c, ascesa };
      pezzo(g, S.pedina({ ...dati, lato: 0 }), nome);
      pezzo(g, S.pedina({ ...dati, lato: 1 }), 'Player 2');
      if (!u.maiSoppressa) pezzo(g, S.pedina({ ...dati, lato: pedine % 2, soppressa: true }), 'soppressa');
      else pezzo(g, S.pedina({ ...dati, lato: pedine % 2, rotta: true }), 'in rotta');
    }
  };
  disegna(fz.unita, false);
  if (fz.unitaNere) disegna(fz.unitaNere.filter((u, i) => u.nome !== fz.unita[i].nome), true);
}
document.body.dataset.pedine = String(pedine);

// ---- markers
let g = sezione('Segnalini');
for (const sigla of ['SM', 'NEC']) {
  const lato = sigla === 'SM' ? 0 : 1;
  pezzo(g, S.controllo(sigla, lato, false), 'scoperta');
  pezzo(g, S.controllo(sigla, lato, true), 'controllata');
  pezzo(g, S.entrata(sigla, lato, 3), 'entrata');
  pezzo(g, S.entrata(sigla, lato, lato + 1), 'entrata di squadra');
  pezzo(g, S.iniziativa(sigla, lato), 'iniziativa');
  pezzo(g, S.overwatch(sigla, lato, lato + 1), 'overwatch');
  pezzo(g, S.mina(sigla, lato, lato + 1), 'mina');
}
for (const n of [1, 2, 3]) pezzo(g, S.obiettivo(n), `obiettivo ${n}`);
pezzo(g, S.rotta(), 'rotta / Fallen');
pezzo(g, S.fumo(), 'fumo');
pezzo(g, S.faro(), 'faro / generatore');
pezzo(g, S.faro(3), 'faro con 3 stelle');
pezzo(g, S.reliquia(), 'reliquia');
pezzo(g, S.stella(1), '1 punto');
pezzo(g, S.stella(6), '6 punti');
pezzo(g, S.markerlight(0), 'Markerlight');
pezzo(g, S.tokenOath(), 'Oath of Moment');
pezzo(g, S.tokenWaaagh(), 'WAAAGH!');
pezzo(g, S.tokenPain(), 'Pain');
pezzo(g, S.tokenFavor(), 'Favor');
pezzo(g, S.tokenMarchio(), 'Mark');
pezzo(g, S.tokenPortaleAssalto(), 'Assault Portal');
pezzo(g, S.tokenPortale(), 'Portal');
pezzo(g, S.tokenTrench(), 'Trench');

g = sezione('Dorsi delle carte', 'g-banda-3');
for (const sigla of FAZIONI) pezzo(g, S.dorso(sigla), nomeFazione(sigla));

g = sezione('Carte e schede', 'g-banda-2');
for (const el of [carta('SM', 0), carta('CHA', 0, { nera: true }), scheda('ORK')]) { const d = document.createElement('div'); d.className = 'g-prova-carta'; d.append(el); g.append(d); }

g = sezione('Tessere', 'g-banda-4');
const tessere = [...[0, 1, 2, 3].flatMap((cop) => [1, 2, 3].map((s) => ({ cop, seme: cop * 10 + s, nome: 'ABC'[s - 1] + (cop + 1) }))), { cop: 3, collina: true, seme: 51, nome: 'C3' }, { cop: 1, collina: true, seme: 52, nome: 'D2' }, { invalicabile: true, seme: 61, nome: 'C4' }, { invalicabile: true, seme: 62, nome: 'D1' }];
for (const t of tessere) pezzo(g, `<div style="aspect-ratio:1">${tessera(t)}</div>`, t.invalicabile ? 'invalicabile' : t.collina ? 'collina' : `copertura ${t.cop}`, 'g-prova-grande');

g = sezione('Dadi');
for (const v of [null, 1, 6, 10]) pezzo(g, d10(v), v === null ? 'da tirare' : `${v}`);
for (const v of [null, 0, 1, 2]) pezzo(g, fato(v), v === null ? 'da tirare' : ['Wrath', 'Stratagem', 'Warp'][v]);

g = sezione('Pulsanti, riquadri, finestre', 'g-banda-3');
g.insertAdjacentHTML('beforeend', `
  <div style="display:flex;gap:.6rem;flex-wrap:wrap;width:100%">
    <button class="g-bottone">Tira i dadi</button><button class="g-bottone g-bottone-2">Annulla</button><button class="g-bottone g-bottone-3 g-acceso">Fine turno</button><button class="g-bottone g-bottone-4">Esci</button><button class="g-bottone" disabled>Non ora</button>
  </div>
  <div class="g-riquadro" style="max-width:24rem">Per colpire serve <span class="g-numero">6</span>, due dadi, 75%. <span class="g-tenue">Copertura 2, Distanza 1.</span></div>
  <div class="g-riquadro g-riquadro-verde" style="max-width:24rem">Tocca a te: scegli un’azione su una carta.</div>
  <input class="g-campo" style="max-width:16rem" placeholder="Il tuo nome">
  <div class="g-finestra" style="max-width:26rem"><h3 class="g-banda">Finestra</h3><div class="g-finestra-corpo">Testo di una finestra: scarti, riserva, documenti, modulo di fine partita.</div></div>`);
document.body.dataset.pronto = 'si';
