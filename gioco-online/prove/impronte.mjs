// The WebAssembly engine plays the same 200 games as the native simulator: same winner, same history, same final state.
// prove/impronte_native.txt holds lines written by the native "pg ... fp=" of the engine as it was copied from the Project.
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
