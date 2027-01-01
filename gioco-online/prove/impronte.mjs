// The WebAssembly engine plays the same 200 games as the native simulator: same winner, same history, same final state.
// prove/impronte_native.txt holds 200 of the 2160 lines written by the native simulator built from motore/ (line i is line
// i*2160/200 of the file). Build it without fused multiply-add, or the bots break a few ties differently than in WebAssembly
// (2 games of 200 with build.sh, which uses -march=native):
//   cd motore && g++ -std=c++17 -O2 -ffp-contract=off -pthread -o /tmp/pg pg.cpp
//   /tmp/pg set=v2 reps=2 seed=990000 mod=mazzi_approvati.txt fp=/tmp/tutte.txt
// node prove/impronte.mjs [part] [parts]
import { readFileSync } from 'fs';
import { caricaMotore } from '../motore/motore.mjs';
const qui = (p) => new URL(p, import.meta.url);
const mazzi = readFileSync(qui('../motore/mazzi_approvati.txt'), 'utf8');
const m = await caricaMotore(readFileSync(qui('../motore/motore.wasm')));
const righe = readFileSync(qui('impronte_native.txt'), 'utf8').trim().split('\n');
const [parte = 0, parti = 1] = process.argv.slice(2).map(Number);
const scenari = Array.from({ length: 15 }, (_, i) => 23 + i);
let uguali = 0, diverse = 0;
for (let i = parte; i < righe.length; i += parti) {
  const [sc, a, b, s] = righe[i].split(' ').map(Number);
  const r = m.impronta_pg(s, scenari.indexOf(sc), a, b, mazzi);
  if (r.riga === righe[i]) uguali++;
  else { diverse++; console.log('DIVERSA\n  nativo', righe[i], '\n  wasm  ', r.riga); }
}
console.log(`impronte ${parte + 1}/${parti}: ${uguali} uguali, ${diverse} diverse`);
process.exit(diverse ? 1 : 0);
