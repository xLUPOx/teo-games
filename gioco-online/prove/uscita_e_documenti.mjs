// In a real browser: the documents panel (search, the card's own actions, the corrected quick reference), leaving with
// the form and coming back, the list of saved games, and the three modes kept after a reload.
//   node prove/uscita_e_documenti.mjs [cartella per le schermate]
import { mkdtempSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo } from '../strumenti/pilota.mjs';

const foto = process.argv[2];
if (foto) mkdirSync(foto, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'docs-'));
const S = await avvia({ porta: 0, salvataggi: dir, silenzioso: true, seme: 7 });
const browser = await apriBrowser();
const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
p.setDefaultTimeout(8000);
const errori = [], controlli = [];
p.on('pageerror', (e) => errori.push(e.stack));
p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
const controlla = (ok, che) => { controlli.push(ok); if (!ok) console.log('NON PASSA:', che); };
const scatta = async (n) => { if (foto) await p.screenshot({ path: join(foto, n + '.png') }); };
const finestra = () => p.locator('.g-finestra').last();
const chiudi = () => p.locator('.g-finestra .g-chiudi').last().click();

await p.goto(`${S.locale}/?chiave=${S.chiave}`);
controlla(!p.url().includes('chiave'), 'la chiave sparisce dall’indirizzo');
await p.getByRole('button', { name: 'Regolamento e carte' }).click();
await finestra().locator('.g-scheda').first().waitFor();
controlla(await finestra().locator('.g-scheda').count() === 4, 'quattro schede di documenti');
await finestra().locator('.g-cerca').fill('overwatch');
await p.waitForTimeout(400);
// what the search must find, counted in the text itself
const testi = JSON.parse(readFileSync(new URL('../pagina/documenti.json', import.meta.url))).rulebook.flatMap((b) => (typeof b.x === 'string' ? [b.x] : JSON.stringify(b.x)));
const attese = testi.join(' ').replace(/<[^>]*>/g, ' ').match(/overwatch/gi)?.length ?? 0;
controlla(attese > 0 && await finestra().locator('mark').count() === attese, `la ricerca trova e segna tutte le parole (${attese})`);
await scatta('doc-1-ricerca');
await finestra().locator('.g-cerca').fill('');
for (const [scheda, dentro] of [['Scenario book', '.g-doc-scenario'], ['Carte', '.g-in-elenco'], ['Quick reference', '.g-correzioni']]) {
  await finestra().getByRole('button', { name: scheda }).click();
  await p.waitForTimeout(250);
  controlla(await finestra().locator(dentro).count() > 0, `la scheda ${scheda} ha il suo contenuto`);
  await scatta('doc-2-' + scheda.split(' ')[0].toLowerCase());
}
controlla(await finestra().locator('.g-corretto').count() >= 3, 'il quick reference mostra le correzioni');
await chiudi();

await p.getByRole('button', { name: 'Nuova partita' }).click();
await p.getByRole('button', { name: 'Crea la partita' }).click();
for (let i = 0; i < 8; i++) { await p.waitForTimeout(400); if (await p.locator('.g-tavolo').count()) break; await p.locator('.g-carta-scelta, .g-scelta-caselle button').first().click(); }
await p.selectOption('.g-velocita select', 'subito');
// play until a card of one's own is open, then ask for its rules
for (let i = 0, k = 0; i < 200; i++) {
  if (await p.locator('.g-dock [data-x="regole"]').count()) break;
  if (await passo(p, 700_000 + k)) k++;
  await p.waitForTimeout(60);
}
await p.locator('.g-dock [data-x="regole"]').click();
controlla(await finestra().locator('.g-azioni-carta h4, .g-azioni-carta h5').count() > 0, '«Regole» sulla carta apre le sue azioni');
await scatta('doc-3-azioni-carta');
await chiudi();

// a spectator can be invited at any moment, also in a game against the bot: the host's link window at the table
await p.getByRole('button', { name: 'Link', exact: true }).click();
const linkGuarda = await finestra().locator('.g-invito-riga', { hasText: 'Per chi guarda' }).locator('input').inputValue();
await chiudi();
const altro = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
altro.setDefaultTimeout(8000);
altro.on('pageerror', (e) => errori.push(e.stack));
await altro.goto(linkGuarda.replace(/^https?:\/\/[^/]+/, S.locale));
await altro.locator('#g-nome').fill('Guardone');
await altro.getByRole('button', { name: 'Entra' }).click();
await altro.locator('.g-tavolo').waitFor();
const vede = await altro.evaluate(() => { const v = window.g.vista(); return v.ruolo === 's' && !!v.stato.lati[0].mano && !!v.stato.lati[1].mano; });
controlla(vede && await altro.getByRole('button', { name: 'Link', exact: true }).count() === 0, 'contro il bot chi guarda entra dal link, vede le mani e non ha i link di chi ha creato');
await altro.context().close();

// modes: chosen at the table, still there after a reload
await p.getByRole('button', { name: 'Scuro' }).click();
await p.getByRole('button', { name: 'Daltonici' }).click();
const modi = () => p.evaluate(() => [document.documentElement.dataset.tema, document.documentElement.dataset.daltonici]);
controlla((await modi()).join() === 'scuro,si', 'scuro e daltonici insieme');

const prima = await p.evaluate(() => JSON.stringify(window.g.vista().stato));
await p.getByRole('button', { name: 'Esci' }).click();
controlla(await finestra().locator('textarea[name="osservazioni"]').count() === 1, 'uscendo c’è il modulo');
await finestra().locator('textarea[name="osservazioni"]').fill('Esco a metà.');
await scatta('uscita');
await finestra().getByRole('button', { name: 'Salva ed esci' }).click();
await p.getByRole('button', { name: 'Partite salvate' }).waitFor();
await p.reload();
controlla((await modi()).join() === 'scuro,si', 'i modi restano dopo il ricarico');
await p.getByRole('button', { name: 'Partite salvate' }).click();
await p.locator('.g-salvata').first().waitFor();
await scatta('salvate');
controlla(await p.locator('.g-salvata').count() === 1 && /in corso/.test(await p.locator('.g-salvata').first().textContent()), 'la partita lasciata è tra le salvate, in corso');
await p.getByRole('button', { name: 'Riprendi' }).first().click();
await p.locator('.g-tavolo').waitFor();
await p.waitForTimeout(500);
controlla(await p.evaluate(() => JSON.stringify(window.g.vista().stato)) === prima, 'riprendendo si trova la stessa situazione');
const salvata = readdirSync(dir).filter((f) => f.startsWith('partita-')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))[0];
controlla(salvata.moduli.some((m) => m.osservazioni === 'Esco a metà.'), 'le note di chi esce restano nella partita');

controlla(errori.length === 0, 'nessun errore');
if (errori.length) console.log(errori.slice(0, 8).join('\n'));
console.log(`${controlli.filter(Boolean).length}/${controlli.length} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(controlli.every(Boolean) ? 0 : 1);
