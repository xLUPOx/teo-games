// A make-believe user of the server for the tests: speaks WebSocket like the page does and plays valid moves at random.
import WebSocket from 'ws';

export class Finto {
  constructor(porta) { this.porta = porta; this.vista = null; this.statici = null; this.errori = []; this.messaggi = []; this.attese = []; this.ascolta = null; }
  apri() {
    return new Promise((ok, no) => {
      this.ws = new WebSocket(`ws://localhost:${this.porta}/ws`);
      this.ws.on('open', ok);
      this.ws.on('error', no);
      this.ws.on('message', (t) => {
        const m = JSON.parse(t);
        this.messaggi.push(m.t);
        this.ascolta?.(m, String(t));
        if (m.t === 'vista') this.vista = m;
        else if (m.t === 'statici') this.statici = m;
        else if (m.t === 'errore') this.errori.push(m.testo);
        for (const a of this.attese.splice(0)) if (!a.se(m)) this.attese.push(a); else a.ok(m);
      });
    });
  }
  aspetta(se, ms = 5000) {
    return new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('nessuna risposta dal server')), ms);
      this.attese.push({ se, ok: (m) => { clearTimeout(t); ok(m); } });
    });
  }
  manda(m) { this.ws.send(JSON.stringify(m)); }
  /** Sends a request and waits until the server has dealt with it; returns the last answer that is not a view. */
  async chiedi(m) {
    const n = (this.n = (this.n ?? 0) + 1);
    let risposta = null;
    const prima = this.ascolta;
    this.ascolta = (r, t) => { if (r.t === 'errore' || r.t === 'creata' || r.t === 'ciao') risposta = r; prima?.(r, t); };
    const p = this.aspetta((r) => r.t === 'fatto' && r.n === n);
    this.manda({ ...m, n });
    await p;
    this.ascolta = prima;
    return risposta ?? { t: 'fatto' };
  }
  chiudi() { this.ws.close(); }
}

/** What this user would click now, chosen at random among the valid things; null if nothing is asked of them. */
export function mossaACaso(v, statici, ruolo, r) {
  const scegli = (a) => a[Math.floor(r() * a.length)];
  if (v.fase === 'preparazione') return v.domanda?.chi === ruolo ? { t: 'prep', valore: scegli(v.domanda.opzioni) } : null;
  if (v.fase !== 'gioco' && !(v.fase === 'fine' && v.tiro)) return null;
  if (v.tiro) return v.tiro.chi === ruolo ? { t: 'tira' } : null;
  if (v.dadoCoperto[ruolo]) return { t: 'fato' };
  if (v.domanda) return v.domanda.chi === ruolo ? { t: 'scelta', valore: scegli(v.domanda.opzioni) } : null;
  const o = v.opzioni;
  if (!o) return null;
  if (o.fase === 'puntata') return { t: 'punta', carta: o.obbligata ?? scegli(o.carte) };
  if (o.fase !== 'turno') return null;
  if (!o.opz.length || r() < 0.08) return { t: 'fine-turno' };
  // attacks and control first, so that a game ends in a reasonable time
  const forti = o.opz.filter((x) => x.colpi || x.nome === 'Control');
  const x = forti.length && r() < 0.7 ? scegli(forti) : scegli(o.opz);
  const m = { t: 'mossa', i: x.i };
  if (x.reclute) {
    const libere = x.reclute.carte.flatMap(([k, n]) => Array(n).fill(k));
    m.reclute = [];
    while (m.reclute.length < x.reclute.max && libere.length) m.reclute.push(libere.splice(Math.floor(r() * libere.length), 1)[0]);
  }
  if (x.vie && r() < 0.5) m.via = scegli(x.vie).via;
  return m;
}

export const generatore = (seme) => () => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
