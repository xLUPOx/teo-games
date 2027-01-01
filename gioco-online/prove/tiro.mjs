// The dice window in a real browser, with the system's "reduce motion" on and off: a double click on «Tira i dadi»
// (the way many people press a button) must not reach the map or skip the result, the result must stay long enough
// to be read, and a single click on it still closes it at once.
//   node prove/tiro.mjs [cartella per le schermate]
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { avviso } from '../strumenti/pilota.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';

const R = new URL('..', import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('motore/' + f, R), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(new URL('motore/motore.wasm', R)));
const [foto] = process.argv.slice(2);
if (foto) mkdirSync(foto, { recursive: true });

// a game played on the server with random moves until somebody has a roll to make
async function conUnTiro(n) {
  const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario: 1, lato: 0, contro: 'amico', nome: 'Uno', fazione: 'SM' }, 'tiro' + n, 2000 + n);
  for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: i ? 'NEC' : 'SM' }); p.comando(i, { t: 'pronto' }); }
  const r = generatore(300 + n);
  for (let k = 0; k < 20000; k++) {
    for (const i of [0, 1]) if (p.vista(i).tiro?.chi === i) return { p, io: i };
    const m = [0, 1].map((i) => [i, mossaACaso(p.vista(i), p.statici(), i, r)]).find(([, x]) => x);
    if (!m) break;
    if (p.comando(m[0], m[1])?.errore) throw new Error('mossa rifiutata mentre si cercava un tiro');
  }
  throw new Error('nessun tiro');
}

const browser = await apriBrowser();
let passati = 0, totale = 0;
const prova = (ok, che) => { totale++; if (ok) passati++; console.log(`${ok ? '✓' : '✗'} ${che}`); };
let numero = 0;
for (const movimento of ['reduce', 'no-preference']) {
  for (const gesto of ['doppio clic', 'un clic, poi uno sul risultato']) {
    const { p, io } = await conUnTiro(++numero);
    const codici = { 0: `tiroUno${numero}`, 1: `tiroDue${numero}`, s: `tiroSta${numero}` };
    p.dati().codici = codici;
    const cartella = mkdtempSync(join(tmpdir(), 'tiro-'));
    writeFileSync(join(cartella, `partita-${p.dati().id}.json`), JSON.stringify(p.dati()));
    const S = await avvia({ porta: 0, salvataggi: cartella, silenzioso: true });
    const contesto = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: movimento });
    const pagina = await contesto.newPage();
    pagina.setDefaultTimeout(6000);
    const errori = [];
    pagina.on('pageerror', (e) => errori.push(e.stack));
    pagina.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
    await pagina.goto(`${S.locale}/?c=${codici[io]}`);
    await pagina.getByRole('button', { name: 'Entra' }).click();
    const bottone = pagina.locator('.g-tiro .g-tira');
    await bottone.waitFor();
    await pagina.waitForTimeout(250);
    const b = await bottone.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    const seq = await pagina.evaluate(() => window.g.vista().seq);
    const nome = `movimento ${movimento === 'reduce' ? 'ridotto' : 'normale'}, ${gesto}`;
    if (gesto === 'doppio clic') {
      // the two clicks of a person: the second one a little later, counted by the browser as a double click
      await pagina.mouse.click(x, y);
      await pagina.waitForTimeout(120);
      await pagina.mouse.down({ clickCount: 2 });      // (mouse.click with clickCount 2 would be two more clicks)
      await pagina.mouse.up({ clickCount: 2 });
    } else await pagina.mouse.click(x, y);
    await pagina.locator('.g-tiro .g-esito').waitFor({ timeout: 2000 }).catch(() => {});      // a result that flashes by is a failure below
    await pagina.waitForTimeout(600);
    prova(await pagina.locator('.g-tiro .g-esito').isVisible(), `${nome}: dopo più di mezzo secondo l’esito si legge ancora`);
    prova(!await avviso(pagina), `${nome}: nessun avviso di clic rifiutato (${await avviso(pagina) ?? 'nessuno'})`);
    if (foto) await pagina.screenshot({ path: join(foto, `tiro-${movimento}-${numero}.png`) });
    if (gesto !== 'doppio clic') {
      const e = await pagina.locator('.g-tiro').boundingBox({ timeout: 500 }).catch(() => null);
      if (e) await pagina.mouse.click(e.x + e.width / 2, e.y + 14);
      await pagina.waitForTimeout(40);
      prova(!!e && !await pagina.locator('.g-tiro .g-esito').count(), `${nome}: un clic sul risultato lo chiude subito`);
    }
    // and then it goes by itself
    await pagina.locator('.g-tiro .g-esito').waitFor({ state: 'detached', timeout: 3000 });
    prova(await pagina.evaluate((s) => window.g.vista().seq !== s, seq) && !errori.length, `${nome}: la partita va avanti${errori.length ? ': ' + errori[0] : ''}`);
    await contesto.close();
    await S.chiudi();
  }
}
console.log(`${passati}/${totale} controlli passati`);
await browser.close();
process.exit(passati === totale ? 0 : 1);
