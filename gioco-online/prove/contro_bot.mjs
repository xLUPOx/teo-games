// A whole game against the bot in a real browser, created from the menu: the player clicks only what the screen offers.
// Checks: the game ends, nothing offered is refused or covered, no error. The line at the end counts which controls were used.
//   node prove/contro_bot.mjs <fazione> [scenario] [seme] [cartella per le schermate] [largo]
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { SIGLE } from '../server/partite.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo, avviso } from '../strumenti/pilota.mjs';

const NOMI = { SM: 'Space Marines', ORK: 'Orks', NEC: 'Necrons', DRU: 'Drukhari', TAU: /T.au/, CHA: 'Chaos', AEL: 'Aeldari', TYR: 'Tyranids', AM: 'Astra Militarum' };
const [fazione = 'ORK', sc = '1', sm = '1', foto, largo = '1280'] = process.argv.slice(2);
const scenario = Number(sc), seme = Number(sm);
const nemica = SIGLE[(SIGLE.indexOf(fazione) + 1 + (seme % 7)) % 9];
if (foto) mkdirSync(foto, { recursive: true });
const errori = [];
const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'bot-')), silenzioso: true, seme });
const browser = await apriBrowser();
const contesto = await browser.newContext({ viewport: Number(largo) < 800 ? { width: 390, height: 844 } : { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const p = await contesto.newPage();
p.setDefaultTimeout(8000);
p.on('pageerror', (e) => errori.push(e.stack));
p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
await p.goto(`${S.locale}/?chiave=${S.chiave}`);
await p.getByRole('button', { name: 'Nuova partita' }).click();
await p.locator('.g-voce-scenario', { has: p.locator(`.g-numero:text-is("${scenario}")`) }).click();
for (const [legenda, sigla] of [['La tua fazione', fazione], ['La fazione del bot', nemica]]) {
  await p.locator('fieldset', { has: p.locator(`legend:text-is("${legenda}")`) }).locator('.g-scelta-b', { hasText: NOMI[sigla] }).click();
}
await p.getByLabel('Il tuo nome').fill('Prova');
await p.getByRole('button', { name: 'Crea la partita' }).click();
for (let i = 0; i < 40 && !(await p.locator('.g-tavolo').count()); i++) {
  await p.waitForTimeout(150);
  const pronto = p.getByRole('button', { name: 'Sono pronto' });
  if (await pronto.count()) await pronto.click().catch(() => {});
  const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
  if (await k.count()) await k.first().click().catch(() => {});
}
await p.locator('.g-tavolo').waitFor();
await p.locator('.g-velocita select').selectOption('subito', { force: true });
// what a click really lands on, to explain a refusal
await p.evaluate(() => document.addEventListener('click', (e) => { window.__clic = `${e.clientX},${e.clientY} ${e.target.closest('[class]')?.getAttribute('class')}`; }, true));
const scatta = async (n) => { if (foto) await p.screenshot({ path: join(foto, `${fazione}-s${scenario}-${n}.png`) }); };

const fatti = new Map(), avvisi = new Map(), mancati = [], scatti = new Set();
let clic = 0, ultimo = '', cambiato = Date.now(), bloccata = false;
const storia = [];
const inizio = Date.now();
while (Date.now() - inizio < 105_000) {
  if (await p.locator('.g-finestra-fine').count()) break;
  const prima = await avviso(p);
  const fatto = await passo(p, seme * 100003 + clic, mancati);
  if (fatto) {
    clic++; fatti.set(fatto, (fatti.get(fatto) || 0) + 1);
    storia.push(`${fatto} @${Date.now() - inizio}`);
    await p.waitForTimeout(10);
    const a = await avviso(p);
    // (asking for a card over the maximum is refused on purpose)
    if (a && a !== prima && !a.startsWith('Al massimo')) { await scatta('rifiuto'); avvisi.set(`${a} [dopo: ${fatto}] ${await p.evaluate(() => `${window.__ultima} → ${window.__clic}`)}`, 1); }
    // one picture of each new kind of choice, as the player sees it
    if (foto) for (const [n, sel] of [['variante', '[data-x="variante"]'], ['ripeti', '[data-x="ripeti"]'], ['basta', '[data-x="basta"]'], ['fuori', '[data-x="fuori-campo"]'], ['via', '[data-x="via"]'], ['reclute', '[data-x="prendi"]']]) {
      if (!scatti.has(n) && await p.locator(sel).count()) { scatti.add(n); await scatta(n); }
    }
    if (clic === 60) await scatta('meta');
  }
  const ora = await p.evaluate(() => { const v = window.g.vista(); return `${v?.seq}|${document.querySelector('.g-riga p')?.textContent}|${document.querySelector('.g-dock')?.textContent?.length}`; });
  if (ora !== ultimo) { cambiato = Date.now(); ultimo = ora; }
  // nothing moves for longer than any passing message or animation: the game is stuck
  if (Date.now() - cambiato > 8000) {
    bloccata = true;
    console.log('BLOCCATA', await p.evaluate(() => { const v = window.g.vista(); return JSON.stringify({ f: v.stato.fase, tocca: v.stato.tocca, dom: v.domanda, tiro: v.tiro, opz: v.opzioni?.opz?.length, riga: document.querySelector('.g-riga p')?.textContent, ultima: window.__ultima,
      attesa: !!document.querySelector('.g-tavolo.g-in-attesa'), velo: !!document.querySelector('.g-velo-leggero'), dock: document.querySelector('.g-dock')?.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<article[\s\S]*?<\/article>/g, '').slice(0, 900) }); }), storia.slice(-8));
    await p.screenshot({ path: '/tmp/bloccato.png' });
    break;
  }
  await p.waitForTimeout(10);
}
const v = await p.evaluate(() => window.g.vista());
await scatta('fine');
// the faction sheet opens from the table (on a phone it is in the side drawer, opened first as a player does)
let scheda = null;
if (v.fase === 'fine') await p.locator('.g-finestra-fine .g-chiudi').click().catch(() => {});
const bottone = p.locator('.g-apri-scheda').first();
if (await bottone.count()) {
  const cassetto = p.locator('.g-cassetto-apri');
  if (await cassetto.isVisible()) { await cassetto.click(); await p.waitForTimeout(300); }
  await bottone.click().catch(() => {}); scheda = await p.locator('.g-la-scheda').count() ? (await p.locator('.g-la-scheda').innerText()).length : 0; await scatta('scheda'); }

const esito = [
  [v.fase === 'fine' && !bloccata, 'la partita finisce'],
  [avvisi.size === 0, 'niente di quello che è offerto viene rifiutato'],
  [mancati.length < 3, 'quello che è offerto si lascia cliccare'],
  [errori.length === 0, 'nessun errore'],
  // Orks, Drukhari and Chaos have a sheet outside the deck: it must open
  [['ORK', 'DRU', 'CHA'].includes(fazione) ? scheda > 100 : scheda === null || scheda > 100, 'la scheda di fazione si apre'],
];
console.log(JSON.stringify({ fazione, nemica, scenario, seme, clic, secondi: Math.round((Date.now() - inizio) / 1000), round: v.stato.round, vincitore: v.stato.vincitore, fatti: Object.fromEntries(fatti) }));
for (const [ok, che] of esito) if (!ok) console.log('NON PASSA:', che);
if (avvisi.size) console.log([...avvisi.keys()].slice(0, 6).join('\n'));
if (mancati.length) console.log('non presi:', JSON.stringify([...new Set(mancati)].slice(0, 6)));
if (errori.length) console.log(errori.slice(0, 6).join('\n'));
console.log(`${esito.filter(([ok]) => ok).length}/${esito.length} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(esito.every(([ok]) => ok) ? 0 : 1);
