// The memory of the games on the screen: going through a finished one step by step (the table as those who watch see
// it, with both hands), the report of one game and the numbers of all of them. Loaded only when somebody asks.
import { Rivista, controlla, righeNumeri, intestazione, rapporto, riepilogo, riepilogoTesto, CAMPI } from '/comune/rivista.mjs';
import { caricaMotore } from '/motore/motore.mjs';
import { creaTavolo } from './tavolo.js';
import { interruttori } from './modi.js';
import { da, testo, finestra } from './finestre.js';

// the engine and the decks: the same files the program plays with
let pronto = null;
function motore() {
  return (pronto ??= (async () => {
    const file = async (f) => { const r = await fetch(new URL('/motore/' + f, import.meta.url)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
    const [codice, a, b] = await Promise.all([file('motore.wasm').then((r) => r.arrayBuffer()), file('mazzi_approvati.txt').then((r) => r.text()), file('correzioni_dalle_carte.txt').then((r) => r.text())]);
    return { modulo: await WebAssembly.compile(codice), mazzi: a + '\n' + b };
  })().catch((e) => { pronto = null; throw e; }));
}

/** A record, saved or read from a file: checked, and played through once. Throws saying why it cannot. */
export async function prepara(dati) {
  const record = controlla(dati);
  const { modulo, mazzi } = await motore();
  return new Rivista(() => caricaMotore(modulo), mazzi, record).prepara();
}

// ---------------------------------------------------------------- going through a game
const disegno = (d, pieno = false) => `<svg viewBox="0 0 24 24" aria-hidden="true"${pieno ? ' class="g-pieno"' : ''}><path d="${d}"/></svg>`;
const ICONE = {
  inizio: disegno('M5 5h3v14H5zM20 5v14L9 12z', true),
  indietro: disegno('M15 5l-7 7 7 7'),
  via: disegno('M7 4l13 8-13 8z', true),
  pausa: disegno('M6 5h4v14H6zM14 5h4v14h-4z', true),
  avanti: disegno('M9 5l7 7-7 7'),
  fine: disegno('M4 5l11 7-11 7zM16 5h3v14h-3z', true),
  chiudi: disegno('M6 6l12 12M18 6L6 18'),
};
const ATTESA = 1100;      // between two steps when it goes by itself: time to see what happened
const aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** The table of a finished game, one step at a time. `r` comes from `prepara`; `torna` is called when it is closed. */
export function schermo(radice, r, { scenario, documenti, apriRapporto, torna, sotto = 0 }) {
  const statici = r.statici();
  const ultimo = r.passi.length - 1;
  const giri = new Map();      // round -> its first step
  r.passi.forEach((p, i) => { if (!giri.has(p.round)) giri.set(p.round, i); });
  let tavolo = null, passo = 0, corsa = 0, conta = 0, chiuso = false;

  const b = (x, che, contenuto, classe = 'g-bottone-2') => `<button type="button" class="g-bottone g-bottone-piccolo ${classe}" data-x="${x}" data-piu-volte aria-label="${che}" title="${che}">${contenuto}</button>`;
  const barra = da(`<div class="g-rivista" role="group" aria-label="Rivedi la partita">
    <span class="g-rivista-comandi">${b('inizio', 'All’inizio', ICONE.inizio)}${b('indietro', 'Un passo indietro', ICONE.indietro + '<span class="g-solo-largo">Indietro</span>')}${b('via', 'Avvia', ICONE.via, 'g-bottone-3')}${b('avanti', 'Un passo avanti', '<span class="g-solo-largo">Avanti</span>' + ICONE.avanti)}${b('fine', 'Alla fine', ICONE.fine)}</span>
    <input type="range" class="g-rivista-scorri" min="0" max="${ultimo}" step="1" value="0" aria-label="Passo della partita">
    <select class="g-campo g-rivista-round" aria-label="Vai al round">${[...giri.keys()].map((n) => `<option value="${n}">Round ${n}</option>`).join('')}</select>
    <span class="g-rivista-passo"></span>
    ${b('chiudi', 'Chiudi', ICONE.chiudi + '<span class="g-solo-largo">Chiudi</span>')}
    <p class="g-rivista-cosa" aria-live="polite"></p>
  </div>`);
  const uno = (x) => barra.querySelector(x);
  const tasto = (x) => uno(`[data-x="${x}"]`);

  // what the step shown has brought: its lines of the record, or those of the last step that had any
  const cosa = (n) => { for (let i = n; i >= 0; i--) if (r.passi[i].righe.length) return r.passi[i].righe; return []; };
  function disegnaBarra() {
    uno('.g-rivista-scorri').value = passo;
    uno('.g-rivista-passo').textContent = `${passo + 1} di ${ultimo + 1}`;
    uno('.g-rivista-round').value = r.passi[passo].round;
    uno('.g-rivista-cosa').textContent = cosa(passo).join(' · ');
    for (const x of ['inizio', 'indietro']) tasto(x).disabled = passo === 0;
    for (const x of ['avanti', 'fine']) tasto(x).disabled = passo === ultimo;
  }
  function disegnaVia() {
    const t = tasto('via');
    t.innerHTML = corsa ? ICONE.pausa : ICONE.via;
    t.setAttribute('aria-label', corsa ? 'Ferma' : 'Avvia');
    t.title = corsa ? 'Ferma' : 'Avvia';
  }

  const bottone = (t, fai, classe = 'g-bottone-2') => { const x = da(`<button class="g-bottone g-bottone-piccolo ${classe}">${t}</button>`); x.onclick = fai; return x; };
  function nuovoTavolo() {
    const attivo = barra.contains(document.activeElement) ? document.activeElement : null;
    tavolo?.distruggi();
    tavolo = creaTavolo(radice, { manda: () => {}, ruolo: 's', sotto, statici, scenario, documenti, finita: () => {} });
    tavolo.elemento.classList.add('g-rivisto');
    tavolo.elemento.querySelector('.g-giu').prepend(barra);
    tavolo.bottoni([bottone('Regolamento', () => documenti('rulebook')), bottone('Rapporto', () => { ferma(); apriRapporto(); }, 'g-bottone-3'), interruttori()]);
    attivo?.focus();
  }

  // one step forward is played on the table as it happened (dice, cards, counters); any other jump draws it afresh
  function vai(n) {
    n = Math.max(0, Math.min(ultimo, n));
    if (!tavolo || n !== passo + 1) nuovoTavolo(); else tavolo.sgombra();
    passo = n;
    tavolo.aggiorna(r.vista(n));
    disegnaBarra();
  }

  function ferma() { corsa = 0; disegnaVia(); }
  async function avvia() {
    if (corsa) return ferma();
    const mia = corsa = ++conta;
    disegnaVia();
    if (passo === ultimo) vai(0);
    while (mia === corsa) {
      await aspetta(ATTESA);
      while (mia === corsa && (!tavolo.fermo() || tavolo.coperto())) await aspetta(100);
      if (mia !== corsa) return;
      if (passo >= ultimo) return ferma();
      vai(passo + 1);
    }
  }

  tasto('inizio').onclick = () => { ferma(); vai(0); };
  tasto('indietro').onclick = () => { ferma(); vai(passo - 1); };
  tasto('via').onclick = avvia;
  tasto('avanti').onclick = () => { ferma(); vai(passo + 1); };
  tasto('fine').onclick = () => { ferma(); vai(ultimo); };
  tasto('chiudi').onclick = () => chiudi();
  uno('.g-rivista-scorri').oninput = (e) => { ferma(); vai(Number(e.target.value)); };
  uno('.g-rivista-round').onchange = (e) => { ferma(); vai(giri.get(Number(e.target.value))); };
  // the arrow keys and the space bar, when no window is open and nothing that takes them is in focus
  const tasti = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.g-velo') || e.target.closest?.('input, select, textarea')) return;
    const fai = { ArrowLeft: () => vai(passo - 1), ArrowRight: () => vai(passo + 1), Home: () => vai(0), End: () => vai(ultimo) }[e.key];
    if (fai) { e.preventDefault(); ferma(); fai(); }
    else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); avvia(); }
  };
  addEventListener('keydown', tasti);

  function chiudi(poi = true) {
    if (chiuso) return;
    chiuso = true; corsa = 0;
    removeEventListener('keydown', tasti);
    tavolo?.distruggi(); tavolo = null;
    if (poi) torna();
  }
  vai(0);
  disegnaVia();
  return { chiudi: () => chiudi(false), libera: () => {}, passo: () => passo };
}

