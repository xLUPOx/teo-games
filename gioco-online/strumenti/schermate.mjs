// The screens of the game in the three looks (light, dark, colour blind), on a computer and on a phone, to be looked at.
//   node strumenti/schermate.mjs <cartella>
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { apriBrowser } from './browser.mjs';
import { passo, avviso } from './pilota.mjs';
import { NOMI_FAZIONI as NOMI } from '../server/partite.mjs';

const dir = process.argv[2] ?? join(tmpdir(), 'schermate');
mkdirSync(dir, { recursive: true });
const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'sch-')), silenzioso: true, seme: 5 });
const browser = await apriBrowser();
const MISURE = { pc: { width: 1280, height: 800 }, tel: { width: 390, height: 844 } };
const MODI = { chiaro: { tema: 'chiaro', daltonici: 'no' }, scuro: { tema: 'scuro', daltonici: 'no' }, daltonici: { tema: 'chiaro', daltonici: 'si' } };
const errori = [];

for (const [misura, viewport] of Object.entries(MISURE)) {
  for (const [modo, m] of Object.entries(MODI)) {
    const contesto = await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: misura === 'tel', isMobile: misura === 'tel' });
    await contesto.addInitScript((m) => { localStorage.setItem('tema', m.tema); localStorage.setItem('daltonici', m.daltonici); }, m);
    const p = await contesto.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errori.push(`${misura} ${modo}: ${e.message}`));
    const scatta = async (n) => { await p.waitForFunction(() => !document.documentElement.dataset.dipinge); await p.screenshot({ path: join(dir, `${misura}-${modo}-${n}.png`) }); };
    await p.goto(`${S.locale}/?chiave=${S.chiave}`);
    await p.getByRole('button', { name: 'Nuova partita' }).waitFor();
    await scatta('1-home');
    await p.getByRole('button', { name: 'Nuova partita' }).click();
    await p.locator('.g-voce-scenario').first().waitFor();
    await scatta('2-creazione');
    await p.locator('.g-voce-scenario', { has: p.locator('.g-numero:text-is("2")') }).click();
    for (const [legenda, sigla] of [['La tua fazione', 'CHA'], ['La fazione del bot', 'AEL']]) await p.locator('fieldset', { has: p.locator(`legend:text-is("${legenda}")`) }).locator('.g-scelta-b', { hasText: NOMI[sigla] }).click();
    await p.getByLabel('Il tuo nome').fill('Matteo');
    await p.getByRole('button', { name: 'Crea la partita' }).click();
    let preparazione = false;
    for (let i = 0; i < 60 && !(await p.locator('.g-tavolo').count()); i++) {
      await p.waitForTimeout(150);
      if (!preparazione && await p.locator('.g-preparazione').count()) { preparazione = true; await scatta('3-preparazione'); }
      const pronto = p.getByRole('button', { name: 'Sono pronto' });
      if (await pronto.count()) await pronto.click().catch(() => {});
      const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
      if (await k.count()) await k.first().click().catch(() => {});
    }
    await p.locator('.g-tavolo').waitFor();
    await p.locator('.g-velocita select').selectOption('subito', { force: true }).catch(() => {});
    // play until a card is being chosen mid-game, then a roll is shown, then the end
    const fatti = { carta: false, tiro: false, documenti: false };
    const inizio = Date.now();
    let mosse = 0;
    while (Date.now() - inizio < 90_000) {
      if (await p.locator('.g-finestra-fine').count()) break;
      if (mosse > 60 && !fatti.carta && await p.locator('.g-dock .low').count()) { fatti.carta = true; await scatta('4-tavolo-carta'); }
      if (mosse > 30 && !fatti.tiro && await p.locator('.g-tiro').count()) { fatti.tiro = true; await scatta('5-tiro'); }
      if (mosse > 90 && !fatti.documenti && await p.getByRole('button', { name: 'Regolamento' }).count()) {
        fatti.documenti = true; await p.getByRole('button', { name: 'Regolamento' }).first().click(); await p.waitForTimeout(300); await scatta('6-documenti');
        await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      }
      const prima = await avviso(p);
      if (await passo(p, mosse * 7 + 3)) { mosse++; await p.waitForTimeout(15); } else await p.waitForTimeout(80);
    }
    await p.waitForTimeout(400);
    await scatta(await p.locator('.g-finestra-fine').count() ? '7-fine' : '7-ultima');
    if (await p.locator('.g-finestra-fine').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); await scatta('8-fine-chiusa'); }
    // the screens outside a game: a game waiting for a friend, the saved games, the page of the style, the documents
    await p.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('ultima'); });
    await p.goto(`${S.locale}/?chiave=${S.chiave}`);
    await p.getByRole('button', { name: 'Nuova partita' }).click();
    await p.locator('.g-scelta-b', { hasText: 'Un amico' }).click();
    await p.getByLabel('Il tuo nome').fill('Matteo');
    await p.getByRole('button', { name: 'Crea la partita' }).click();
    await p.waitForTimeout(700);
    await scatta('9-attesa');
    await p.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('ultima'); });
    await p.goto(`${S.locale}/?chiave=${S.chiave}`);
    await p.getByRole('button', { name: 'Partite salvate' }).click();
    await p.waitForTimeout(500);
    await scatta('10-salvate');
    await p.goto(`${S.locale}/?chiave=${S.chiave}`);
    await p.getByRole('button', { name: 'Regolamento e carte' }).click();
    await p.waitForTimeout(500);
    await scatta('11-documenti');
    await p.getByRole('tab', { name: 'Carte' }).click().catch(() => p.getByRole('button', { name: 'Carte', exact: true }).click().catch(() => {}));
    await p.waitForTimeout(500);
    await scatta('12-documenti-carte');
    await p.goto(`${S.locale}/stile`);
    await p.waitForTimeout(700);
    await scatta('13-stile');
    await contesto.close();
    console.log(misura, modo, 'mosse', mosse, JSON.stringify(fatti));
  }
}
await browser.close();
await S.chiudi();
console.log(errori.length ? errori.join('\n') : 'nessun errore nella pagina');
process.exit(errori.length ? 1 : 0);
