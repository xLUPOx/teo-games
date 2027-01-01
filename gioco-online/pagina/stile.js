// The /stile page: every token, a card, the tiles, the dice, buttons and windows, in the three modes.
import { caricaMotore, FAZIONI } from '/motore/motore.mjs';
import { applicaModi, interruttori } from './modi.js';
import { preparaCarte, carta, scheda, nomeFazione } from './carte.js';
import * as S from './segnalini.js';
import { tessera } from './tessere.js';
import { DISEGNI, COLLINE, INVALICABILI, LUOGHI, BIOMI, BIOMA_DI_SCENARIO, riempi } from './pittura.js';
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

// the tiles: six layouts for each Cover, hills, what cannot be crossed, the places and the landscape of each scenario
const tassello = (t, sotto) => pezzo(g, `<div style="aspect-ratio:1">${tessera(t)}</div>`, sotto, 'g-prova-grande g-prova-tessera');
for (let cop = 0; cop < 4; cop++) {
  g = sezione(`Tessere · copertura ${cop}`, 'g-banda-4');
  DISEGNI[cop].forEach((nome, d) => tassello({ cop, disegno: d, seme: 11 + cop * 7 + d, nome: 'ABCDEF'[d] + (cop + 1) }, nome));
}
g = sezione('Tessere · colline e invalicabili', 'g-banda-4');
COLLINE.forEach((nome, d) => tassello({ cop: [0, 2, 3][d], collina: true, disegno: d, seme: 51 + d, bioma: ['campi', 'fango', 'vetro'][d], nome: 'C' + (d + 1) }, `collina · ${nome}`));
INVALICABILI.forEach((nome, d) => tassello({ invalicabile: true, disegno: d, seme: 61 + d, bioma: ['rovine', 'deposito', 'relitto', 'piazza'][d], nome: 'D' + (d + 1) }, `invalicabile · ${nome}`));
g = sezione('Tessere · luoghi degli obiettivi', 'g-banda-4');
LUOGHI.forEach((luogo, i) => tassello({ cop: 1, disegno: i % 6, luogo, seme: 5 + i, bioma: Object.values(BIOMA_DI_SCENARIO)[i % 15], nome: 'E' + (i + 1) }, luogo));
g = sezione('Tessere · il paesaggio di ogni scenario', 'g-banda-4');
for (const [n, b] of Object.entries(BIOMA_DI_SCENARIO)) tassello({ cop: 2, disegno: 0, seme: 70 + Number(n), bioma: b, nome: 'F' + n }, `${n} · ${BIOMI[b].nome}`);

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
riempi(document.body);
document.body.dataset.pronto = 'si';
