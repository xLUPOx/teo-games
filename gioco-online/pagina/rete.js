// The line to the server: a WebSocket, or plain requests where it cannot pass (some networks and tunnels).
// It reconnects by itself. A line can also die without closing (a phone that changes network), so the program is asked
// for a sign of life and a line that gives none is dropped. What is asked while the line is down waits, and goes when
// the page has taken its place again (`riprendi`).
const SALUTI = ['ciao', 'entra'];     // these go as soon as the line is open; the page says them again each time
const BATTITO = 5000, SILENZIO = 12000;

export function connetti({ suMessaggio, suStato }) {
  let ws = null, sid = null, http = false, chiuso = false, ripresa = false, wsMai = false;
  let tentativi = 0, wsFallite = 0, coda = [], invio = Promise.resolve(), chiesto = 0, riprova = null;
  let butta = () => {};     // drops the line in use, without waiting for it to close
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';

  const pronta = () => (http ? !!sid : ws?.readyState === 1);
  function arriva(m) { chiesto = 0; if (m.t !== 'pong') suMessaggio(m); }
  function aperta() { tentativi = 0; chiesto = 0; suStato('aperta'); }
  // a line has just died, or could not be opened: say so, and try again a moment later
  function persa() {
    if (chiuso) return;
    ripresa = false; chiesto = 0;
    invio = Promise.resolve();        // what is sent next does not wait behind the requests of the dead line
    coda = coda.filter((m) => !SALUTI.includes(m.t));
    suStato('persa');
    tentativi++;
    clearTimeout(riprova);
    riprova = setTimeout(apri, Math.min(5000, 250 * 2 ** tentativi));
  }
  // two WebSockets failed in a row: plain requests. If those fail too the program is probably off, and both are tried
  function apri() { riprova = null; if (wsFallite >= 2) apriHttp(); else apriWs(); }

  function apriWs() {
    http = false;
    const s = new WebSocket(url);
    let aperto = false;
    ws = s;
    const finita = () => {
      clearTimeout(scaduto);
      s.onopen = s.onmessage = s.onclose = null;
      ws = null;
      if (!aperto) wsFallite++;
      persa();
    };
    butta = () => { try { s.close(); } catch { /* already gone */ } if (ws === s) finita(); };
    const scaduto = setTimeout(() => { if (!aperto && ws === s) butta(); }, 6000);
    s.onopen = () => { aperto = true; wsMai = true; wsFallite = 0; clearTimeout(scaduto); aperta(); };
    s.onmessage = (e) => arriva(JSON.parse(e.data));
    s.onclose = finita;
  }
  async function apriHttp() {
    http = true;
    try {
      const r = await fetch('/api/apri', { method: 'POST', signal: AbortSignal.timeout(8000) });
      const mio = (await r.json()).sid;
      if (chiuso) return;
      sid = mio;
      if (wsMai) wsFallite = 0;       // WebSockets worked here before: they are tried first the next time
      butta = () => { if (sid === mio) { sid = null; persa(); } };
      aperta();
      ricevi(mio);
    } catch { wsFallite = 0; persa(); }
  }
  async function ricevi(mio) {
    while (!chiuso && sid === mio) {
      try {
        const r = await fetch('/api/ricevi?sid=' + mio, { signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw new Error(String(r.status));
        const { messaggi } = await r.json();
        if (sid === mio) messaggi.forEach(arriva);
      } catch { if (sid === mio) butta(); return; }
    }
  }
  function spedisci(m) {
    if (!http) return ws.send(JSON.stringify(m));
    const mio = sid;
    invio = invio.then(async () => {
      const r = await fetch('/api/invia?sid=' + mio, { method: 'POST', body: JSON.stringify(m), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(String(r.status));
    }).catch(() => { if (sid === mio) butta(); });
  }

  // is the line still there? a ping that gets no answer in time means it is not
  const polso = setInterval(() => {
    if (!pronta()) return;
    if (chiesto && Date.now() - chiesto > SILENZIO) return butta();
    if (!chiesto) { chiesto = Date.now(); spedisci({ t: 'ping' }); }
  }, BATTITO);
  // back on the page, or back online: find out at once
  const sveglia = () => {
    if (chiuso) return;
    if (pronta()) { chiesto = Date.now() - SILENZIO + 4000; spedisci({ t: 'ping' }); }
    else if (riprova) { clearTimeout(riprova); tentativi = 0; apri(); }
  };
  const tornato = () => { if (!document.hidden) sveglia(); };
  addEventListener('online', sveglia);
  document.addEventListener('visibilitychange', tornato);

  apri();
  return {
    manda(m) { if (pronta() && (ripresa || SALUTI.includes(m.t))) spedisci(m); else coda.push(m); },
    /** The page is back in its place: what waited for the line goes now. */
    riprendi() { ripresa = true; while (coda.length && pronta()) spedisci(coda.shift()); },
    scarica: (codice, che) => `/scarica?c=${encodeURIComponent(codice)}${che ? '&che=' + che : ''}`,
    /** The record of a finished game, to go through it again. */
    async registro(codice) {
      const r = await fetch(`/scarica?c=${encodeURIComponent(codice)}`, { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok) throw new Error(d.errore ?? `la partita non si apre (${r.status})`);
      return d;
    },
    /** A text made here (a report), saved as a file. */
    salvaFile(nome, testo) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([testo], { type: 'text/plain;charset=utf-8' }));
      a.download = nome;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
    chiudi() {
      chiuso = true;
      clearInterval(polso); clearTimeout(riprova);
      removeEventListener('online', sveglia); document.removeEventListener('visibilitychange', tornato);
      ws?.close(); sid = null;
    },
  };
}
