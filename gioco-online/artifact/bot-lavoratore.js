// The bot thinks here, in a second thread, so that the page stays quick to the touch while it looks ahead (on a phone the
// hard level can take a second). It builds the same game from the same record as the page, move by move, and only
// answers what the bot would do: the page carries the move out.
import { caricaMotore } from './motore.js';

let modulo = null, mazzi = '', motore = null, partita = '', fatte = [];   // the game built here, and the moves made in it
let coda = Promise.resolve();

async function pensa({ n, gioco, lato, livello }) {
  const { seme, mappa, f0, f1, umani, risposte, comandi } = gioco;
  const chiave = JSON.stringify([seme, mappa, f0, f1, umani, risposte]);
  // another game, or a move taken back: built again from the beginning
  if (chiave !== partita || fatte.length > comandi.length || fatte.some((c, i) => c !== JSON.stringify(comandi[i]))) {
    motore = await caricaMotore(modulo);
    const r = motore.nuova(seme, mappa, f0, f1, umani, mazzi, risposte);
    if (!r.ok || !r.fatto) throw new Error(r.errore || 'la partita non parte');
    partita = chiave; fatte = [];
  }
  for (const c of comandi.slice(fatte.length)) {
    const r = motore.scegli(c.lato, c.mossa, c.risposte);
    if (!r.ok || !r.fatto) throw new Error('la partita non si ricostruisce: ' + (r.errore || 'manca una risposta'));
    fatte.push(JSON.stringify(c));
  }
  const b = motore.bot(lato, livello);
  postMessage({ n, mossa: b.ok ? b.mossa : null });
}

onmessage = (e) => {
  if (e.data.modulo) { modulo = e.data.modulo; mazzi = e.data.mazzi; return; }
  coda = coda.then(() => pensa(e.data)).catch((err) => { partita = ''; postMessage({ n: e.data.n, errore: String(err?.message ?? err) }); });
};
