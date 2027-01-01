// The one program of the online game: serves the page, speaks WebSocket (with a fallback to plain requests), runs one
// copy of the engine per game, plays the bot's steps and saves every game at every step.
//   node server/server.mjs [--porta 8340] [--salvataggi cartella] [--pubblico] [--apri]
//   --pubblico  opens a temporary public link for a friend who is far away
//   --apri      opens the game in the browser of this computer
// Unofficial pitch prototype.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, readdirSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, normalize, sep, extname, resolve } from 'node:path';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { caricaMotore } from '../motore/motore.mjs';
import { Partita, VERSIONE, NOME_GIOCO, PRONTI, SIGLE, NOMI_FAZIONI, MAPPA_DI_SCENARIO } from './partite.mjs';
import { racconto } from './racconto.mjs';
import { riassunto } from './rivista.mjs';
import { apriTunnel } from './tunnel.mjs';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const TIPI = { '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const DEL_MOTORE = ['motore.mjs', 'motore.wasm', 'mazzi_approvati.txt', 'correzioni_dalle_carte.txt'];
const COMUNI = ['partite.mjs', 'rivista.mjs'];     // of the program, used by the page too: to go through a finished game

export async function avvia({ porta = 8340, salvataggi = join(RADICE, 'server', 'salvataggi'), silenzioso = false, seme = null } = {}) {
  mkdirSync(salvataggi, { recursive: true });
  const wasm = await WebAssembly.compile(readFileSync(join(RADICE, 'motore', 'motore.wasm')));
  const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(join(RADICE, 'motore', f), 'utf8')).join('\n');

  // the key that lets its holder create games and see the saved ones: it stays on this computer
  const fileChiave = join(salvataggi, 'chiave-ospite.txt');
  if (!existsSync(fileChiave)) writeFileSync(fileChiave, randomBytes(9).toString('base64url'));
  const chiave = readFileSync(fileChiave, 'utf8').trim();

  const aperte = new Map();    // id -> {p, clienti:Set, timer}
  const codici = new Map();    // code -> {id, ruolo}
  const linee = new Set();     // every open connection
  const fileDi = (id) => join(salvataggi, `partita-${id}.json`);
  for (const f of readdirSync(salvataggi)) {
    if (!/^partita-[\w-]+\.json$/.test(f)) continue;
    try { const d = JSON.parse(readFileSync(join(salvataggi, f), 'utf8')); for (const [ruolo, c] of Object.entries(d.codici)) codici.set(c, { id: d.id, ruolo: ruolo === 's' ? 's' : Number(ruolo) }); } catch (e) { console.error('salvataggio illeggibile:', f, e.message); }
  }

  const salva = (g) => { const d = g.p.dati(), t = fileDi(d.id) + '.tmp'; writeFileSync(t, JSON.stringify(d)); renameSync(t, fileDi(d.id)); };
  async function apri(id) {
    let g = aperte.get(id);
    if (g) return g.attesa ? g.attesa : g;
    g = { clienti: new Set(), timer: null };
    g.attesa = (async () => {
      const dati = JSON.parse(readFileSync(fileDi(id), 'utf8'));
      g.p = new Partita(await caricaMotore(wasm), mazzi, dati);
      g.attesa = null;
      return g;
    })();
    aperte.set(id, g);
    try { return await g.attesa; } catch (e) { aperte.delete(id); throw e; }
  }

  // ---------------------------------------------------------------- sending
  function manda(c, g) {
    const st = g.p.statici();
    const segno = st ? `${g.p.d.seme}|${g.p.d.posti.map((x) => x.fazione)}` : '';
    if (st && c.statici !== segno) { c.invia({ t: 'statici', ...st }); c.statici = segno; }
    c.invia({ t: 'vista', ...g.p.vista(c.ruolo) });
  }
  const trasmetti = (g) => { for (const c of g.clienti) manda(c, g); };
  // against the bot, nothing is played while the person is not there to see it
  const attende = (g) => g.p.d.contro === 'bot' && !g.p.presenti[g.p.d.ospite];
  function muovi(g) {
    if (g.timer || attende(g)) return;
    const passo = g.p.passoBot();
    if (!passo) return;
    g.timer = setTimeout(() => {
      g.timer = null;
      if (attende(g)) return;
      const q = g.p.passoBot();
      if (!q) return;
      try { q.fai(); } catch (e) { console.error(e); for (const c of g.clienti) c.invia({ t: 'errore', testo: 'Il bot si è fermato: ' + e.message }); return; }
      dopo(g);
    }, g.p.ritardo(passo));
  }
  function dopo(g) { salva(g); trasmetti(g); muovi(g); }

  // ---------------------------------------------------------------- receiving
  const indirizzi = () => Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${porta}`);
  let pubblico = null;     // the address of the tunnel, when there is one
  const recapiti = (c) => ({ indirizzi: c.ospite ? [...(pubblico ? [pubblico] : []), ...indirizzi()] : [], pubblico: c.ospite ? pubblico : null });

  const nuovoCodice = () => { let c; do c = randomBytes(7).toString('base64url'); while (codici.has(c)); return c; };
  const invitiDi = (d) => ({ amico: d.contro === 'amico' ? d.codici[1 - d.ospite] : null, guarda: d.codici.s });

  // one message at a time for each connection, in the order they came: opening a saved game takes a moment
  const inFila = (c, m) => (c.fila = (c.fila ?? Promise.resolve()).then(() => ricevi(c, m)).catch((e) => console.error(e)));

  // every request with a number is answered with { t: 'fatto', n } once it has been dealt with
  async function ricevi(c, m) {
    if (!m || typeof m.t !== 'string') return;
    await gestisci(c, m);
    if (Number.isInteger(m.n)) c.invia({ t: 'fatto', n: m.n });
  }
  async function gestisci(c, m) {
    if (m.t === 'ciao') {
      c.ospite = m.chiave === chiave;
      c.invia({ t: 'ciao', nome: NOME_GIOCO, versione: VERSIONE, ospite: c.ospite, pronti: PRONTI, fazioni: SIGLE.map((s) => ({ sigla: s, nome: NOMI_FAZIONI[s] })), ...recapiti(c) });
      return;
    }
    if (m.t === 'crea') {
      if (!c.ospite) return c.invia({ t: 'errore', testo: 'Solo chi ha avviato il programma può creare una partita: apri il link con la chiave stampato all’avvio.' });
      const id = randomBytes(6).toString('base64url');
      let p;
      try { p = Partita.nuova(await caricaMotore(wasm), mazzi, m, id, seme); } catch (e) { return c.invia({ t: 'errore', testo: e.message }); }
      p.dati().codici = { 0: nuovoCodice(), 1: null, s: null };
      codici.set(p.dati().codici[0], { id, ruolo: 0 });
      p.dati().codici[1] = nuovoCodice(); codici.set(p.dati().codici[1], { id, ruolo: 1 });
      p.dati().codici.s = nuovoCodice(); codici.set(p.dati().codici.s, { id, ruolo: 's' });
      const g = { p, clienti: new Set(), timer: null };
      aperte.set(id, g);
      salva(g);
      muovi(g);
      return c.invia({ t: 'creata', codice: p.dati().codici[p.dati().ospite], inviti: invitiDi(p.dati()) });
    }
    if (m.t === 'entra') {
      const dove = codici.get(String(m.codice));
      if (!dove) return c.invia({ t: 'errore', testo: 'Questo link non corrisponde a nessuna partita.', fatale: true });
      let g;
      try { g = await apri(dove.id); } catch (e) { console.error(e); return c.invia({ t: 'errore', testo: 'La partita salvata non si apre: ' + e.message, fatale: true }); }
      if (c.g) stacca(c);
      // the same window back after a dead line: its old connection goes, or it would count twice
      c.scheda = typeof m.scheda === 'string' ? m.scheda.slice(0, 40) : null;
      if (c.scheda) for (const x of [...g.clienti]) if (x.scheda === c.scheda) { stacca(x); x.chiudi?.(); }
      c.g = g; c.ruolo = dove.ruolo; c.statici = '';
      c.nome = g.p.entra(dove.ruolo, m.nome);
      g.clienti.add(c);
      const d = g.p.dati();
      c.invia({ t: 'entrato', ruolo: c.ruolo, nome: c.nome, codice: m.codice, inviti: c.ruolo === d.ospite ? invitiDi(d) : null, ospite: c.ruolo === d.ospite });
      salva(g); trasmetti(g); muovi(g);
      return;
    }
    if (m.t === 'elenco') {
      if (!c.ospite) return;
      const voci = [];
      for (const f of readdirSync(salvataggi)) {
        if (!/^partita-[\w-]+\.json$/.test(f)) continue;
        try {
          const d = JSON.parse(readFileSync(join(salvataggi, f), 'utf8'));
          voci.push({ scenario: d.scenario, fase: d.fase, contro: d.contro, livello: d.livello, ospite: d.ospite, creata: d.creata, posti: d.posti.map((x) => ({ nome: x.nome, fazione: x.fazione })), round: d.registro.at(-1)?.r ?? 0, riassunto: riassunto(d), moduli: d.moduli ?? [], codice: d.codici[d.ospite], inviti: invitiDi(d) });
        } catch { /* a broken file does not hide the others */ }
      }
      voci.sort((a, b) => b.creata.localeCompare(a.creata));
      return c.invia({ t: 'elenco', partite: voci });
    }
    if (m.t === 'esci') return stacca(c);
    if (m.t === 'ping') return c.invia({ t: 'pong' });
    if (!c.g) return c.invia({ t: 'errore', testo: 'Prima entra in una partita.' });
    let r;
    try { r = c.g.p.comando(c.ruolo, m); } catch (e) { console.error(e); r = { errore: 'Errore del gioco: ' + e.message }; }
    if (r?.errore) { c.invia({ t: 'errore', testo: r.errore, su: m.t, vecchia: r.vecchia }); return manda(c, c.g); }
    dopo(c.g);
  }
  function stacca(c) {
    const g = c.g;
    if (!g) return;
    g.clienti.delete(c); c.g = null;
    g.p.lascia(c.ruolo, c.nome);
    trasmetti(g);
  }

  // ---------------------------------------------------------------- HTTP: files, downloads, fallback without WebSocket
  const prive = new Map();     // fallback connections: sid -> {coda, attesa, visto, conn}
  setInterval(() => { for (const [sid, s] of prive) if (Date.now() - s.visto > 45000) { stacca(s.conn); linee.delete(s.conn); prive.delete(sid); } }, 10000).unref();
  const corpo = (req) => new Promise((ok, no) => { let b = ''; req.on('data', (d) => { b += d; if (b.length > 65536) { no(new Error('troppo grande')); req.destroy(); } }); req.on('end', () => ok(b)); req.on('error', no); });
  const json = (res, obj, stato = 200) => { res.writeHead(stato, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };

  function file(res, percorso, base) {
    const pieno = resolve(base, '.' + percorso);
    if (!pieno.startsWith(resolve(base) + sep) || !existsSync(pieno) || !statSync(pieno).isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('non trovato'); }
    res.writeHead(200, { 'content-type': TIPI[extname(pieno)] || 'application/octet-stream', 'cache-control': percorso.endsWith('.woff2') ? 'max-age=86400' : 'no-cache' });
    res.end(readFileSync(pieno));
  }

  async function richiesta(req, res) {
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname);
    if (p.startsWith('/api/')) {
      if (p === '/api/apri' && req.method === 'POST') {
        const sid = randomBytes(12).toString('base64url');
        const s = { coda: [], attesa: null, visto: Date.now() };
        s.conn = { g: null, invia: (o) => { s.coda.push(o); s.attesa?.(); }, chiudi: () => { linee.delete(s.conn); prive.delete(sid); } };
        prive.set(sid, s);
        linee.add(s.conn);
        return json(res, { sid });
      }
      const s = prive.get(u.searchParams.get('sid'));
      if (!s) return json(res, { errore: 'sessione scaduta' }, 410);
      s.visto = Date.now();
      if (p === '/api/invia' && req.method === 'POST') { let m; try { m = JSON.parse(await corpo(req)); } catch { return json(res, { errore: 'messaggio illeggibile' }, 400); } await inFila(s.conn, m); return json(res, { ok: true }); }
      if (p === '/api/ricevi') {
        s.attesa?.();       // an older request still waiting gives way
        if (!s.coda.length) await new Promise((ok) => {
          const fine = () => { clearTimeout(k); if (s.attesa === fine) s.attesa = null; ok(); };
          const k = setTimeout(fine, 20000);
          s.attesa = fine;
          res.on('close', fine);
        });
        s.visto = Date.now();
        if (res.destroyed) return;      // the request was given up: what is waiting stays for the next one
        return json(res, { messaggi: s.coda.splice(0) });
      }
      return json(res, { errore: 'richiesta sconosciuta' }, 404);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (p === '/scarica') {
      // the record and the story: only for a finished game, because they hold the hands
      const dove = codici.get(u.searchParams.get('c'));
      if (!dove) return json(res, { errore: 'partita sconosciuta' }, 404);
      const g = await apri(dove.id), d = g.p.dati();
      if (d.fase !== 'fine') return json(res, { errore: 'La partita si scarica quando è finita: prima conterrebbe le mani.' }, 403);
      const testo = u.searchParams.get('che') === 'racconto';
      const nome = `undaunted40k-s${d.scenario}-${d.creata.slice(0, 10)}-${d.id}.${testo ? 'txt' : 'json'}`;
      res.writeHead(200, { 'content-type': testo ? TIPI['.txt'] : TIPI['.json'], 'content-disposition': `attachment; filename="${nome}"` });
      return res.end(testo ? racconto(d) : JSON.stringify({ ...d, codici: undefined }, null, 1));
    }
    if (p === '/') p = '/index.html';
    if (p === '/stile') p = '/stile.html';
    if (p.startsWith('/font/')) return /^\/font\/(saira-stencil-one|zilla-slab)\/files\/[\w-]+\.woff2$/.test(p) ? file(res, p.slice(5), join(RADICE, 'node_modules', '@fontsource')) : file(res, '/-', RADICE);
    if (p.startsWith('/motore/')) return DEL_MOTORE.includes(p.slice(8)) ? file(res, p.slice(7), join(RADICE, 'motore')) : file(res, '/-', RADICE);
    if (p.startsWith('/comune/')) return COMUNI.includes(p.slice(8)) ? file(res, p.slice(7), join(RADICE, 'server')) : file(res, '/-', RADICE);
    return file(res, normalize(p), join(RADICE, 'pagina'));
  }

  const server = createServer((req, res) => { richiesta(req, res).catch((e) => { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }); });
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536 });
  // ws hands the errors of the web server on to itself: without a listener a busy port ended in a raw crash
  wss.on('error', () => {});
  wss.on('connection', (ws) => {
    const c = { g: null, invia: (o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }, chiudi: () => ws.terminate() };
    linee.add(c);
    // a broken or oversized message closes that one connection (without this listener it ended the whole program)
    ws.on('error', () => ws.terminate());
    ws.vivo = true;
    ws.on('pong', () => { ws.vivo = true; });
    ws.on('message', (dati) => { let m; try { m = JSON.parse(dati); } catch { return; } inFila(c, m); });
    ws.on('close', () => { linee.delete(c); stacca(c); });
  });
  const battito = setInterval(() => { for (const ws of wss.clients) { if (!ws.vivo) { ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 20000);
  battito.unref();

  await new Promise((ok, no) => { server.once('error', no); server.listen(porta, ok); });
  server.on('error', (e) => console.error(e));
  porta = server.address().port;
  const locale = `http://localhost:${porta}`;
  if (!silenzioso) console.log(`${NOME_GIOCO} è acceso.\n  Il tuo indirizzo (solo per te): ${locale}/?chiave=${chiave}`);
  return {
    porta, chiave, locale,
    indirizzi,
    // the public link is ready a moment after the start: whoever hosts is told, also in a page already open
    pubblico: (u) => { pubblico = u; for (const c of linee) if (c.ospite) c.invia({ t: 'indirizzi', ...recapiti(c) }); },
    chiudi: async () => { clearInterval(battito); for (const g of aperte.values()) clearTimeout(g.timer); for (const ws of wss.clients) ws.terminate(); await new Promise((ok) => server.close(ok)); server.closeAllConnections?.(); },
  };
}

