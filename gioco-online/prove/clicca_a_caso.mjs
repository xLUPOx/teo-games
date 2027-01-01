// Giro 2, step 4: many games with random valid moves. A turn move is made the way a person makes it, with the page's own
// functions: a card, an action, random clicks on the board (strumenti/clicchi.mjs); the rest is sent through the same
// commands the page sends (Partita.comando). Every faction plays every faction, on every scenario. A game must end; no
// click may lead nowhere; no command may be refused; the saved record, replayed, must give the same final picture.
//   node prove/clicca_a_caso.mjs [from] [to]      games from..to-1 of the 200 (default: all)
import { readFileSync } from 'node:fs';
import { caricaMotore } from '../motore/motore.mjs';
import { Partita, SIGLE, PRONTI } from '../server/partite.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';
import { mossaColClic } from '../strumenti/clicchi.mjs';

const da = Number(process.argv[2] ?? 0), a = Number(process.argv[3] ?? 200);
const qui = (p) => new URL(p, import.meta.url);
const mazzi = ['../motore/mazzi_approvati.txt', '../motore/correzioni_dalle_carte.txt'].map((p) => readFileSync(qui(p), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(qui('../motore/motore.wasm')));

const guasti = [], fatti = {};
let passi = 0, rifiuti = 0, finite = 0;
const conta = (k) => { fatti[k] = (fatti[k] ?? 0) + 1; };

for (let n = da; n < a; n++) {
  const scenario = PRONTI.scenari[n % PRONTI.scenari.length];
  const f = [SIGLE[n % 9], SIGLE[(Math.floor(n / 9) + n) % 9]];
  const chi = `partita ${n}: scenario ${scenario}, ${f[0]} contro ${f[1]}`;
  const r = generatore(5000 + n);
  try {
    const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: n % 2, contro: 'amico', nome: 'Uno', fazione: f[n % 2] }, 'x' + n, 7000 + n);
    for (const i of [0, 1]) {
      p.entra(i, i ? 'Due' : 'Uno');
      for (const m of [{ t: 'fazione', fazione: f[i] }, { t: 'pronto' }]) {
        const e = p.comando(i, m);
        if (e.errore) throw new Error(e.errore);
      }
    }
    let k = 0;
    for (;; k++) {
      if (k > 20000) throw new Error('non finisce mai');
      let fatto = false;
      for (const i of r() < 0.5 ? [0, 1] : [1, 0]) {
        const v = p.vista(i);
        const m = v.annulla && r() < 0.04 ? { t: 'annulla' } : mossaColClic(p, v, i, r) ?? mossaACaso(v, p.statici(), i, r);
        if (!m) continue;
        const opz = v.opzioni?.opz?.find((x) => x.i === m.i);
        let e = p.comando(i, m);
        if (m.compagni !== undefined && /non ci stanno tutte/.test(e.errore ?? '')) { delete m.compagni; conta('compagni di troppo'); e = p.comando(i, m); }      // the tile limit: the page says why
        if (e.errore) { rifiuti++; throw new Error(`rifiutata ${JSON.stringify(m)} (${opz?.nome ?? v.domanda?.tipo ?? ''}): ${e.errore}`); }
        conta(m.t === 'mossa' ? opz.nome : m.t === 'scelta' || m.t === 'prep' ? `${m.t}:${v.domanda.tipo}` : m.t);
        fatto = true;
        break;
      }
      if (k % 97 === 0) p.vista('s');
      if (!fatto) break;
    }
    passi += k;
    const fine = p.vista('s');
    if (fine.fase !== 'fine') throw new Error(`si ferma in fase «${fine.fase}» senza che nessuno possa fare niente (round ${fine.stato?.round}, tocca ${fine.stato?.tocca}, fase ${fine.stato?.fase})`);
    finite++;
    // the saved record, read again
    const q = new Partita(await caricaMotore(modulo), mazzi, JSON.parse(JSON.stringify(p.dati())));
    const dopo = q.vista('s');
    if (JSON.stringify(dopo.stato) !== JSON.stringify(fine.stato)) throw new Error('il salvataggio riaperto non dà lo stesso stato finale');
  } catch (e) {
    guasti.push(`${chi}: ${e.message}`);
    if (guasti.length >= 20) break;
  }
}
console.log(guasti.join('\n'));
console.log(JSON.stringify(fatti));
console.log(`${a - da} partite: ${finite} finite, ${passi} passi, ${rifiuti} mosse rifiutate, ${guasti.length} guasti`);
process.exit(guasti.length ? 1 : 0);
