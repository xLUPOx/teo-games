// The line to the server: a WebSocket, or plain requests where it cannot pass (some networks and tunnels).
// It reconnects by itself; the app re-enters the game when the line comes back.
export function connetti({ suMessaggio, suStato }) {
  let ws = null, chiuso = false, tentativi = 0, coda = [], http = false, sid = null, invio = Promise.resolve();
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';

  function apriWs() {
    let aperto = false;
    ws = new WebSocket(url);
    const scaduto = setTimeout(() => { if (!aperto) ws.close(); }, 6000);
    ws.onopen = () => { aperto = true; clearTimeout(scaduto); tentativi = 0; suStato('aperta'); svuota(); };
    ws.onmessage = (e) => suMessaggio(JSON.parse(e.data));
    ws.onclose = () => {
      clearTimeout(scaduto);
      if (chiuso) return;
      if (aperto) coda = [];
      suStato('persa');
      tentativi++;
      if (!aperto && tentativi >= 2) { http = true; apriHttp(); return; }
      setTimeout(apriWs, Math.min(5000, 250 * 2 ** tentativi));
    };
  }
  async function apriHttp() {
    try {
      const r = await fetch('/api/apri', { method: 'POST' });
      sid = (await r.json()).sid;
      suStato('aperta'); svuota(); ricevi(sid);
    } catch { setTimeout(apriHttp, 3000); }
  }
  async function ricevi(mio) {
    while (!chiuso && sid === mio) {
      try {
        const r = await fetch('/api/ricevi?sid=' + mio);
        if (r.status === 410) { sid = null; coda = []; suStato('persa'); apriHttp(); return; }
        const { messaggi } = await r.json();
        messaggi.forEach(suMessaggio);
      } catch { suStato('persa'); await new Promise((ok) => setTimeout(ok, 1500)); }
    }
  }
  const pronta = () => (http ? !!sid : ws?.readyState === 1);
  function spedisci(m) {
    if (!http) return ws.send(JSON.stringify(m));
    invio = invio.then(() => fetch('/api/invia?sid=' + sid, { method: 'POST', body: JSON.stringify(m) })).catch(() => {});
  }
  function svuota() { while (coda.length && pronta()) spedisci(coda.shift()); }

  apriWs();
  return {
    manda(m) { if (pronta()) spedisci(m); else coda.push(m); },
    scarica: (codice, che) => `/scarica?c=${encodeURIComponent(codice)}${che ? '&che=' + che : ''}`,
    chiudi() { chiuso = true; ws?.close(); sid = null; },
  };
}
