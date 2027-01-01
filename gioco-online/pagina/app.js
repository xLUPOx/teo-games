// The page: the line to the server, and which screen is shown (home, new game, waiting room, preparation, table, or a
// finished game gone through again).
import { connetti } from './rete.js';
import { carica } from './dati.js';
import { preparaCarte } from './carte.js';
import { preparaSegnalini } from './segnalini.js';
import { applicaModi, interruttori } from './modi.js';
import * as schermate from './schermate.js';
import { creaTavolo } from './tavolo.js';
import { apriDocumenti } from './documenti.js';
import { modulo, uscita } from './modulo.js';
import { da, testo, chiudi as chiudiFinestra } from './finestre.js';
import './clic.js';

applicaModi();
const radice = document.getElementById('g-radice');
const leggi = (k, dove = 'localStorage') => { try { return window[dove].getItem(k); } catch { return null; } };
const scrivi = (k, v, dove = 'localStorage') => { try { if (v === null) window[dove].removeItem(k); else window[dove].setItem(k, v); } catch { /* private window */ } };
const sessione = () => { try { return JSON.parse(leggi('sessione', 'sessionStorage')); } catch { return null; } };

const url = new URL(location.href);
if (url.searchParams.get('chiave')) {
  scrivi('chiave', url.searchParams.get('chiave'));
  url.searchParams.delete('chiave');
  history.replaceState(null, '', url.pathname + url.search);
}
const codiceLink = url.searchParams.get('c');
// the seats this browser has already taken: its own links open straight at the table
const miei = () => { try { return JSON.parse(leggi('codici')) ?? []; } catch { return []; } };
// this window, so that the program knows it again when it comes back after a dead line
const scheda = Math.random().toString(36).slice(2, 12);

let info = null, codice = null, ruolo = null, inviti = null, vista = null, statici = null, tavolo = null;
let dove = 'carica', partite = null, moduloInviato = false, nomeInPartita = '', documenti = null, avvisoLinea = null, timerPersa = null;
let rivisto = null, preparando = false, formFine = null;

const [scenari, mappe] = await Promise.all([carica('scenari'), carica('mappe')]);
await Promise.all([preparaCarte(), preparaSegnalini()]);

const rete = connetti({
  suMessaggio: ricevi,
  suStato: (s) => {
    if (s === 'aperta') { avvisoLinea?.remove(); avvisoLinea = null; clearTimeout(timerPersa); rete.manda({ t: 'ciao', chiave: leggi('chiave') ?? undefined }); }
    else if (!avvisoLinea) {
      avvisoLinea = da('<div class="g-linea" role="status">Connessione persa, riprovo…</div>');
      document.body.append(avvisoLinea);
      // a public link is new every time the program starts: after a while, say what to do
      if (location.protocol === 'https:') timerPersa = setTimeout(() => { if (avvisoLinea) avvisoLinea.textContent = 'Connessione persa, riprovo… Se chi ospita ha riavviato il programma, fatti mandare il link nuovo.'; }, 30000);
    }
  },
});

// ---------------------------------------------------------------- screens
function mostra(nome, elemento) {
  if (tavolo) { tavolo.distruggi(); tavolo = null; }
  rivisto?.chiudi(); rivisto = null;
  dove = nome;
  radice.replaceChildren(elemento);
  scrollTo(0, 0);
}
async function apriRegole(scheda = 'rulebook', azioni = null, fazioniDi = null) {
  documenti ??= { documenti: await carica('documenti'), scenari, mappe };
  const sigle = fazioniDi ?? (vista?.posti.every((p) => p.fazione) ? vista.posti.map((p) => p.fazione) : ['SM', 'NEC']);
  apriDocumenti(documenti, { scheda, azioni, sigle });
}
const comuni = () => ({
  scenari, mappe, fazioni: info.fazioni, pronti: info.pronti, nomeGioco: info.nome, ospite: info.ospite, nome: leggi('nome') ?? '',
  documenti: apriRegole, entra, vai, manda: (m) => rete.manda(m), scarica: (c, che) => rete.scarica(c, che),
  ricordaNome: (n) => scrivi('nome', n || null), indirizzi: info.indirizzi ?? [], soloBot: !!info.soloBot,
  rivedi, rapporto: rapportoDi, riepilogo: riepilogoDi, daFile,
});
function vai(nome) {
  if (nome === 'crea') mostra('crea', schermate.crea({ ...comuni(), crea: (imp) => { scrivi('nomeScelto', imp.nome || null, 'sessionStorage'); rete.manda({ t: 'crea', ...imp }); } }));
  else if (nome === 'salvate') { partite = null; mostra('salvate', schermate.salvate(comuni(), partite)); rete.manda({ t: 'elenco' }); }
  else mostra('home', schermate.home({ ...comuni(), ultima: leggi('ultima') }));
}

