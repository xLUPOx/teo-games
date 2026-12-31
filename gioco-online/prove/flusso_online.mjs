// Bot against bot through the same steps the online game uses (nuova, bot, scegli) ends exactly like the simulator's game.
import { readFileSync } from 'fs';
import { caricaMotore } from '../motore/motore.mjs';
const qui = (p) => new URL(p, import.meta.url);
const mazzi = readFileSync(qui('../motore/mazzi_approvati.txt'), 'utf8');
const mod = await WebAssembly.compile(readFileSync(qui('../motore/motore.wasm')));
const riferimento = await caricaMotore(mod);
// seed, map, faction of side 0, faction of side 1: every faction and map kind at least once
const casi = [[1, 1, 0, 2], [2, 0, 1, 3], [3, 2, 4, 5], [4, 5, 6, 7], [5, 8, 8, 0], [6, 9, 2, 1], [7, 14, 5, 4], [8, 10, 3, 6], [9, 3, 7, 8], [10, 13, 0, 5],
  [11, 4, 1, 7], [12, 6, 8, 4], [13, 7, 6, 2], [14, 11, 5, 0], [15, 12, 2, 8]];
let diverse = 0;
for (const [seme, mappa, a, b] of casi) {
  const m = await caricaMotore(mod);
  const r = m.nuova(seme, mappa, a, b, 0, mazzi);
  if (!r.ok || !r.fatto) throw new Error('nuova: ' + JSON.stringify(r));
  for (let n = 0; ; n++) {
    if (n > 5000) throw new Error('la partita non finisce');
    const s = m.stato(2);
    if (s.fase === 'fine') break;
    const lato = s.fase === 'puntata' ? (s.lati[0].haPuntato ? 1 : 0) : s.tocca;
    const c = m.bot(lato), e = m.scegli(lato, c.mossa);
    if (!e.ok || !e.fatto) throw new Error(`mossa ${c.mossa}: ${JSON.stringify(e).slice(0, 300)}`);
  }
  const x = m.impronta(), y = riferimento.impronta_pg(seme, mappa, a, b, mazzi);
  const uguali = x.stato === y.stato && x.vincitore === y.vincitore && x.round === y.round;
  if (!uguali) diverse++;
  console.log(`seme ${seme} mappa ${mappa} ${a}-${b}: vincitore ${x.vincitore}, round ${x.round} ${uguali ? 'uguale' : 'DIVERSA da pg'}`);
}
console.log(`flusso online: ${casi.length - diverse} uguali, ${diverse} diverse`);
process.exit(diverse ? 1 : 0);
