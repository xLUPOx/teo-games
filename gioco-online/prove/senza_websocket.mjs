// The line without WebSocket (some networks and tunnels block it): the friend's window cannot open one and must reach
// the table and play with plain requests, while the host uses a WebSocket. Both see the same game all the way.
//   node prove/senza_websocket.mjs
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo, avviso } from '../strumenti/pilota.mjs';

const errori = [], controlli = [];
const controlla = (ok, che) => { controlli.push([ok, che]); if (!ok) console.log('NON PASSA:', che); };
const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'senzaws-')), silenzioso: true, seme: 7 });
const browser = await apriBrowser();
let richieste = 0;

async function finestra(nome, url, rotto) {
  const contesto = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const p = await contesto.newPage();
  p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.stack}`));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(`${nome}: ${m.text()}`); });
  if (rotto) {
    // a WebSocket that never gets through, as behind a proxy that blocks it
    await p.addInitScript(() => {
      window.WebSocket = class { constructor() { this.readyState = 3; setTimeout(() => this.onclose?.({}), 20); } close() {} send() {} };
    });
    p.on('request', (r) => { if (r.url().includes('/api/')) richieste++; });
  }
  await p.goto(url);
  return p;
}
const vista = (p) => p.evaluate(() => window.g.vista());

const uno = await finestra('uno', `${S.locale}/?chiave=${S.chiave}`, false);
await uno.getByRole('button', { name: 'Nuova partita' }).click();
await uno.getByRole('button', { name: 'Un amico' }).click();
await uno.getByLabel('Il tuo nome').fill('Matteo');
await uno.getByRole('button', { name: 'Crea la partita' }).click();
await uno.locator('.g-inviti input').first().waitFor();
const link = await uno.locator('.g-inviti input').first().inputValue();
const due = await finestra('due', link.replace(/^https?:\/\/[^/]+/, S.locale), true);
await due.locator('#g-nome').fill('Amico');
await due.getByRole('button', { name: 'Entra' }).click();
await due.locator('.g-attesa').waitFor();
controlla(richieste > 0, 'senza WebSocket si entra con le richieste normali');
for (const [p, fazione] of [[uno, 'Space Marines'], [due, 'Necrons']]) {
  await p.locator('.g-posto .g-scelta-b', { hasText: fazione }).click();
  await p.getByRole('button', { name: 'Sono pronto' }).click();
}
for (let i = 0; i < 20; i++) {
  await uno.waitForTimeout(300);
  if (await uno.locator('.g-tavolo').count() && await due.locator('.g-tavolo').count()) break;
  for (const p of [uno, due]) { const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button'); if (await k.count()) await k.first().click(); }
}
await due.locator('.g-tavolo').waitFor();

const giri = [0, 0];
let mosse = 0, ricaricato = false;
const inizio = Date.now();
while (mosse < 90 && Date.now() - inizio < 45_000) {
  for (const [i, p] of [uno, due].entries()) {
    const fatto = await passo(p, (7 * 100 + i) * 100003 + giri[i]);
    if (fatto) { giri[i]++; mosse++; }
    await p.waitForTimeout(40);
  }
  if (!ricaricato && mosse > 40) {
    ricaricato = true;
    await due.reload();
    await due.locator('.g-tavolo').waitFor({ timeout: 15_000 });
  }
  if (await uno.locator('.g-finestra-fine').count()) break;
}
// let the last move reach both windows, then both must be looking at the same game
let v1, v2;
for (let i = 0; i < 40; i++) {
  [v1, v2] = [await vista(uno), await vista(due)];
  if (v1.seq === v2.seq) break;
  await uno.waitForTimeout(250);
}
controlla(mosse >= 90 || v1.fase === 'fine', 'si gioca (90 clic fra i due, o fino alla fine)');
// what is on the table for everybody: pieces, markers, scores, discards, the number of cards held
const tavolo = (v) => JSON.stringify([v.stato.round, v.stato.tocca, v.stato.lati.map((l) => [l.punti, l.stelle, l.nMano, l.nMazzo, l.scarti, l.riserva, l.rimosse, l.pedine, l.segni])]);
controlla(v1.seq === v2.seq && v1.stato.lati[0].pedine.length > 0 && tavolo(v1) === tavolo(v2), 'le due finestre vedono la stessa partita');
controlla(v2.ruolo === 1 && v2.stato.lati[0].mano === null, 'chi usa le richieste normali non riceve la mano dell’altro');
controlla(errori.length === 0, 'nessun errore nelle due finestre');
if (errori.length) console.log(errori.slice(0, 10).join('\n'));
console.log(JSON.stringify({ mosse, richieste, round: v1.stato.round, seq: [v1.seq, v2.seq] }));
const falliti = controlli.filter(([ok]) => !ok).length;
console.log(`${controlli.length - falliti}/${controlli.length} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(falliti ? 1 : 0);