// ---------------------------------------------------------------- entering and leaving a game
function entra(c, nome) {
  if (nome) scrivi('nome', nome);
  const n = nome || sessione()?.nome || leggi('nome') || '';
  codice = c;
  scrivi('sessione', JSON.stringify({ codice: c, nome: n }), 'sessionStorage');
  rete.manda({ t: 'entra', codice: c, nome: n, scheda });
}
function lascia() {
  rete.manda({ t: 'esci' });
  codice = null; ruolo = null; vista = null; statici = null; inviti = null; moduloInviato = false;
  scrivi('sessione', null, 'sessionStorage');
  history.replaceState(null, '', location.pathname);
  chiudiFinestra();
  vai('home');
}
function esci() {
  if (vista && (vista.fase === 'gioco' || vista.fase === 'fine') && !moduloInviato) uscita(vista, ruolo, nomeInPartita, { manda: (m) => rete.manda(m), esci: lascia });
  else lascia();
}

// ---------------------------------------------------------------- the table
function nuovoTavolo(v, { giaFinita = false } = {}) {
  const scenario = scenari.find((s) => s.n === v.scenario);
  radice.replaceChildren();
  dove = 'tavolo';
  tavolo = creaTavolo(radice, { manda: (m) => rete.manda(m), ruolo, statici, scenario, documenti: apriRegole, finita: mostraFine, giaFinita });
  const bottone = (t, fai, classe = 'g-bottone-2') => { const b = da(`<button class="g-bottone g-bottone-piccolo ${classe}">${t}</button>`); b.onclick = fai; return b; };
  const lato = [bottone('Regolamento', () => apriRegole('rulebook'))];
  const finale = bottone('Risultato e modulo', () => mostraFine(vista), 'g-bottone g-acceso g-solo-fine');
  lato.push(finale);
  // who created the game keeps the links at hand: a spectator can be invited at any moment, also against the bot
  if (inviti) lato.push(bottone('Link', () => schermate.finestraLink(comuni(), inviti)));
  if (v.contro === 'bot' && ruolo !== 's') {
    const sel = da('<label class="g-velocita">Velocità bot <select class="g-campo"><option value="lento">lento</option><option value="normale">normale</option><option value="veloce">veloce</option><option value="subito">subito</option></select></label>');
    sel.querySelector('select').value = v.velocita;
    sel.querySelector('select').onchange = (e) => rete.manda({ t: 'velocita', v: e.target.value });
    lato.push(sel);
  }
  lato.push(interruttori(), bottone('Esci', esci));
  tavolo.bottoni(lato);
  moduloInviato = false;
}
const grazie = () => da('<p class="g-riquadro g-riquadro-verde">Grazie: le note sono salvate con la partita.</p>');
function mostraFine(v) {
  if (!v || v.fase !== 'fine') return;
  // what has been typed stays when the window is closed and opened again (for the report, or to go through the game)
  if (moduloInviato) formFine = null;
  else if (formFine?.dataset.partita !== v.id) {
    const form = modulo(v, ruolo, { invio: 'Salva le note', fatto: (valori) => { rete.manda({ t: 'modulo', nome: nomeInPartita, ...valori }); moduloInviato = true; formFine = null; form.replaceWith(grazie()); } });
    form.dataset.partita = v.id;
    formFine = form;
  }
  schermate.fine({ ...comuni(), codice }, v, formFine ?? grazie());
}

// ---------------------------------------------------------------- going through a finished game, and the numbers
const nomeScenario = (n) => scenari.find((s) => s.n === n)?.nome ?? '';
/** A record (by its game's code, or already read from a file) played through; says why when it cannot be. */
async function conPartita(fonte, fai) {
  if (preparando) return;
  preparando = true;
  const attesa = avvisa('Preparo la partita…', 60000);
  try {
    const dati = typeof fonte === 'string' ? await rete.registro(fonte) : fonte;
    const memoria = await import('./memoria.js');
    const r = await memoria.prepara(dati);
    fai(memoria, r);
  } catch (e) {
    console.warn(e);
    avvisa(e instanceof TypeError ? 'La partita non si apre: controlla la connessione e riprova.' : e.message, 8000);
  } finally { attesa.remove(); preparando = false; }
}
const datiRapporto = (r) => ({ nomeScenario: nomeScenario(r.dati.scenario), salva: rete.salvaFile });
function rivedi(fonte) {
  return conPartita(fonte, (memoria, r) => {
    const prima = dove, inviato = moduloInviato;
    chiudiFinestra();
    if (tavolo) { tavolo.distruggi(); tavolo = null; }
    rivisto?.chiudi();
    dove = 'rivista';
    radice.classList.remove('g-finita');
    // your own cards at the bottom, as while you played: the seat you had, or the one that is not the bot's
    const [a, b] = r.dati.posti;
    rivisto = memoria.schermo(radice, r, {
      sotto: prima === 'tavolo' && typeof vista?.ruolo === 'number' ? vista.ruolo : a.bot && !b.bot ? 1 : 0,
      scenario: scenari.find((s) => s.n === r.dati.scenario),
      documenti: (scheda, azioni) => apriRegole(scheda, azioni, r.dati.posti.map((p) => p.fazione)),
      apriRapporto: () => memoria.finestraRapporto(r, datiRapporto(r)),
      torna: () => { rivisto = null; tornaDa(prima, inviato); },
    });
  });
}
function tornaDa(prima, inviato) {
  chiudiFinestra();
  if (prima === 'tavolo' && codice && vista) {
    // back to the finished game that was open, with its end window, as before
    nuovoTavolo(vista, { giaFinita: true });
    moduloInviato = inviato;
    radice.classList.add('g-finita');
    tavolo.aggiorna(vista);
    mostraFine(vista);
  } else vai(prima === 'salvate' ? 'salvate' : 'home');
}
const rapportoDi = (fonte) => conPartita(fonte, (memoria, r) => memoria.finestraRapporto(r, { ...datiRapporto(r), rivedi: () => rivedi(r.dati) }));
async function riepilogoDi(partite) {
  const memoria = await import('./memoria.js');
  memoria.finestraRiepilogo(partite, { nomiScenari: Object.fromEntries(scenari.map((s) => [s.n, s.nome])), salva: rete.salvaFile });
}
async function daFile(file) {
  if (file.size > 3_000_000) return avvisa('Questo file è troppo grande per essere una partita.');
  let dati;
  try { dati = JSON.parse(await file.text()); } catch { return avvisa('Il file non si legge: non è una partita salvata.'); }
  return rivedi(dati);
}

