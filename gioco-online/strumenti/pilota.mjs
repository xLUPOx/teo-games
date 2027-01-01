// A player for the automatic games in real browsers: it clicks only what the screen offers (highlighted cards, cells,
// pieces and tiles, lit buttons), at a point where the mouse would really reach it. If the screen offers nothing it
// should, or what it offers is covered, that is a bug.
export function generatore(seme) {
  let s = seme >>> 0 || 1;
  return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) >>> 0) / 4294967296);
}

// runs inside the page: picks what to click, as { che, x, y } or { coperto } or null
function scegliNellaPagina(numeri) {
  let n = 0;
  const r = () => numeri[n++ % numeri.length];
  const tutti = (s) => [...document.querySelectorAll(s)].filter((e) => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const punto = (e) => {
    const b = e.getBoundingClientRect();
    const casella = e.matches('.g-casella') ? e.dataset.t : null;
    const tentativi = [[0.5, 0.5], [0.5, 0.12], [0.5, 0.88], [0.12, 0.5], [0.88, 0.5], [0.25, 0.25], [0.75, 0.75], [0.75, 0.25], [0.25, 0.75]];
    let sopra = null;
    for (const [fx, fy] of tentativi) {
      const x = b.left + b.width * fx, y = b.top + b.height * fy;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) { sopra = sopra || 'fuori dallo schermo'; continue; }
      const h = document.elementFromPoint(x, y);
      if (h && (e === h || e.contains(h) || (casella !== null && h.closest(`[data-pezzo][data-t="${casella}"]`)))) return { x, y };
      sopra = sopra || (h ? `${h.tagName.toLowerCase()}.${(h.getAttribute('class') || '').split(' ').join('.')}` : 'niente');
    }
    return { sopra };
  };
  const clic = (e, che) => {
    for (const x of document.querySelectorAll('[data-pilota]')) delete x.dataset.pilota;
    if (e) e.dataset.pilota = '1';
    if (!e) return null;
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const p = punto(e);
    // left for whoever is chasing a refused click: what was on screen when the choice was made
    window.__ultima = `${che} ${e.getAttribute('class')} ${e.dataset.t ?? e.dataset.pezzo ?? ''} | ${document.querySelector('.g-riga p')?.textContent} | accese ${document.querySelectorAll('.g-casella.g-valida').length}c ${document.querySelectorAll('.g-pezzo.g-attore').length}a ${document.querySelectorAll('.g-pezzo.g-bersaglio').length}b, scheda ${document.querySelector('.g-dock')?.hidden ? 'chiusa' : 'aperta'}`;
    if (!p.sopra) window.__ultima += ` @${Math.round(p.x)},${Math.round(p.y)}`;
    return p.sopra ? { coperto: `${che}: sotto ${p.sopra}` } : { che, x: p.x, y: p.y };
  };
  const uno = (s) => { const l = tutti(s); return l.length ? l[Math.floor(r() * l.length)] : null; };
  // games must end: attacks and moves towards the enemy are picked more often than chance would
  const pesato = (l, peso) => { let t = r() * l.reduce((a, e) => a + peso(e), 0); for (const e of l) { t -= peso(e); if (t <= 0) return e; } return l[l.length - 1] ?? null; };
  const pesoCella = (e) => { const t = e.textContent; return /Attack|Pierce|Grenade|Flame|Assault|Charge|Snipe|Suppress|Demo|Pull|Push/i.test(t) ? 12 : /Move|Scout|Guide|Jump|Control/i.test(t) ? 4 : 1; };
  const centro = (e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const versoIlNemico = (lista) => {
    const nemici = [...document.querySelectorAll('.g-pezzo')].filter((e) => e.dataset.pezzo && Number(e.dataset.pezzo[0]) !== window.g.vista().ruolo).map(centro);
    if (!nemici.length || r() > 0.8) return lista[Math.floor(r() * lista.length)];
    const distanza = (e) => { const [x, y] = centro(e); return Math.min(...nemici.map(([a, b]) => Math.hypot(x - a, y - b))); };
    return [...lista].sort((a, b) => distanza(a) - distanza(b))[0];
  };
  const c = (s) => tutti(s)[0] ?? null;

  if (c('.g-velo-leggero')) return clic(c('.g-velo-leggero'), 'rivelazione');
  // the result of a roll stays up long enough to be read: a click closes it, as an impatient player does
  if (c('.g-tiro.g-mostrato .g-esito')) return clic(c('.g-tiro.g-mostrato .g-esito'), 'salta esito');
  if (c('.g-finestra-fine')) return null;
  if (c('.g-tiro .g-tira')) return clic(c('.g-tiro .g-tira'), 'tira');
  if (c('[data-x="fato"]')) return clic(c('[data-x="fato"]'), 'fate die');
  // the view that is on the screen: while an animation runs, a newer one may already be waiting
  const v = window.g?.tavolo()?.vista() ?? window.g?.vista();
  if (!v || v.seq !== window.g.vista()?.seq || v.fase !== 'gioco' || v.ruolo === 's' || v.tiro || document.querySelector('.g-tavolo.g-in-attesa')) return null;
  const io = v.ruolo;
  if (v.domanda) {
    if (!v.domanda.opzioni) return null;
    return clic(uno('.g-casella.g-valida, .g-casella.g-scelta, .g-pezzo.g-bersaglio, .g-dock .g-recluta, .g-dock [data-x], [data-x="resta"]'), 'scelta richiesta');
  }
  if (v.stato.fase === 'puntata') {
    if (v.stato.lati[io].haPuntato) return null;
    if (c('[data-x="offri"]')) return clic(c('[data-x="offri"]'), 'offri');
    return clic(uno('.g-carta-mano.g-giocabile'), 'carta da offrire');
  }
  if (v.stato.tocca !== io) return null;
  if (r() < 0.05 && c('[data-x="annulla"]')) return clic(c('[data-x="annulla"]'), 'annulla');
  // choices inside the dock
  if (c('.g-dock [data-x="via"]')) return clic(uno('.g-dock [data-x="via"]'), 'strada');
  if (c('.g-dock [data-x="prendi"]')) return r() < 0.3 && c('.g-dock .g-recluta') ? clic(uno('.g-dock .g-recluta'), 'recluta') : clic(c('.g-dock [data-x="prendi"]'), 'prendi');
  if (c('.g-dock [data-x="muovi"]')) return r() < 0.5 && c('.g-pezzo.g-attore') ? clic(uno('.g-pezzo.g-attore'), 'compagno') : clic(c('.g-dock [data-x="muovi"]'), 'muovi');
  // optional clicks, cards to repeat, units not on the board
  if (c('.g-riga [data-x="basta"]') && r() < 0.35) return clic(c('.g-riga [data-x="basta"]'), 'basta così');
  if (c('.g-dock [data-x="ripeti"].g-valida')) return clic(uno('.g-dock [data-x="ripeti"].g-valida'), 'carta da ripetere');
  if (c('.g-dock [data-x="fuori-campo"]') && r() < 0.8) return clic(uno('.g-dock [data-x="fuori-campo"]'), 'fuori campo');
  const tavolo = '.g-mappa .g-casella.g-valida, .g-mappa .g-casella.g-scelta, .g-mappa .g-casella.g-poi, .g-mappa .g-pezzo.g-attore, .g-mappa .g-pezzo.g-bersaglio';
  const sulTavolo = () => clic(versoIlNemico(tutti(tavolo)), 'sul tavolo');
  if (c('.g-dock')) {
    if (c(tavolo)) return sulTavolo();
    const riga = c('.g-dock .low .a.g-cella-scelta'), dado = c('.g-dock p.die.g-cella-scelta'), premuto = c('.g-dock [data-x="variante"].g-premuto');
    // the Fate Die was touched first: now the action it powers up
    if (!riga && dado && !premuto && c('.g-dock .low .a.g-cella-viva')) return clic(pesato(tutti('.g-dock .low .a.g-cella-viva'), pesoCella), 'cella col dado');
    // one effect is taken for granted: now and then the other one
    if (premuto && r() < 0.15 && c('.g-dock [data-x="variante"]:not(.g-premuto)')) return clic(uno('.g-dock [data-x="variante"]:not(.g-premuto)'), 'altra variante');
    // several effects: one of their buttons
    if (c('.g-dock [data-x="variante"]') && !premuto && (riga || dado || r() < 0.4)) return clic(uno('.g-dock [data-x="variante"]'), 'variante');
    if (!riga && !dado && !premuto) {
      const generiche = '.g-dock [data-x="rialza"], .g-dock [data-x="salta"]';
      if (c('.g-dock .g-cella-viva') && (r() < 0.93 || !c(generiche))) return clic(pesato(tutti('.g-dock .g-cella-viva'), pesoCella), 'cella');
      if (c(generiche)) return clic(uno(generiche), 'generica');
      if (r() < 0.15 && c('.g-dock [data-x="hunker"]')) return clic(c('.g-dock [data-x="hunker"]'), 'hunker');
    }
    // an order: another card of the hand may answer it
    if (c('.g-dock .g-nota') && c('.g-carta-mano.g-giocabile:not(.g-scelta)') && r() < 0.6) return clic(uno('.g-carta-mano.g-giocabile:not(.g-scelta)'), 'altra carta per l’ordine');
    return clic(c('.g-dock [data-x="chiudi"]'), 'chiudi');
  }
  // a piece was touched and more than one card moves it: one of the raised cards
  if (c('.g-carta-mano.g-alzata.g-giocabile')) return clic(uno('.g-carta-mano.g-alzata.g-giocabile'), 'carta alzata');
  // on a phone the dock is compact while a tile or a piece is asked for
  if (c(tavolo)) return sulTavolo();
  // with a mouse, half the time the action is clicked on the card in hand itself
  if (r() < 0.5 && matchMedia('(pointer: fine)').matches && c('.g-carta-mano.g-giocabile .g-cella-mano')) return clic(pesato(tutti('.g-carta-mano.g-giocabile .g-cella-mano'), pesoCella), 'cella in mano');
  if (r() < 0.95 && c('.g-carta-mano.g-giocabile')) return clic(uno('.g-carta-mano.g-giocabile'), 'carta');
  return clic(c('[data-x="fine-turno"]'), 'fine turno');
}

/**
 * One step of the player on this page: returns what was clicked, or null if there is nothing to do now.
 * `numero` picks among what is offered: the same number on the same screen picks the same thing.
 * `coperti` collects the things the screen offers that the mouse cannot reach.
 */
export async function passo(p, numero, coperti = null, doppio = false) {
  const r = generatore(numero);
  const scelta = await p.evaluate(scegliNellaPagina, Array.from({ length: 8 }, () => r()));
  if (!scelta) return null;
  if (scelta.coperto) { coperti?.push(scelta.coperto); return null; }
  // a card in hand lifts under the mouse: its cell is clicked where it ends up, as a person does
  // `doppio`: every click is a double click, as an impatient player does (see prove/rotture.mjs)
  if (scelta.che === 'cella in mano') await p.locator('[data-pilota]')[doppio ? 'dblclick' : 'click']({ timeout: 3000 });
  else await p.mouse[doppio ? 'dblclick' : 'click'](scelta.x, scelta.y);
  // closing a dice result is not a choice: it is not counted, so a seed plays the same game as before
  return scelta.che === 'salta esito' ? null : scelta.che;
}

/** The warning on the instruction line, if the last click was refused. */
export const avviso = (p) => p.evaluate(() => document.querySelector('.g-riga.g-avviso p')?.textContent ?? null);
