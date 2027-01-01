// What somebody who has a link (or only the address) can and cannot do to the computer where the game runs: read
// files that are not the game's, stop the program with a broken message, create or list games without the key, or
// slip a piece of page into another player's screen through a name.
//   node prove/sicurezza.mjs
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo } from '../strumenti/pilota.mjs';

const SERVER = fileURLToPath(new URL('../server/server.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'sic-'));
const PORTA = 8300 + (process.pid % 600);
const base = `http://localhost:${PORTA}`;
const controlli = [];
const controlla = (ok, che) => { controlli.push(ok); if (!ok) console.log('NON PASSA:', che); };
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));

// the program runs on its own, as it does for the player: if a message stops it, this proof sees it
const avvia = () => {
  const s = spawn(process.execPath, [SERVER, '--porta', String(PORTA), '--salvataggi', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  s.uscita = '';
  s.stdout.on('data', (d) => s.uscita += d);
  s.stderr.on('data', (d) => s.uscita += d);
  return s;
};
const server = avvia();
for (let i = 0; i < 100 && !server.uscita.includes('chiave='); i++) await pausa(50);
const chiave = readFileSync(join(dir, 'chiave-ospite.txt'), 'utf8').trim();
const acceso = () => server.exitCode === null;

// ---------------------------------------------------------------- only the files of the game leave the computer
const chiedi = (path) => new Promise((ok) => { const r = request({ host: '127.0.0.1', port: PORTA, path }, (res) => { let b = ''; res.on('data', (d) => b += d); res.on('end', () => ok([res.statusCode, b])); }); r.on('error', (e) => ok([0, e.message])); r.end(); });
const vietati = ['/../server/server.mjs', '/%2e%2e/server/server.mjs', '/..%2fserver%2fserver.mjs', '/..%5cserver%5cserver.mjs', '/%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd', '//etc/passwd', '/motore/..%2fserver%2fserver.mjs', '/motore/api.cpp', '/font/..%2f..%2f..%2fpackage.json', '/package.json', '/server/salvataggi/chiave-ospite.txt', '/..%2fserver%2fsalvataggi%2fchiave-ospite.txt', '/%00', '/%zz',
  '/comune/server.mjs', '/comune/racconto.mjs', '/comune/tunnel.mjs', '/comune/..%2fserver%2fserver.mjs', '/comune/..%2f..%2fpackage.json', '/comune/%2e%2e/server/server.mjs', '/comune/', '/comune/partite.mjs/..%2fserver.mjs', '/comune/rivista.mjs%2f..%2fserver.mjs'];
for (const p of vietati) {
  const [stato] = await chiedi(p);
  controlla(stato !== 200, `la richiesta ${p} non consegna niente (risposta ${stato})`);
}
controlla((await chiedi('/'))[0] === 200, 'la pagina del gioco invece si apre');
// the two parts of the program that the page needs to go through a finished game, and no other
for (const p of ['/comune/rivista.mjs', '/comune/partite.mjs']) controlla((await chiedi(p))[0] === 200, `${p} si apre`);

// ---------------------------------------------------------------- a broken message does not stop the program
const apri = () => new Promise((ok) => { const ws = new WebSocket(`ws://localhost:${PORTA}/ws`); ws.messaggi = []; ws.on('message', (m) => ws.messaggi.push(JSON.parse(m))); ws.on('error', () => {}); ws.on('open', () => ok(ws)); ws.on('close', () => ok(ws)); });
const rotti = {
  'un messaggio di 70 KB': (ws) => ws.send('x'.repeat(70000)),
  'un testo che non è UTF-8': (ws) => ws.send(Buffer.from([0xff, 0xfe, 0xfd]), { binary: false }),
  'un pacchetto scritto male': (ws) => ws._socket.write(Buffer.from([0xf1, 0x80, 0, 0, 0, 0])),
  'messaggi di forma strana': (ws) => { for (const m of ['{"t":"entra","codice":{"toString":1}}', 'null', '[1,2]', '{"t":{}}', 'non è json', '{"t":"tira"}']) ws.send(m); },
};
for (const [nome, manda] of Object.entries(rotti)) {
  const ws = await apri();
  if (acceso()) manda(ws);
  await pausa(400);
  controlla(acceso(), `dopo ${nome} il programma è ancora acceso`);
  ws.terminate();
}

if (!acceso()) { console.log(`${controlli.filter(Boolean).length}/${controlli.length} controlli di sicurezza: il programma è caduto, mi fermo qui`); process.exit(1); }

// ---------------------------------------------------------------- without the key nobody creates or lists games
const ws = await apri();
ws.send(JSON.stringify({ t: 'ciao', chiave: 'sbagliata' }));
ws.send(JSON.stringify({ t: 'crea', scenario: 1, fazione: 'SM', fazioneBot: 'NEC', contro: 'bot', lato: 0 }));
ws.send(JSON.stringify({ t: 'elenco' }));
await pausa(500);
controlla(ws.messaggi.some((m) => m.t === 'ciao' && m.ospite === false && m.indirizzi.length === 0), 'senza chiave non si è chi ha avviato, e non si vedono gli indirizzi del computer');
controlla(ws.messaggi.some((m) => m.t === 'errore') && !ws.messaggi.some((m) => m.t === 'creata' || m.t === 'elenco'), 'senza chiave non si creano né si elencano partite');
ws.terminate();

// ---------------------------------------------------------------- a second start says why it cannot
const secondo = avvia();
await new Promise((ok) => secondo.once('exit', ok));
controlla(secondo.uscita.includes('La porta è già occupata'), 'il secondo avvio dice che il gioco è già acceso');

// ---------------------------------------------------------------- names are shown as text, never as page
const browser = await apriBrowser();
const errori = [];
const nuova = async () => {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errori.push(e.message));
  return p;
};
const OSPITE = '<img src=x onerror=a=1>', AMICO = '<svg onload=window.b=1>', GUARDA = '<b id=zz>ciao</b>';
const host = await nuova();
await host.goto(`${base}/?chiave=${chiave}`);
await host.getByRole('button', { name: 'Nuova partita' }).click();
await host.locator('.g-scelta-b', { hasText: 'Un amico' }).click();
await host.getByLabel('Il tuo nome').fill(OSPITE);
await host.getByRole('button', { name: 'Crea la partita' }).click();
const campi = host.locator('.g-invito-riga input');
await campi.first().waitFor();
const [codAmico, codGuarda] = [await campi.nth(0).inputValue(), await campi.nth(1).inputValue()].map((u) => new URL(u).search);
const entra = async (codice, nome) => {
  const p = await nuova();
  await p.goto(base + '/' + codice);
  await p.getByLabel('Come ti chiami?').fill(nome);
  await p.getByRole('button', { name: 'Entra' }).click();
  return p;
};
const amico = await entra(codAmico, AMICO);
const guarda = await entra(codGuarda, GUARDA);
await host.getByRole('button', { name: 'Sono pronto' }).click();
await amico.getByRole('button', { name: 'Sono pronto' }).click();
for (let i = 0; i < 60 && !(await host.locator('.g-tavolo').count() && await amico.locator('.g-tavolo').count()); i++) {
  for (const p of [host, amico]) {
    const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
    if (await k.count()) await k.first().click().catch(() => {});
  }
  await pausa(150);
}
for (let i = 0; i < 16; i++) { for (const p of [host, amico]) await passo(p, i * 13 + 5); await pausa(120); }
const guardare = async (p, chi) => {
  const r = await p.evaluate(() => ({ eseguito: window.a !== undefined || window.b !== undefined, pezzi: document.querySelectorAll('img[src="x"], svg[onload], #zz').length, testo: document.body.textContent }));
  controlla(!r.eseguito && r.pezzi === 0, `${chi}: un nome non diventa un pezzo di pagina`);
  return r.testo;
};
const vistoHost = await guardare(host, 'chi ha creato'), vistoAmico = await guardare(amico, 'l’amico'), vistoGuarda = await guardare(guarda, 'chi guarda');
controlla(vistoHost.includes(AMICO) && vistoAmico.includes(OSPITE) && vistoGuarda.includes(OSPITE) && vistoGuarda.includes(AMICO), 'i nomi compaiono, scritti così come sono');
await host.goto(`${base}/`);
await host.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('ultima'); });
await host.goto(`${base}/`);
await host.getByRole('button', { name: 'Partite salvate' }).click();
await host.locator('.g-salvata').first().waitFor();
await guardare(host, 'le partite salvate');
controlla(errori.length === 0, `nessun errore nella pagina${errori.length ? ': ' + errori[0] : ''}`);
controlla(acceso(), 'alla fine il programma è ancora acceso');

await browser.close();
server.kill();
console.log(`${controlli.filter(Boolean).length}/${controlli.length} controlli di sicurezza`);
process.exit(controlli.every(Boolean) ? 0 : 1);
