// The game with no program running: what server.mjs does, done inside the page, for a game against the bot.
// Same messages as the server, so the rest of the page is the same. Games are saved in this browser at every step.
import { caricaMotore } from './motore.js';
import { Partita, VERSIONE, NOME_GIOCO, PRONTI, SIGLE, NOMI_FAZIONI } from './partite.js';
import { racconto } from './racconto.js';
import { riassunto } from './rivista.js';
import { finestra, da } from './finestre.js';

// ---------------------------------------------------------------- the saved games
const INDICE = 'u40k-partite', voce = (id) => 'u40k-partita-' + id;
const memoria = new Map();      // what this page has open, also when the browser gives no storage
const leggi = (k) => { if (memoria.has(k)) return memoria.get(k); try { return localStorage.getItem(k); } catch { return null; } };
const elenco = () => { try { return JSON.parse(leggi(INDICE)) ?? []; } catch { return []; } };
const finita = (id) => { try { return JSON.parse(leggi(voce(id))).fase === 'fine'; } catch { return true; } };
function salva(d) {
  const testo = JSON.stringify(d), indice = elenco();
  if (!indice.includes(d.id)) indice.unshift(d.id);
  memoria.set(voce(d.id), testo);
  for (;;) {
    memoria.set(INDICE, JSON.stringify(indice));
    try { localStorage.setItem(voce(d.id), testo); localStorage.setItem(INDICE, JSON.stringify(indice)); return; } catch {
      // the browser is full: the oldest finished game goes, or the game stays only in this page
      const vecchia = indice.findLast((id) => id !== d.id && finita(id));
      if (!vecchia) return;
      indice.splice(indice.indexOf(vecchia), 1);
      memoria.delete(voce(vecchia));
      try { localStorage.removeItem(voce(vecchia)); } catch { return; }
    }
  }
}
const nuovoId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, '0')).join('');

// ---------------------------------------------------------------- the record and the story of a finished game
let scaricatore = null;         // the artifact's own "save this file" prompt, when the page has it
window.claude?.use?.('downloads').then((d) => { scaricatore = d; }).catch(() => {});
async function offri(id, che) {
  let d;
  try { d = JSON.parse(leggi(voce(id))); } catch { return; }
  if (!d || d.fase !== 'fine') return;
  salvaTesto(`undaunted40k-s${d.scenario}-${d.creata.slice(0, 10)}-${d.id}.${che ? 'txt' : 'json'}`,
    che ? racconto(d) : JSON.stringify(d, null, 1), che ? 'Racconto della partita' : 'Partita (JSON)');
}
async function salvaTesto(nome, testo, titolo) {
  if (scaricatore) {
    try { await scaricatore.save({ filename: nome, data: testo }); return; } catch (e) { if (e?.code === 'declined') return; }
  }
  // no way to save a file from here: the text, to copy
  const box = da('<div><p class="g-tenue"></p><textarea class="g-campo g-copia" readonly rows="12" style="width:100%"></textarea><p><button class="g-bottone g-bottone-3">Copia</button></p></div>');
  box.querySelector('p').textContent = `Copia il testo e salvalo come ${nome}.`;
  const area = box.querySelector('textarea'), b = box.querySelector('button');
  area.value = testo;
  b.onclick = async () => { try { await navigator.clipboard.writeText(testo); b.textContent = 'Copiato ✓'; } catch { area.select(); b.textContent = 'Selezionato'; } };
  finestra(titolo, box);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#scarica/"]');
  if (!a) return;
  e.preventDefault();
  const [, id, che] = a.getAttribute('href').split('/');
  offri(id, che);
}, true);