// ---------------------------------------------------------------- messages
function avvisa(frase, quanto = 4500, classe = '') {
  const t = da(`<div class="g-toast ${classe}" role="status">${testo(frase)}</div>`);
  t.onclick = () => t.remove();
  document.body.append(t);
  setTimeout(() => t.remove(), quanto);
  return t;
}
// where the line opens: back to the game that was open, or the first screen
function saluto(m) {
  const primo = !info;
  info = m;
  document.title = m.nome;
  tavolo?.libera();
  if (codice) return entra(codice);
  // the line came back while a screen was being filled in: it stays as it is
  if (!primo) { if (dove === 'salvate') rete.manda({ t: 'elenco' }); return; }
  const s = sessione();
  if (codiceLink && s?.codice !== codiceLink) return miei().includes(codiceLink) ? entra(codiceLink) : mostra('invito', schermate.invito({ ...comuni(), codice: codiceLink }));
  if (s) return entra(s.codice);
  return vai('home');
}
// with a public link, starting the program again gives a new address: the friend needs the link again
function linkCambiato() {
  if (!info?.pubblico || !inviti?.amico || !codice) return;
  const chiave = 'link-' + codice, prima = leggi(chiave);
  scrivi(chiave, info.pubblico);
  if (prima && prima !== info.pubblico) avvisa('Il link per il tuo amico è cambiato: premi «Link» e rimandaglielo.', 15000, 'g-alto');
}
function ricevi(m) {
  if (m.t === 'ciao') { saluto(m); return rete.riprendi(); }
  if (m.t === 'indirizzi') {
    if (!info) return;
    info = { ...info, indirizzi: m.indirizzi, pubblico: m.pubblico };
    if (dove === 'attesa' && vista) mostra('attesa', schermate.attesa({ ...comuni(), codici: vista.ruolo === 's' ? null : inviti, esci: lascia }, vista));
    return linkCambiato();
  }
  if (m.t === 'creata') { inviti = m.inviti; return entra(m.codice, leggi('nomeScelto', 'sessionStorage') ?? undefined); }
  if (m.t === 'entrato') {
    ruolo = m.ruolo; nomeInPartita = m.nome; codice = m.codice;
    if (m.inviti) inviti = m.inviti;
    scrivi('ultima', m.codice);
    scrivi('codici', JSON.stringify([m.codice, ...miei().filter((x) => x !== m.codice)].slice(0, 30)));
    if (dove !== 'tavolo' && dove !== 'rivista') { moduloInviato = false; dove = 'entrato'; }
    return linkCambiato();
  }
  if (m.t === 'statici') { statici = { carte: m.carte, mappa: m.mappa }; return; }
  if (m.t === 'vista') {
    if (!codice) return;
    vista = m;
    if (dove === 'rivista') return;       // kept for when the replay is closed
    if (m.fase === 'attesa') return mostra('attesa', schermate.attesa({ ...comuni(), codici: m.ruolo === 's' ? null : inviti, esci: lascia }, m));
    if (m.fase === 'preparazione') return mostra('preparazione', schermate.preparazione(comuni(), m, statici));
    if (!tavolo) nuovoTavolo(m);
    radice.classList.toggle('g-finita', m.fase === 'fine');
    const vel = document.querySelector('.g-velocita select');
    if (vel && vel.value !== m.velocita) vel.value = m.velocita;
    return tavolo.aggiorna(m);
  }
  if (m.t === 'elenco') { if (dove === 'salvate') mostra('salvate', schermate.salvate(comuni(), m.partite)); return; }
  if (m.t === 'errore') {
    if (m.fatale) { codice = null; scrivi('sessione', null, 'sessionStorage'); scrivi('ultima', null); history.replaceState(null, '', location.pathname); vai('home'); }     // (also closes a replay)
    if (tavolo) return tavolo.errore(m.testo, m.vecchia);
    avvisa(m.testo);
  }
}
window.g = { vista: () => vista, statici: () => statici, tavolo: () => tavolo };   // for the automatic tests