// ---------------------------------------------------------------- the report of one game
const tabella = (titolo, intest, righe) => da(`<section class="g-numeri"><h3 class="g-banda g-banda-2">${titolo}</h3><div><table class="g-punteggi"><tr><th></th>${intest.map((x) => `<th>${testo(x)}</th>`).join('')}</tr>${righe.map(([k, ...v]) => `<tr><td>${testo(k)}</td>${v.map((x) => `<td>${testo(x)}</td>`).join('')}</tr>`).join('')}</table></div></section>`);
const bottoni = (...lista) => { const p = da('<p class="g-scarica"></p>'); p.append(...lista.filter(Boolean)); return p; };
const tasto = (t, fai, classe = '') => { const b = da(`<button type="button" class="g-bottone ${classe}">${t}</button>`); b.onclick = fai; return b; };

/** The numbers and the forms of one game, in a window, with the file to keep. */
export function finestraRapporto(r, { nomeScenario = '', salva, rivedi = null }) {
  const d = r.dati, n = r.numeri, nomi = d.posti.map((p) => p.nome);
  const box = da('<div class="g-rapporto"></div>');
  for (const riga of intestazione(d, n, nomeScenario)) box.append(da(`<p>${testo(riga)}</p>`));
  if (d.regole) box.append(da(`<p><b>Regole cambiate:</b> ${testo(d.regole)}</p>`));
  if (d.obiettivo) box.append(da(`<p><b>Obiettivo della sessione:</b> ${testo(d.obiettivo)}</p>`));
  const { righe, azioni } = righeNumeri(n);
  const stelle = n.punti.some((p) => p.stelle[0] || p.stelle[1]);
  box.append(tabella('Numeri', nomi, righe), tabella('Azioni', nomi, azioni),
    tabella('Punti a fine round', nomi, n.punti.map((p) => [`Round ${p.round}`, ...[0, 1].map((i) => p.punti[i] + (stelle ? ` (+${p.stelle[i]})` : ''))])));
  const unita = da('<section class="g-numeri"><h3 class="g-banda g-banda-2">Unità: azioni fatte, carte perse</h3><div class="g-due"></div></section>');
  unita.querySelector('.g-due').append(...n.lati.map((l, i) => da(`<table class="g-punteggi"><tr><th>${testo(nomi[i])}</th><th>Azioni</th><th>Perse</th></tr>${l.unita.map((u) => `<tr><td>${testo(u.nome)}</td><td>${u.azioni}</td><td>${u.perse}</td></tr>`).join('')}</table>`)));
  box.append(unita);
  const moduli = d.moduli.filter((m) => CAMPI.some(([c]) => m[c]));
  box.append(da('<h3 class="g-banda g-banda-3">Impressioni</h3>'));
  if (!moduli.length) box.append(da('<p class="g-tenue">Nessuno ha scritto niente.</p>'));
  for (const m of moduli) box.append(da(`<div class="g-riquadro g-impressione"><b>${testo(m.nome || 'Senza nome')}</b>${CAMPI.map(([c, t]) => (m[c] ? `<p><i>${t}:</i> ${testo(m[c])}</p>` : '')).join('')}</div>`));
  box.append(bottoni(
    tasto('Scarica il rapporto', () => salva(`undaunted40k-rapporto-s${d.scenario}-${d.creata.slice(0, 10)}-${d.id}.txt`, rapporto(d, n, nomeScenario), 'Rapporto di sessione'), 'g-bottone-3'),
    rivedi && tasto('Rivedi la partita', rivedi, 'g-bottone-2'),
  ));
  return finestra('Rapporto di sessione', box, { classe: 'g-finestra-fine' });
}

