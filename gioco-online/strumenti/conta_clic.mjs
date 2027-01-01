// How many clicks each move costs on the screen, counted with the page's own functions over many random games:
// card, entry on the card (cell, die line, button), the clicks on the board, what is asked after them, the dice.
//   node strumenti/conta_clic.mjs [partite]
import { readFileSync } from 'node:fs';
import { caricaMotore } from '../motore/motore.mjs';
import { Partita, SIGLE, PRONTI } from '../server/partite.mjs';
import { mossaACaso, generatore } from './finto.mjs';
import { mossaColClic, cartaDi } from './clicchi.mjs';
import * as C from '../pagina/scelte.js';
import { chiavi } from '../pagina/parole.js';

const qui = (p) => new URL(p, import.meta.url);
const mazzi = ['../motore/mazzi_approvati.txt', '../motore/correzioni_dalle_carte.txt'].map((p) => readFileSync(qui(p), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(qui('../motore/motore.wasm')));

/**
 * The fewest clicks for the move x among those of its card, and what they are.
 * mouse: the printed cell can be clicked on the card in hand, so card and action are one click.
 */
export function clic(p, v, io, x, mosse, mouse = true) {
  const passi = [];
  let cand;
  if (x.carta >= 0) {
    const e = C.entrate(cartaDi(p, v, io, x.carta), mosse, v.stato.lati[io].dado);
    let azione;
    if (C.GENERICHE.includes(x.nome)) azione = { generica: x.nome };
    else if (x.riga < 0) azione = { fuori: true };
    else if (!x.su) azione = { riga: x.riga, su: false };
    else azione = e.qualsiasi ? { riga: x.riga, su: true } : { su: true };
    const stampata = !azione.generica && !azione.fuori;
    // stand up, hunker down, pass and the buttons are beside the big card: the card first
    if (!x.pendente && !(mouse && stampata)) passi.push('carta');
    if (azione.su && azione.riga !== undefined) passi.push('dado', 'cella');
    else passi.push(azione.generica || azione.fuori ? 'bottone' : azione.su ? 'dado' : 'cella');
    const vs = C.varianti(C.candidati(e, azione));
    if (vs.length > 1 && !azione.fuori) {
      if (C.sottintesa(C.candidati(e, azione)) !== C.variante(x)) passi.push('variante');
      azione = { ...azione, variante: C.variante(x) };
    }
    if (azione.fuori) azione = { ...azione, variante: C.variante(x) };
    const g = C.senzaGemelle(C.candidati(e, azione), v.stato.lati[io].pedine);
    cand = g.mosse;
    // of two identical pieces either one can be touched: the move is the same for the one standing for both
    if (g.al.has(x.u)) {
      const due = (1 << x.u) | (1 << g.al.get(x.u)), uguale = JSON.stringify(C.senzaNome(x, due));
      x = cand.find((o) => o.u === g.al.get(x.u) && JSON.stringify(C.senzaNome(o, due)) === uguale);
    }
  } else { cand = [x]; passi.push('bottone'); }
  const keys = (m) => chiavi(m, io, v.stato);
  let fatte = [], completi = [];
  for (let n = 0; n < 16; n++) {
    const st = C.passo(cand, fatte, keys);
    completi = st.completi;
    if (st.fine) break;
    if (st.completi.some((m) => m.i === x.i)) { passi.push('basta'); break; }
    const resto = C.restanti(keys(x), st.fatte);
    if (!resto?.length) throw new Error(`nessun clic porta a ${x.nome}`);
    // the furthest click that can be made at once and still leads to this move
    const id = resto.map((k) => C.idBase(k));
    const a = st.avanti.filter((z) => id.includes(C.idBase(z.k)) && z.fatte.every((f, i) => id[i] === f)).at(-1);
    passi.push((a ? a.k : resto[0]).chi ?? (a ? a.k : resto[0]).tipo);
    fatte = a ? [...st.fatte, ...a.fatte, C.idBase(a.k)] : [...st.fatte, id[0]];
  }
  if (C.strade(completi.filter((m) => m.i === x.i)).length > 1 || C.strade(completi).length > 1) passi.push('strada');
  if (x.reclute) passi.push('prendi');
  if (x.compagni > 0) passi.push('muovi');
  for (const h of x.colpi ?? []) passi.push('tira');
  return passi;
}

/** The clicks that answer a choice of their own: they come on top of the four of a plain action. */
export const inPiu = (passi) => ({
  // which piece acts is asked only when two of them can, and they are not in the same state on the same tile
  'quale pedina': passi.filter((z) => z === 'attore').length,
  'altra arma o effetto a pagamento': passi.filter((z) => z === 'variante').length,
  'quale entrata': passi.filter((z) => z === 'ingresso').length,
  'quale strada': passi.filter((z) => z === 'strada').length,
  'un dado per bersaglio': Math.max(0, passi.filter((z) => z === 'tira').length - 1),
  // Dark Gods: the die powers whatever action is picked, so spending it is a tap of its own
  'spendere il Fate Die': passi.includes('dado') && passi.includes('cella') ? 1 : 0,
});

if (process.argv[1]?.endsWith('conta_clic.mjs')) {
  const N = Number(process.argv[2] ?? 72);
  const per = new Map();
  for (let n = 0; n < N; n++) {
    const scenario = PRONTI.scenari[n % PRONTI.scenari.length];
    const f = [SIGLE[n % 9], SIGLE[(Math.floor(n / 9) + n) % 9]];
    const r = generatore(5000 + n);
    const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: n % 2, contro: 'amico', nome: 'Uno', fazione: f[n % 2] }, 'c' + n, 7000 + n);
    for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: f[i] }); p.comando(i, { t: 'pronto' }); }
    for (let k = 0; k < 20000; k++) {
      let fatto = false;
      for (const i of [0, 1]) {
        const v = p.vista(i);
        if (v.opzioni?.fase === 'turno' && !v.tiro && !v.domanda && !v.dadoCoperto[i]) {
          const carte = new Map();
          for (const m of v.opzioni.opz) (carte.get(m.carta) ?? carte.set(m.carta, []).get(m.carta)).push(m);
          for (const [, mosse] of carte) for (const x of mosse) {
            const c = clic(p, v, i, x, mosse, process.argv[3] !== 'dito');
            const nome = x.nome + (x.su ? ' (dado)' : '') + (x.colpi?.length ? ' · tiro' : '');
            const s = per.get(nome) ?? per.set(nome, { n: 0, somma: 0, oltre: 0, max: 0, esempio: null }).get(nome);
            s.n++; s.somma += c.length; if (c.length > 4) s.oltre++;
            if (c.length > s.max) { s.max = c.length; s.esempio = `${f[i]} ${c.join('+')}`; }
          }
        }
        const m = mossaColClic(p, v, i, r) ?? mossaACaso(v, p.statici(), i, r);
        if (!m) continue;
        if (p.comando(i, m).errore) throw new Error('rifiutata');
        fatto = true; break;
      }
      if (!fatto) break;
    }
  }
  const righe = [...per].sort((a, b) => b[1].oltre / b[1].n - a[1].oltre / a[1].n || b[1].n - a[1].n);
  let tot = 0, oltre = 0;
  console.log('mossa | volte | media | oltre 4 | massimo');
  for (const [nome, s] of righe) { tot += s.n; oltre += s.oltre; console.log(`${nome} | ${s.n} | ${(s.somma / s.n).toFixed(1)} | ${Math.round((100 * s.oltre) / s.n)}% | ${s.max}: ${s.esempio}`); }
  console.log(`in tutto ${tot} mosse possibili, ${oltre} oltre i 4 clic (${(100 * oltre / tot).toFixed(1)}%)`);
}