// run directly
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
  const si = (n) => process.argv.includes('--' + n);
  // the browser of this computer: on Windows the empty quotes are the window title that `start` expects
  const apriBrowser = (u) => {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', u]] : process.platform === 'darwin' ? ['open', [u]] : ['xdg-open', [u]];
    const p = spawn(cmd, args, { stdio: 'ignore', detached: process.platform !== 'win32', windowsHide: true, windowsVerbatimArguments: process.platform === 'win32' });
    p.on('error', () => console.log('Apri tu il browser e incolla il tuo indirizzo.'));
    p.unref();
  };
  try {
    const S = await avvia({ porta: Number(arg('porta', 8340)), salvataggi: resolve(arg('salvataggi', join(RADICE, 'server', 'salvataggi'))) });
    const rete = S.indirizzi();
    if (rete.length) console.log(`  Per chi è sulla stessa rete Wi-Fi: ${rete[0]}`);
    if (si('pubblico')) {
      const t = await apriTunnel(S.locale);
      if (t) {
        S.pubblico(t.url);
        console.log(`  Link pubblico (anche da lontano): ${t.url}`);
        for (const segnale of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(segnale, () => { t.chiudi(); process.exit(0); });
        process.on('exit', () => t.chiudi());
      }
    }
    console.log('I link da mandare (amico e spettatori) sono nella partita, dopo «Nuova partita».\nPer spegnere chiudi questa finestra.');
    if (si('apri')) apriBrowser(`${S.locale}/?chiave=${S.chiave}`);
  } catch (e) {
    console.error(e.code === 'EADDRINUSE' ? 'La porta è già occupata: forse il gioco è già acceso.' : e);
    process.exit(1);
  }
}