// ---------------------------------------------------------------- the line
export function connetti({ suMessaggio, suStato }) {
  let wasm = null, mazzi = '', p = null, ruolo = null, nome = '', statici = '', timer = null, chiuso = false;
  // messages reach the page in the order they were written, like on a real line (timers alone would not keep it)
  const uscita = [];
  const consegna = () => { while (uscita.length) { const o = uscita.shift(); if (!chiuso) try { suMessaggio(JSON.parse(o)); } catch (e) { console.error(e); } } };
  const invia = (o) => { if (uscita.push(JSON.stringify(o)) === 1) setTimeout(consegna, 0); };
  const ferma = () => { clearTimeout(timer); timer = null; };

  function manda() {
    const st = p.statici();
    const segno = st ? `${p.d.seme}|${p.d.posti.map((x) => x.fazione)}` : '';
    if (st && statici !== segno) { invia({ t: 'statici', ...st }); statici = segno; }
    invia({ t: 'vista', ...p.vista(ruolo) });
  }
  // the same game open in another tab: the one that moved last is right. Before doing anything, and when told of a
  // change, this tab takes the saved game if it is further on than its own
  function salvataAltrove() {
    try { const d = JSON.parse(localStorage.getItem(voce(p.dati().id))); return (d?.passo ?? 0) > (p.dati().passo ?? 0) ? d : null; } catch { return null; }
  }
  async function pari() {
    const d = p && ruolo !== null && salvataAltrove();
    if (!d) return false;
    const nuova = new Partita(await caricaMotore(wasm), mazzi, d);
    ferma();
    p = nuova;
    nome = p.entra(ruolo, nome);
    return true;
  }
  const allinea = () => { coda = coda.then(async () => { if (await pari()) { manda(); muovi(); } }).catch((e) => console.error(e)); };

  // the bot thinks in a second thread, so that the page stays quick to the touch (on a phone the hard level can take a
  // second). Where a page may not start one, or it fails, the bot thinks here, as the server does
  let aiuto = null, attesa = null, richieste = 0;     // the thread, and the answer it owes
  const senzaAiuto = () => { try { aiuto?.terminate(); } catch { /* already gone */ } aiuto = false; attesa?.risposta({}); };
  function conAiuto() {
    if (aiuto !== null) return !!aiuto;
    try {
      aiuto = new Worker(new URL('./bot-lavoratore.js', import.meta.url), { type: 'module' });
      aiuto.onmessage = (e) => { if (e.data.errore) console.warn(e.data.errore); if (attesa && e.data.n === attesa.n) attesa.risposta(e.data); };
      aiuto.onerror = (e) => { e.preventDefault?.(); senzaAiuto(); };
      aiuto.postMessage({ modulo: wasm, mazzi });
    } catch { aiuto = false; }
    return !!aiuto;
  }
  function chiedi(partita, lato) {
    const d = partita.dati(), f = d.posti.map((x) => SIGLE.indexOf(x.fazione));
    return new Promise((ok) => {
      const n = ++richieste, scade = setTimeout(senzaAiuto, 30000);
      attesa = { n, risposta: (r) => { clearTimeout(scade); attesa = null; ok(r.mossa ?? null); } };
      aiuto.postMessage({ n, lato, livello: d.livello ?? 1, gioco: { seme: d.seme, mappa: d.mappa, f0: f[0], f1: f[1], umani: partita.umani(), risposte: d.risposte, comandi: d.comandi } });
    });
  }
  // The answer holds if the game is the same and nothing was played meanwhile; the other player's offer for
  // initiative does not change the bot's, which does not see it
  async function pensaFuori(q) {
    const partita = p, prima = partita.dati().comandi.length, come = JSON.stringify(partita.dati().comandi);
    const mossa = await chiedi(partita, q.lato);
    if (chiuso) return;
    if (p !== partita || document.hidden) return muovi();
    if (salvataAltrove()) return allinea();
    const ora = p.passoBot(), fatte = p.dati().comandi;
    const vale = ora?.tipo === q.tipo && ora.lato === q.lato && JSON.stringify(fatte.slice(0, prima)) === come && fatte.slice(prima).every((c) => q.tipo === 'punta' && c.lato !== q.lato);
    if (!vale) return muovi();
    if (!mossa) senzaAiuto();
    esegui(ora, mossa);
  }
  function esegui(q, mossa) {
    try { q.fai(mossa); } catch (e) { console.error(e); return invia({ t: 'errore', testo: 'Il bot si è fermato: ' + e.message }); }
    dopo();
  }

  function muovi() {
    // the bot plays only while its page is in view: nothing happens behind the player's back
    if (timer || attesa || !p || document.hidden) return;
    const passo = p.passoBot();
    if (!passo) return;
    timer = setTimeout(() => {
      timer = null;
      if (p && salvataAltrove()) return allinea();
      const q = document.hidden ? null : p?.passoBot();
      if (!q) return;
      if (q.lato !== undefined && conAiuto()) return pensaFuori(q);
      esegui(q, null);
    }, p.ritardo(passo));
  }
  function dopo() { salva(p.dati()); manda(); muovi(); }

  async function gestisci(m) {
    if (m.t === 'ciao') return invia({ t: 'ciao', nome: NOME_GIOCO, versione: VERSIONE, ospite: true, soloBot: true, pronti: PRONTI, fazioni: SIGLE.map((s) => ({ sigla: s, nome: NOMI_FAZIONI[s] })), indirizzi: [] });
    if (m.t === 'crea') {
      const id = nuovoId();
      let nuova;
      try { nuova = Partita.nuova(await caricaMotore(wasm), mazzi, { ...m, contro: 'bot' }, id); } catch (e) { return invia({ t: 'errore', testo: e.message }); }
      ferma();
      p = nuova; ruolo = null;
      salva(p.dati());
      return invia({ t: 'creata', codice: id, inviti: null });
    }
    if (m.t === 'entra') {
      if (!p || p.dati().id !== m.codice) {
        const testo = leggi(voce(String(m.codice)));
        if (!testo) return invia({ t: 'errore', testo: 'Questa partita non è più salvata in questo browser.', fatale: true });
        ferma();
        try { p = new Partita(await caricaMotore(wasm), mazzi, JSON.parse(testo)); } catch (e) { p = null; console.error(e); return invia({ t: 'errore', testo: 'La partita salvata non si apre: ' + e.message, fatale: true }); }
        ruolo = null;
      } else await pari();
      if (ruolo !== null) p.lascia(ruolo, nome);
      ruolo = p.dati().ospite;
      nome = p.entra(ruolo, m.nome);
      statici = '';
      invia({ t: 'entrato', ruolo, nome, codice: m.codice, inviti: null, ospite: true });
      return dopo();
    }
    if (m.t === 'elenco') {
      const voci = elenco().flatMap((id) => {
        try { const d = JSON.parse(leggi(voce(id))); return [{ scenario: d.scenario, fase: d.fase, contro: d.contro, livello: d.livello, ospite: d.ospite, creata: d.creata, posti: d.posti.map((x) => ({ nome: x.nome, fazione: x.fazione })), round: d.registro.at(-1)?.r ?? 0, riassunto: riassunto(d), moduli: d.moduli ?? [], codice: d.id, inviti: null }]; } catch { return []; }
      });
      return invia({ t: 'elenco', partite: voci.sort((a, b) => b.creata.localeCompare(a.creata)) });
    }
    if (m.t === 'esci') { ferma(); if (p && ruolo !== null) p.lascia(ruolo, nome); p = null; ruolo = null; return; }
    if (m.t === 'ping') return invia({ t: 'pong' });
    if (!p || ruolo === null) return invia({ t: 'errore', testo: 'Prima entra in una partita.' });
    await pari();
    let r;
    try { r = p.comando(ruolo, m); } catch (e) { console.error(e); r = { errore: 'Errore del gioco: ' + e.message }; }
    if (r?.errore) { invia({ t: 'errore', testo: r.errore, su: m.t, vecchia: r.vecchia }); return manda(); }
    dopo();
  }

  const altraScheda = (e) => { if (!e.key) return; memoria.delete(e.key); allinea(); };
  addEventListener('storage', altraScheda);
  const inVista = () => { if (!document.hidden) muovi(); };
  document.addEventListener('visibilitychange', inVista);

  // the engine and the decks are files of the page
  const file = async (f) => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  let coda = (async () => {
    const [codice, a, b] = await Promise.all([file('./motore.wasm').then((r) => r.arrayBuffer()), file('./mazzi_approvati.txt').then((r) => r.text()), file('./correzioni_dalle_carte.txt').then((r) => r.text())]);
    wasm = await WebAssembly.compile(codice);
    mazzi = a + '\n' + b;
    suStato('aperta');
  })().catch((e) => { console.error(e); invia({ t: 'errore', testo: 'Il motore del gioco non si carica: ' + e.message }); });

  return {
    manda(m) {
      const copia = JSON.parse(JSON.stringify(m));
      coda = coda.then(() => gestisci(copia)).then(() => { if (Number.isInteger(copia.n)) invia({ t: 'fatto', n: copia.n }); }).catch((e) => { console.error(e); invia({ t: 'errore', testo: 'Errore del gioco: ' + e.message }); });
    },
    scarica: (codice, che) => `#scarica/${codice}/${che ?? ''}`,
    async registro(codice) {
      let d = null;
      try { d = JSON.parse(leggi(voce(codice))); } catch { /* unreadable */ }
      if (!d) throw new Error('Questa partita non è più salvata in questo browser.');
      if (d.fase !== 'fine') throw new Error('La partita si rivede quando è finita.');
      return d;
    },
    salvaFile: (nome, testo, titolo) => { salvaTesto(nome, testo, titolo); },
    riprendi() {},       // there is no line to lose: nothing ever waits
    chiudi() { chiuso = true; ferma(); if (aiuto) senzaAiuto(); removeEventListener('storage', altraScheda); document.removeEventListener('visibilitychange', inVista); },
  };
}
