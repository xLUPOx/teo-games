// A saved game opened again is the game that was saved: after every step (moves, bids, rolls, answers, undos) the game
// is rebuilt from its record, and every viewer must be sent exactly what the running game sends.
//   node prove/ricostruzione.mjs [primo seme] [ultimo seme]       (6 games take under a minute)
import { readFileSync } from 'node:fs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';

const wasm = await WebAssembly.compile(readFileSync(new URL('../motore/motore.wasm', import.meta.url)));
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('../motore/' + f, import.meta.url), 'utf8')).join('\n');
const inviato = (p, chi) => { const v = JSON.parse(JSON.stringify(p.vista(chi))); return { stato: v.stato, tiro: v.tiro, domanda: v.domanda, opzioni: v.opzioni, fase: v.fase, dadoCoperto: v.dadoCoperto, annulla: v.annulla }; };
const diverso = (x, y, dove) => {
  if (JSON.stringify(x) === JSON.stringify(y)) return null;
  if (x && y && typeof x === 'object' && typeof y === 'object') for (const c of new Set([...Object.keys(x), ...Object.keys(y)])) { const d = diverso(x[c], y[c], `${dove}.${c}`); if (d) return d; }
  return `${dove}: ${JSON.stringify(x)?.slice(0, 80)} → ${JSON.stringify(y)?.slice(0, 80)}`;
};

const da = Number(process.argv[2] || 1), a = Number(process.argv[3] || 6);
let passi = 0, annullati = 0, guasti = 0, partite = 0;
for (let seme = da; seme <= a && guasti < 3; seme++) {
  const r = generatore(seme * 31 + 5);
  const scenario = [1, 2, 4][seme % 3], contro = seme % 2 ? 'bot' : 'amico';
  const p = Partita.nuova(await caricaMotore(wasm), mazzi, { scenario, contro, fazione: seme % 4 < 2 ? 'SM' : 'NEC', nome: 'x', lato: seme % 5 === 0 ? 1 : 0 }, 'id' + seme, seme * 977 + 13);
  if (contro === 'amico') for (const [i, fazione] of ['SM', 'NEC'].entries()) { p.comando(i, { t: 'fazione', fazione }); p.comando(i, { t: 'pronto' }); }
  const umani = [0, 1].filter((i) => !p.d.posti[i].bot);
  let fermo = 0, guasto = false;
  partite++;
  for (let n = 0; n < 1200 && !guasto && !(p.d.fase === 'fine' && !p.tiroAperto()); n++) {
    let fatto = null;
    const b = p.passoBot();
    if (b && r() < 0.7) { b.fai(); fatto = 'bot ' + b.tipo; }
    else for (const i of r() < 0.5 ? umani : [...umani].reverse()) {
      const v = JSON.parse(JSON.stringify(p.vista(i)));
      const m = v.annulla && r() < 0.1 ? { t: 'annulla' } : mossaACaso(v, p.statici(), i, r);
      if (!m) continue;
      if (!p.comando(i, m)?.errore) { fatto = `lato ${i} ${JSON.stringify(m)}`; if (m.t === 'annulla') annullati++; break; }
    }
    if (!fatto) { const c = p.passoBot(); if (c) { c.fai(); fatto = 'bot ' + c.tipo; } else if (++fermo > 30) break; else continue; }
    passi++;
    const q = new Partita(await caricaMotore(wasm), mazzi, JSON.parse(JSON.stringify(p.dati())));
    for (const chi of [...umani, 's']) {
      const d = diverso(inviato(p, chi), inviato(q, chi), `vista[${chi}]`);
      if (d) { guasto = true; guasti++; console.log(`seme ${seme}, scenario ${scenario}, passo ${n}, dopo «${fatto}»: ${d}`); break; }
    }
  }
  if (!guasto && p.d.fase !== 'fine') { guasti++; console.log(`seme ${seme}: la partita non è arrivata in fondo`); }
}
console.log(`${partite} partite, ${passi} passi, ${annullati} annullati, ${guasti} guasti`);
process.exit(guasti ? 1 : 0);
