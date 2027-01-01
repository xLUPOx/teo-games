// The sounds are made by the program, so they can be measured: each one is rendered without a loudspeaker and looked at.
// Checks: every sound can be heard, none clips, none drags on, and with the switch off nothing is played.
//   node prove/suoni.mjs
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';

const NOMI = ['carta', 'carte', 'dadi', 'colpito', 'mancato', 'pedina', 'segnalino', 'turno', 'vittoria', 'sconfitta'];
const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'suoni-')), silenzioso: true });
const browser = await apriBrowser();
const p = await browser.newPage();
const errori = [];
p.on('pageerror', (e) => errori.push(e.stack));
await p.goto(S.locale);

const misura = (nome, acceso) => p.evaluate(async ([nome, acceso]) => {
  localStorage.setItem('suoni', acceso ? 'si' : 'no');
  const muto = new OfflineAudioContext(1, 48000 * 3, 48000);
  // a context that says it is running, as a real one does after the first touch
  window.AudioContext = function () { return new Proxy(muto, { get: (o, k) => (k === 'state' ? 'running' : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) }); };
  const m = await import(`/suoni.js?prova=${nome}-${acceso}`);
  window.dispatchEvent(new PointerEvent('pointerdown'));
  m.suona(nome, 4);
  const d = (await muto.startRendering()).getChannelData(0);
  let picco = 0, ultimo = 0;
  for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > picco) picco = v; if (v > .002) ultimo = i; }
  return { picco, secondi: ultimo / 48000 };
}, [nome, acceso]);

let passati = 0, totale = 0;
const prova = (ok, che) => { totale++; if (ok) passati++; console.log(`${ok ? '✓' : '✗'} ${che}`); };
for (const nome of NOMI) {
  const r = await misura(nome, true);
  prova(r.picco > .03 && r.picco < .99 && r.secondi > .03 && r.secondi < 2, `${nome}: picco ${r.picco.toFixed(2)}, dura ${r.secondi.toFixed(2)} s`);
}
const spento = await misura('dadi', false);
prova(spento.picco === 0, 'con «Suoni» spento non suona niente');
prova(!errori.length, 'nessun errore nella pagina');
if (errori.length) console.log(errori.slice(0, 3).join('\n'));
console.log(`${passati}/${totale} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(passati === totale ? 0 : 1);