// ---------------------------------------------------------------- all the games together
const virgola = (x) => x.toFixed(1).replace('.', ',');
/** The numbers of all the saved games and every answer of every form, in a window. `partite`: the list of saved games. */
export function finestraRiepilogo(partite, { nomiScenari = {}, salva }) {
  const r = riepilogo(partite);
  const box = da('<div class="g-rapporto"></div>');
  box.append(da(`<p>${r.salvate} ${r.salvate === 1 ? 'partita salvata' : 'partite salvate'}, ${r.finite} ${r.finite === 1 ? 'finita' : 'finite'}.${r.finite ? ` In media ${virgola(r.round)} round${r.minuti ? ` e ${virgola(r.minuti)} minuti` : ''} a partita.` : ''}</p>`));
  if (r.finite) {
    box.append(tabella('Chi ha vinto', ['Partite'], [['Player 1', r.lati[0]], ['Player 2', r.lati[1]], ...(r.lati[2] ? [['Nessuno', r.lati[2]]] : [])]));
    box.append(tabella('Fazioni', ['Giocate', 'Vinte'], r.fazioni.map((f) => [f.nome, f.giocate, f.vinte])));
    box.append(tabella('Scenari', ['Giocate', 'Vinte P1', 'Vinte P2', 'Round medi'], r.scenari.map((s) => [`${s.n}${nomiScenari[s.n] ? ' · ' + nomiScenari[s.n] : ''}`, s.giocate, s.vinte[0], s.vinte[1], virgola(s.round)])));
    if (r.bot.some((b) => b.tu + b.bot + b.pari)) box.append(tabella('Contro il bot', ['Hai vinto', 'Ha vinto il bot'], ['Facile', 'Normale', 'Difficile'].map((l, i) => [l, r.bot[i].tu, r.bot[i].bot]).filter((_, i) => r.bot[i].tu + r.bot[i].bot + r.bot[i].pari)));
  }
  box.append(da('<h3 class="g-banda g-banda-3">Impressioni dai moduli</h3>'));
  if (!r.moduli.length) box.append(da('<p class="g-tenue">Nessuno ha scritto niente.</p>'));
  else for (const [c, t] of CAMPI) {
    const voci = r.moduli.filter((m) => m[c]);
    if (voci.length) box.append(da(`<div class="g-riquadro g-impressione"><b>${t}</b><ul>${voci.map((m) => `<li>${testo(m[c])} <span class="g-tenue">(${testo(m.nome || 'senza nome')}, scenario ${m.scenario}${m.quando ? ', ' + new Date(m.quando).toLocaleDateString('it-IT') : ''})</span></li>`).join('')}</ul></div>`));
  }
  box.append(bottoni(tasto('Scarica il riepilogo', () => salva(`undaunted40k-riepilogo-${new Date().toISOString().slice(0, 10)}.txt`, riepilogoTesto(r, nomiScenari), 'Riepilogo delle partite'), 'g-bottone-3')));
  return finestra('Riepilogo delle partite', box, { classe: 'g-finestra-fine' });
}
