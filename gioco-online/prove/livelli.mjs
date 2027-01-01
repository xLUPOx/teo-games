// Each level of the bot beats the one below, with sides and factions even. Every pair of games has the same seed, map and two
// factions, and the two levels swap sides: what one level got in the first game, the other gets in the second.
// Levels: 0 easy, 1 normal, 2 hard. Both bots play as against a person: neither sees the other's hand.
// node prove/livelli.mjs HIGH LOW [pairs=100] [part=0] [parts=1]     one line per game on the way, the result at the end
// node prove/livelli.mjs somma FILE...                                adds up the parts written to files
import { readFileSync } from 'fs';
import { caricaMotore, FAZIONI, SCENARI } from '../motore/motore.mjs';
const qui = (p) => new URL(p, import.meta.url);

if (process.argv[2] === 'somma') {
  let alto = 0, basso = 0, pari = 0, nomi = '';
  for (const f of process.argv.slice(3)) for (const r of readFileSync(f, 'utf8').split('\n')) {
    const m = r.match(/^partita .* vince (alto|basso|nessuno)$/); if (!m) continue;
    if (m[1] === 'alto') alto++; else if (m[1] === 'basso') basso++; else pari++;
    nomi = nomi || (r.match(/livelli (\d contro \d)/) || [])[1];
  }
  const n = alto + basso + pari;
  console.log(`livelli ${nomi}: ${n} partite, il più alto ne vince ${alto}, il più basso ${basso}, senza vincitore ${pari}`);
  process.exit(alto > basso ? 0 : 1);
}

const [ALTO, BASSO, COPPIE = 100, PARTE = 0, PARTI = 1] = process.argv.slice(2).map(Number);
const mazzi = readFileSync(qui('../motore/mazzi_approvati.txt'), 'utf8');
const m = await caricaMotore(readFileSync(qui('../motore/motore.wasm')));
const tempi = [[], [], []];

function partita(seme, mappa, f0, f1, livelli) {
  const r = m.nuova(seme, mappa, f0, f1, 0, mazzi);
  if (!r.ok || !r.fatto) throw new Error(`la partita non parte: ${JSON.stringify(r).slice(0, 200)}`);
  for (let n = 0; n < 4000; n++) {
    const s = m.stato(2);
    if (s.fase === 'fine') return { vincitore: m.impronta().vincitore, round: s.round };
    for (const i of s.fase === 'puntata' ? [0, 1] : [s.tocca]) {
      const t = performance.now(), c = m.bot(i, livelli[i], true);
      if (!c.ok) throw new Error(`il bot si è fermato: ${c.errore}`);
      if (!c.mossa) continue;
      if (s.fase !== 'puntata') tempi[livelli[i]].push(performance.now() - t);
      const e = m.scegli(i, c.mossa);
      if (!e.ok || !e.fatto) throw new Error(`mossa del bot rifiutata (${c.mossa}): ${e.errore || 'manca una risposta'}`);
    }
  }
  throw new Error('partita senza fine');
}

const conta = { alto: 0, basso: 0, nessuno: 0 };
const inizio = Date.now();
for (let k = PARTE; k < COPPIE; k += PARTI) {
  const f0 = k % 9, f1 = (f0 + Math.floor(k / 9)) % 9, mappa = (k * 4) % 15, seme = 5000 + k;
  for (const latoAlto of [0, 1]) {
    const livelli = latoAlto === 0 ? [ALTO, BASSO] : [BASSO, ALTO];
    const r = partita(seme, mappa, f0, f1, livelli);
    const chi = r.vincitore < 0 ? 'nessuno' : r.vincitore === latoAlto ? 'alto' : 'basso';
    conta[chi]++;
    console.log(`partita ${k}.${latoAlto} livelli ${ALTO} contro ${BASSO} seme ${seme} scenario ${SCENARI[mappa]} ${FAZIONI[f0]}-${FAZIONI[f1]} round ${r.round} vince ${chi}`);
  }
}
const media = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0) : '-');
const massimo = (a) => (a.length ? Math.max(...a).toFixed(0) : '-');
for (const l of new Set([ALTO, BASSO])) console.log(`mosse del livello ${l}: ${tempi[l].length}, in media ${media(tempi[l])} ms, la più lunga ${massimo(tempi[l])} ms`);
const n = conta.alto + conta.basso + conta.nessuno;
console.log(`livelli ${ALTO} contro ${BASSO}: ${n} partite in ${((Date.now() - inizio) / 1000).toFixed(0)} s, il più alto ne vince ${conta.alto}, il più basso ${conta.basso}, senza vincitore ${conta.nessuno}`);
process.exit(conta.alto > conta.basso ? 0 : 1);
