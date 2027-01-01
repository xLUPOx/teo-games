// The table: the board in the middle, my hand below, one line that says what to do now, and every choice made by
// clicking the printed card, then the piece, then the target. Dice roll only when the person who rolls them clicks.
// The server decides what is possible: this screen only offers what the engine listed, and says why the rest cannot be.
import { creaMappa } from './mappa.js';
import { carta, celle, nomeSullaCarta, colori, nomeFazione, scheda } from './carte.js';
import * as S from './segnalini.js';
import { d10, fato, tira } from './dadi.js';
import { fotografa, muovi, giocata, gira } from './animazioni.js';
import { suona } from './suoni.js';
import * as P from './parole.js';
import * as C from './scelte.js';
import { finestra, chiudi as chiudiFinestra, da, testo } from './finestre.js';

const PAUSA = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1);
const aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms * PAUSA()));

export function creaTavolo(radice, ctx) {
  const spettatore = ctx.ruolo === 's';
  // (those who watch can be shown one side at the bottom: going through a game again, the one who played it)
  const io = spettatore ? ctx.sotto ?? 0 : ctx.ruolo, altro = 1 - io;
  const carte = ctx.statici.carte, mappaDati = ctx.statici.mappa;
  const sigle = carte.fazioni.map((f) => f.sigla);

  const el = da(`<div class="g-tavolo${spettatore ? ' g-da-fuori' : ''}">
    <header class="g-su"><button class="g-cassetto-apri g-bottone g-bottone-2 g-bottone-piccolo" aria-label="Partita, registro e menu">☰</button><div class="g-avversario"></div></header>
    <main class="g-centro">
      <aside class="g-dock" hidden></aside>
      <div class="g-mappa-box"><div class="g-mappa-qui"></div><div class="g-sopra-mappa"></div></div>
    </main>
    <aside class="g-lato">
      <div class="g-lato-testa"></div>
      <div class="g-lato-giocatori"></div>
      <details class="g-riquadro g-obiettivi"><summary class="g-stencil">Obiettivo</summary><div class="g-obiettivi-testo"></div></details>
      <div class="g-registro-box"><div class="g-banda g-banda-2">Registro</div><ol class="g-registro" aria-live="polite"></ol></div>
      <div class="g-lato-bottoni"></div>
    </aside>
    <div class="g-cassetto-sfondo"></div>
    <footer class="g-giu">
      <div class="g-riga" aria-live="polite"><p></p><span class="g-riga-bottoni"></span></div>
      <div class="g-mano-riga">
        <div class="g-mie-pile"></div>
        <div class="g-mano"></div>
        <div class="g-turno-bottoni"></div>
      </div>
    </footer>
  </div>`);
  radice.replaceChildren(el);
  const q = (s) => el.querySelector(s);
  q('.g-cassetto-apri').onclick = () => el.classList.add('g-cassetto-aperto');
  q('.g-cassetto-sfondo').onclick = () => el.classList.remove('g-cassetto-aperto');
  // a warning is about the click that caused it: the next click, whatever it does, starts clean
  el.addEventListener('click', () => { avviso = null; }, true);
  q('.g-lato-bottoni').addEventListener('click', (e) => { if (e.target.closest('button:not([aria-pressed])')) el.classList.remove('g-cassetto-aperto'); });
  const mappa = creaMappa(q('.g-mappa-qui'), mappaDati, { carte, sigle, seme: ctx.scenario.n, gira: io === 1 ? 1 : 0 });

  let vista = null, sel = null, attorePrima = -1, inAttesa = false, avviso = null, timerAvviso = null, confermaFine = 0, finitaMostrata = !!ctx.giaFinita;
  const visto = { tiro: null, mossa: null, round: 0, registro: 0 };
  // with a mouse the printed cells of a card in hand are big enough: card and action in one click
  const colMouse = matchMedia('(pointer: fine)');
  let manoCambiata = 0;        // when the cards of the hand last moved to new places
  const coda = [];
  let occupato = false;
  // the chosen card and the map are placed by measuring: again when the window changes
  const alRidimensionare = () => sistemaFoglio();
  addEventListener('resize', alRidimensionare);

  // ---------------------------------------------------------------- reading the view
  const stato = () => vista.stato;
  const nome = (lato) => vista.posti[lato].nome || `Player ${lato + 1}`;
  const defCarta = (lato, k) => (stato()?.lati[lato].pedine.find((p) => p.ascesa && p.u === carte.fazioni[lato].carte[k].u) ? carte.fazioni[lato].nere?.[k] : null) ?? carte.fazioni[lato].carte[k];
  const nomeUnita = (lato, u) => stato()?.lati[lato].pedine.find((p) => p.u === u)?.nome ?? carte.fazioni[lato].unita[u]?.nome ?? '?';
  const ilMio = () => !spettatore && vista.stato && vista.fase === 'gioco';
  const mossaMia = () => ilMio() && stato().fase === 'turno' && stato().tocca === io;
  const opz = () => (vista.opzioni?.fase === 'turno' ? vista.opzioni.opz : []);
  // the card that has to be bid has a different name for the Tyranids
  const obbligata = () => (sigle[io] === 'TYR' ? 'Lost Synapse' : 'Low Morale');
  const dadoDaTirare = () => ilMio() && vista.dadoCoperto?.[io];
  const domandaMia = () => (vista.domanda && vista.domanda.opzioni && !spettatore ? vista.domanda : null);
  const tiroAperto = () => vista.tiro ?? null;
  // the counters of a unit with several (broods, Guardsmen) all answer to its cards
  const gruppo = (lato, u) => carte.fazioni[lato].unita[u]?.grp ?? u;
  const carteDiUnita = (lato, u) => (stato().lati[lato].mano ?? []).filter((k) => gruppo(lato, defCarta(lato, k).u) === gruppo(lato, u));

  // ---------------------------------------------------------------- sending
  let timerViaggio = null;
  function manda(m) {
    if (inAttesa) return;
    // sent with the number of the state it was decided on: the program refuses what was decided on an old one
    inAttesa = { passo: vista.passo };
    el.classList.add('g-in-attesa');
    ctx.manda({ ...m, passo: vista.passo });
    timerViaggio = setTimeout(() => { if (inAttesa) flash('Un attimo: la mossa è in viaggio…', true, true); }, 900);
  }
  // the answer has come (the state has changed, or a refusal), or the line has been opened again
  function libera() {
    if (!inAttesa) return;
    inAttesa = false; el.classList.remove('g-in-attesa');
    clearTimeout(timerViaggio);
    if (avviso?.viaggio) { avviso = null; riga(); sistemaFoglio(); }
  }
  /** A word about the last click, on the instruction line: a refusal, or with `nota` a plain remark. It goes by itself,
   *  unless `viaggio`: then it stays until the move arrives. */
  function flash(t, nota = false, viaggio = false) {
    avviso = { t, classe: nota ? 'g-ribadito' : 'g-avviso', viaggio };
    clearTimeout(timerAvviso);
    if (!viaggio) timerAvviso = setTimeout(() => { avviso = null; riga(); sistemaFoglio(); }, 3200);
    riga();
    sistemaFoglio();
    const p = q('.g-riga p'); p.classList.remove('g-scuoti'); void p.offsetWidth; p.classList.add('g-scuoti');
  }

  // ---------------------------------------------------------------- the choice being made
  // `segue`: a printed cell is pressed right after, and that draws the screen: here only the big card is needed, which
  // knows what the cell does (drawing everything twice made a click on a cell take up to 100 ms)
  function scegliCarta(k, indice, segue = false) {
    if (dadoDaTirare()) return flash('Prima tira il tuo Fate Die.');
    confermaFine = 0;
    if (vista.opzioni?.fase === 'puntata') { sel = { carta: k, indice, puntata: true }; return disegna(); }
    const c = defCarta(io, k);
    sel = { carta: k, indice, azione: null, fatte: [] };
    if (attorePrima >= 0 && gruppo(io, c.u) !== gruppo(io, attorePrima)) attorePrima = -1;
    if (segue) return soloLaCarta();
    disegna();
  }
  function soloLaCarta() { daDisegnare = true; disegnaDock(); }
  const disponibili = (k) => opz().filter((o) => o.carta === k);
  const sospese = () => opz().filter((o) => o.pendente);
  const entrateDi = (k) => C.entrate(defCarta(io, k), disponibili(k), stato().lati[io].dado);
  const gemelle = () => C.senzaGemelle(sel?.azione ? C.candidati(entrateDi(sel.carta), sel.azione) : [], stato().lati[io].pedine);
  const candidati = () => gemelle().mosse;
  const chiaviDi = (x) => P.chiavi(x, io, stato());
  const passo = () => C.passo(candidati(), sel.fatte, chiaviDi);
  // the entry has several effects and no button has picked one yet
  const daScegliere = () => !!sel?.azione && !sel.azione.variante && C.varianti(candidati()).length > 1;
  const impronta = () => JSON.stringify(sel && [sel.carta, sel.azione, sel.fatte, sel.fase, !!sel.armato]);
  function scegliAzione(azione) {
    const prima = impronta();
    confermaFine = 0;
    sel = { ...sel, azione, fatte: [], via: null, reclute: null, compagni: null, fase: null, opzione: null, sorvolo: null, armato: false };
    const scontata = !azione.variante && C.sottintesa(candidati());
    if (scontata) sel.azione = { ...azione, variante: scontata };
    if (daScegliere()) disegna();
    else {
      if (attorePrima >= 0 && candidati().some((x) => chiaviDi(x)[0]?.id === `p${io}:${attorePrima}`)) sel.fatte = [`p${io}:${attorePrima}`];
      avanza();
    }
    // chosen again with nothing to change: not a refusal, so no warning, only what comes next
    if (impronta() === prima) flash(`È già scelta. ${q('.g-riga p').textContent}`, true);
  }
  function avanza() {
    const st = passo();
    if (st.fine) return finisci(st.completi);
    disegna();
  }
  // nothing left to click: one move, or a choice among the paths that lead to it
  function finisci(completi) {
    const strade = C.strade(completi);
    if (!strade.length) { sel.azione = null; return disegna(); }
    if (strade.length > 1) { sel.fase = 'via'; sel.strade = strade; return disegna(); }
    scegliStrada(strade[0]);
  }
  function scegliStrada(v) {
    sel.opzione = v.x;
    sel.via = v.alternativa ? v.via : null;
    sel.fase = null;
    concludi();
  }
  function concludi() {
    const x = sel.opzione;
    if (x.reclute && !sel.reclute) { sel.fase = 'reclute'; sel.scelte = preScelte(x.reclute); return disegna(); }
    if (x.compagni > 0 && sel.compagni === null) { sel.fase = 'compagni'; sel.scelti = 0; return disegna(); }
    const m = { t: 'mossa', i: x.i };
    if (sel.via) m.via = sel.via;
    if (sel.reclute) m.reclute = sel.reclute;
    if (sel.compagni !== null) m.compagni = sel.compagni;
    manda(m);
    disegna();
  }
  const preScelte = (r) => (r.carte.reduce((a, [, n]) => a + n, 0) <= r.max ? r.carte.flatMap(([k, n]) => Array(n).fill(k)) : []);
  const vuota = (carta, altro_) => ({ carta, azione: null, fatte: [], via: null, reclute: null, compagni: null, ...altro_ });
  function annullaScelta() {
    if (sel?.azione || sel?.armato) sel = vuota(sel.carta, { indice: sel.indice, pendente: sel.pendente });
    else sel = null;
    attorePrima = -1;
    disegna();
  }

  // ---------------------------------------------------------------- clicks on the board
  mappa.suClick((h) => {
    if (!vista?.stato || spettatore) return;
    if (dadiInScena()) return;      // the view on screen is about to change
    if (tiroAperto()) return flash(tiroAperto().chi === io ? 'Prima tira i dadi.' : `Prima ${nome(tiroAperto().chi)} tira i dadi.`);
    const d = domandaMia();
    if (d) return rispondiDaMappa(d, h);
    if (vista.domanda) return flash(`Sta scegliendo ${nome(vista.domanda.chi)}.`);
    if (stato().fase === 'puntata') return flash('Prima si offre una carta per l’iniziativa: toccala in basso.');
    if (!mossaMia()) return flash(`È il turno di ${nome(stato().tocca)}.`);
    if (sel?.fase === 'compagni') {
      if (h.tipo === 'pezzo' && h.lato === io && (sel.opzione.compagni >> h.u) & 1) {
        const posti = sel.opzione.posti ?? 32, gia = sel.scelti.toString(2).split('1').length - 1;
        if (!((sel.scelti >> h.u) & 1) && gia >= posti) return flash(posti ? 'La tessera è piena: tocca prima una pedina scelta, per toglierla.' : 'In quella tessera non ci sta nessun altro.');
        sel.scelti ^= 1 << h.u; return disegna();
      }
      return flash('Possono venire solo le pedine accese.');
    }
    if (!sel?.azione) {
      if (h.tipo === 'pezzo' && h.lato === io) {
        if (dadoDaTirare()) return flash('Prima tira il tuo Fate Die.');
        const k = carteDiUnita(io, h.u);
        if (!k.length) return flash(`In mano non hai carte di ${nomeUnita(io, h.u)}.`);
        if (sel && k.includes(sel.carta)) return flash(`${nomeUnita(io, h.u)}: ora tocca un’azione sulla sua carta.`);
        if (!sel && attorePrima === h.u) { attorePrima = -1; return disegna(); }
        attorePrima = h.u;
        if (new Set(k).size === 1) return scegliCarta(k[0], stato().lati[io].mano.indexOf(k[0]));
        sel = null;
        return disegna();
      }
      if (h.tipo === 'pezzo') return flash(`${nomeUnita(h.lato, h.u)} di ${nome(h.lato)}. Per attaccare: prima tocca una tua carta, poi l’azione.`);
      if (sel?.armato) return flash('Ora tocca l’azione da potenziare, sulla carta.');
      if (sel) return flash('Prima tocca un’azione sulla carta.');
      return flash('Tocca una carta della tua mano, o una tua pedina.');
    }
    if (sel.fase) return flash(sel.fase === 'via' ? 'Prima scegli la strada, coi bottoni sotto la carta.' : 'Prima conferma le carte scelte, col bottone verde.');
    if (daScegliere()) return flash('Prima scegli quale, col bottone sotto la carta.');
    const st = passo();
    if (st.fine) return;
    let k = null;
    // of two identical pieces of a squad either one can be touched: the one standing for both answers
    const uguale = h.tipo === 'pezzo' && h.lato === io ? gemelle().al.get(h.u) ?? h.u : h.u;
    if (h.tipo === 'pezzo') k = st.chiedi.find((c) => c.tipo === 'pezzo' && c.lato === h.lato && c.u === uguale) || st.chiedi.find((c) => c.tipo === 'casella' && c.t === h.t);
    else if (h.tipo === 'casella') {
      k = st.chiedi.find((c) => c.tipo === 'casella' && c.t === h.t);
      if (!k) {
        const li = st.chiedi.filter((c) => c.tipo === 'pezzo' && stato().lati[c.lato].pedine.find((p) => p.u === c.u)?.t === h.t);
        if (li.length === 1) k = li[0];
      }
    }
    // a later click made at once: where it goes or what it hits, when only one piece can
    const subito = k ? null : st.avanti.find((a) => tocca(a.k, h));
    if (!k && !subito) return flash(rifiuto(h, st));
    sel.fatte = subito ? [...st.fatte, ...subito.fatte, C.idBase(subito.k)] : [...st.fatte, C.idBase(k)];
    sel.sorvolo = null;
    avanza();
  });
  // while the dice are on screen a click closes their result, or says that they are still rolling
  let chiudiEsito = null, tiroChiuso = -1e9;
  function dadiInScena() {
    if (!q('.g-sopra-mappa').dataset.animazione) return false;
    if (chiudiEsito) chiudiEsito(); else flash('I dadi stanno rotolando…');
    return true;
  }
  const tocca = (k, h) => (k.tipo === 'pezzo' ? h.tipo === 'pezzo' && h.lato === k.lato && h.u === k.u : k.tipo === 'casella' && h.t === k.t);
  mappa.suPassa((h) => {
    if (!sel?.azione || sel.fase || daScegliere() || !mossaMia()) return;
    const prima = sel.sorvolo;
    sel.sorvolo = h;
    if (JSON.stringify(prima) !== JSON.stringify(h)) { evidenzia(); riga(); }
  });
  function rifiuto(h, st) {
    const k = st.chiedi[0], az = nomeAzione();
    const perche = st.contese.get(h.tipo === 'pezzo' ? `p${h.lato}:${h.u}` : 't' + h.t) ?? st.contese.get('t' + h.t);
    if (perche === 'attore') return 'Ci arriva più di una tua pedina: tocca prima quella che agisce.';
    if (perche === 'ingresso') return 'Ci si arriva da tutte e due le entrate: tocca prima quella da cui entra.';
    if (k.chi === 'attore' && h.tipo === 'casella' && st.avanti.length) return 'Nessuna tua pedina può arrivare lì con questa azione.';
    if (k.chi === 'attore') return 'Quella pedina non può usare questa carta.';
    if (k.tipo === 'carta') return 'Tocca una delle carte accese, sotto la tua carta.';
    if (k.tipo === 'pezzo') {
      if (h.tipo !== 'pezzo') return 'Tocca una pedina accesa.';
      if (k.lato === io) return h.lato === io ? 'Quella pedina non si può scegliere.' : 'Tocca una tua pedina.';
      if (h.lato === io) return 'Quella è una tua pedina.';
      return `${nomeUnita(h.lato, h.u)} non è un bersaglio per ${az}: fuori portata, non in vista, o in rotta.`;
    }
    const t = h.t, c = mappaDati.caselle[t];
    if (t === undefined) return 'Tocca una casella accesa.';
    if (c.invalicabile) return 'Quella casella è invalicabile.';
    if (k.chi === 'ingresso') return 'Si entra solo da una delle caselle accese.';
    if (k.chi === 'mina') return 'Lì non si può mettere una mina.';
    if (k.chi === 'nascita') return 'Lì non può nascere un segnalino.';
    if (k.chi === 'portale') return 'Lì non si può aprire un Portal.';
    if (k.chi === 'sposta' || k.chi === 'chiudi') return 'Tocca uno dei tuoi Portal accesi.';
    if (k.chi === 'bersaglio') return 'Da qui quella casella non si può colpire.';
    if (az === 'Move' && !stato().lati[io].segni[t]) return 'Con Move si entra solo in caselle scoperte o controllate.';
    return 'Lì non si può arrivare.';
  }
  function nomeAzione() {
    if (!sel?.azione) return '';
    if (sel.azione.generica) return sel.azione.generica === 'Ready self' ? 'Ready' : sel.azione.generica === 'Hunker' ? 'Hunker down' : sel.azione.generica;
    const c = candidati()[0];
    return c?.nome ?? '';
  }

  function rispondiDaMappa(d, h) {
    const tipi = { casella: 'casella', fiammata: 'casella', gruppo: 'casella', guardia: 'mia', ascensione: 'mia', esarca: 'mia', bombardamento: 'nemica' };
    const che = tipi[d.tipo];
    if (che === 'casella') {
      const t = h.tipo === 'casella' || h.tipo === 'pezzo' ? h.t : undefined;
      if (d.opzioni.includes(t)) return manda({ t: 'scelta', valore: t });
      return flash('Scegli una delle caselle accese.');
    }
    if (che) {
      const lato = che === 'mia' ? io : altro;
      if (h.tipo === 'pezzo' && h.lato === lato && d.opzioni.includes(h.u)) return manda({ t: 'scelta', valore: h.u });
      return flash('Scegli una delle pedine accese.');
    }
    flash(d.tipo === 'perdita' ? 'Prima scegli la carta che perdi: è a sinistra.' : d.tipo === 'evacuazione' ? 'Prima scegli la carta da evacuare: è a sinistra.' : 'Fai prima la scelta richiesta.');
  }

  // ---------------------------------------------------------------- drawing the screen
  let daDisegnare = false;     // only the big card was drawn: the rest of the screen is still to follow
  function disegna() {
    if (!vista?.stato) return;
    daDisegnare = false;
    pulisciScelta();
    mappa.aggiorna(stato());
    evidenzia();
    disegnaMano();
    disegnaDock();
    // the big card leaves the buttons under it the room they need
    const sotto = q('.g-dock-sotto');
    if (sotto) q('.g-dock').style.setProperty('--g-sotto', `${sotto.offsetHeight}px`);
    disegnaAvversario();
    disegnaLato();
    disegnaTiro();
    riga();
    bottoniTurno();
    sistemaFoglio();
  }
  // on a phone the chosen card lies over the hand, above the piles and the turn buttons. The map shrinks so that it
  // stays whole above it, and the line that says what to do is repeated in the empty space beside the card
  function sistemaFoglio() {
    const dock = q('.g-dock');
    dock.style.bottom = '';
    el.style.removeProperty('--g-coperto');
    dock.querySelector('.g-dock-riga')?.remove();
    if (dock.hidden || getComputedStyle(dock).position !== 'fixed') return;
    const pile = Math.min(q('.g-mie-pile').getBoundingClientRect().top, q('.g-turno-bottoni').getBoundingClientRect().top);
    dock.style.bottom = `${Math.max(0, innerHeight - pile + 4)}px`;
    const detto = q('.g-giu .g-riga p'), stato_ = [...detto.parentElement.classList].find((c) => c !== 'g-riga') ?? '';
    const copia = da(`<p class="g-dock-riga ${stato_}" aria-hidden="true">${detto.innerHTML}</p>`);
    dock.lastElementChild.prepend(copia);
    el.style.setProperty('--g-coperto', `${Math.max(0, q('.g-mappa-qui').getBoundingClientRect().bottom - dock.getBoundingClientRect().top + 4)}px`);
  }
  // a choice that the game no longer allows is dropped
  function pulisciScelta() {
    const mano = stato().lati[io].mano ?? [];
    const pend = mossaMia() ? sospese() : [];
    if (pend.length) {
      // an action still due: its card (for an order, one of the cards that can answer it) is picked up by itself
      if (!sel?.pendente || !pend.some((o) => o.carta === sel.carta)) sel = vuota(pend[0].carta, { pendente: true, indice: mano.indexOf(pend[0].carta) });
      return;
    }
    if (!sel) return;
    if (sel.pendente) { sel = null; return; }
    const puntata = vista.opzioni?.fase === 'puntata';
    if (!mossaMia() && !puntata) { sel = null; return; }
    if (sel.puntata !== undefined && !puntata) sel = null;
    else if (!mano.includes(sel.carta)) sel = null;
    else if (mano[sel.indice] !== sel.carta) sel.indice = mano.indexOf(sel.carta);
  }

  function evidenzia() {
    const caselle = new Map(), pezzi = new Map(), etichette = [];
    let cammino = [], attiva = false;
    const d = domandaMia();
    if (vista.tiro) {
      const t = vista.tiro, chiave = `${t.lato}:${t.u}`;
      if (t.u >= 0) pezzi.set(chiave, 'bersaglio');
    } else if (d) {
      if (['casella', 'fiammata', 'gruppo'].includes(d.tipo)) { attiva = true; for (const t of d.opzioni) if (t >= 0) caselle.set(t, 'valida'); const l = d.tipo === 'gruppo' ? io : Math.floor(d.ctx / 32), u = d.tipo === 'gruppo' ? d.ctx : d.ctx % 32; pezzi.set(`${l}:${u}`, 'scelto'); }
      else if (d.tipo === 'guardia' || d.tipo === 'ascensione' || d.tipo === 'esarca') for (const u of d.opzioni) pezzi.set(`${io}:${u}`, 'bersaglio');
      else if (d.tipo === 'bombardamento') for (const u of d.opzioni) pezzi.set(`${altro}:${u}`, 'bersaglio');
    } else if (mossaMia() && sel?.azione && !sel.fase && !daScegliere()) {
      const st = passo();
      attiva = true;
      for (const id of st.fatte) {
        if (id.startsWith('p')) pezzi.set(id.slice(1), 'scelto');
        else if (id.startsWith('t')) caselle.set(Number(id.slice(1)), 'origine');     // already chosen: marked, not lit as something to tap
      }
      if (!st.fine) {
        for (const k of st.chiedi) {
          if (k.tipo === 'casella') caselle.set(k.t, 'valida');
          else if (k.tipo === 'pezzo') pezzi.set(`${k.lato}:${k.u}`, k.chi === 'attore' ? 'attore' : 'bersaglio');
        }
        for (const { k } of st.avanti) {
          if (k.tipo === 'casella') caselle.set(k.t, 'poi');
          else if (k.tipo === 'pezzo' && !pezzi.has(`${k.lato}:${k.u}`)) pezzi.set(`${k.lato}:${k.u}`, 'bersaglio');
        }
        // chances written on every target
        for (const k of st.chiedi) if (k.chi === 'bersaglio') {
          const x = st.mosse.find((o) => chiaviDi(o).some((z) => z.id === k.id));
          for (const c of x?.colpi ?? []) if (c.lato === altro && c.u >= 0) etichette.push({ chiave: `${c.lato}:${c.u}`, testo: P.percento(c.p) });
        }
        const h = sel.sorvolo;
        if (h && h.t !== undefined) {
          const k = st.chiedi.find((z) => z.tipo === 'casella' && z.t === h.t) ?? st.avanti.find((a) => a.k.tipo === 'casella' && a.k.t === h.t)?.k;
          if (k) {
            caselle.set(h.t, 'scelta');
            const x = st.mosse.find((o) => chiaviDi(o).some((z) => z.id === k.id));
            const chi = x && (x.nome === 'Guide' || x.nome === 'Teleport' ? x.tu : x.u);
            const da0 = stato().lati[io].pedine.find((p) => p.u === chi)?.t;
            if (x?.via.length && da0 !== undefined) cammino = [da0, ...x.via];
          }
        }
      }
    } else if (mossaMia() && sel?.fase === 'compagni') {
      // with no room left on the tile only the chosen ones stay lit: a lit piece can always be touched
      const piena = sel.scelti.toString(2).split('1').length - 1 >= (sel.opzione.posti ?? 32);
      for (let u = 0; u < 32; u++) if ((sel.opzione.compagni >> u) & 1) {
        if ((sel.scelti >> u) & 1) pezzi.set(`${io}:${u}`, 'scelto'); else if (!piena) pezzi.set(`${io}:${u}`, 'attore');
      }
    } else if (mossaMia() && sel?.fase === 'via' && sel.sorvoloVia) {
      const x = sel.strade[0].x, chi = x.nome === 'Guide' || x.nome === 'Teleport' ? x.tu : x.u;
      const da0 = stato().lati[io].pedine.find((p) => p.u === chi)?.t;
      cammino = [da0, ...sel.sorvoloVia].filter((t) => t !== undefined);
    } else if (mossaMia() && sel && !sel.azione) {
      const u = defCarta(io, sel.carta).u;
      if (u >= 0) for (const p of stato().lati[io].pedine) if (gruppo(io, p.u) === gruppo(io, u)) pezzi.set(`${io}:${p.u}`, 'scelto');
    } else if (mossaMia() && !sel) {
      // pieces that a card in hand can act with
      for (const o of opz()) if (o.u >= 0 && o.nome !== 'Hunker') pezzi.set(`${io}:${o.u}`, o.u === attorePrima ? 'scelto' : 'attore');
    }
    mappa.segnala({ caselle, pezzi, etichette, cammino, attiva });
  }

  function disegnaMano() {
    const box = q('.g-mano');
    const mano = stato().lati[io].mano ?? [];
    const giocabili = new Set(opz().filter((o) => o.nome !== 'Skip').map((o) => o.carta));
    const puntata = vista.opzioni?.fase === 'puntata' ? vista.opzioni : null;
    // cards that can answer an action still due
    const inAttesaDi = new Set(sospese().filter((o) => o.nome !== 'Skip').map((o) => o.carta));
    const pend = sospese().length > 0;
    const attivano = attorePrima >= 0 ? new Set(carteDiUnita(io, attorePrima)) : null;
    const nere = mano.map((k) => defCarta(io, k) !== carte.fazioni[io].carte[k]);
    const firma = mano.join(',') + '|' + sigle[io] + '|' + nere.join(',');
    if (box.dataset.firma !== firma) {
      box.dataset.firma = firma;
      manoCambiata = performance.now();
      box.replaceChildren(...mano.map((k, i) => {
        const b = da(`<button class="g-carta-mano" data-i="${i}" data-k="${k}"></button>`);
        b.append(carta(sigle[io], k, { nera: nere[i] }));
        b.setAttribute('aria-label', carte.fazioni[io].carte[k].nome);
        return b;
      }));
    }
    for (const b of box.children) {
      const k = Number(b.dataset.k), i = Number(b.dataset.i);
      // the card that offers itself (Low Morale) looks already chosen: there is nothing to click
      b.classList.toggle('g-scelta', (!!sel && sel.indice === i && sel.carta === k) || (!!puntata && puntata.obbligata === k));
      b.classList.toggle('g-giocabile', (mossaMia() && (pend ? inAttesaDi.has(k) : giocabili.has(k))) || (!!puntata && puntata.obbligata === null));
      b.classList.toggle('g-ferma', (mossaMia() && !(pend ? inAttesaDi.has(k) : giocabili.has(k))) || (!!puntata && puntata.obbligata !== null && puntata.obbligata !== k));
      b.classList.toggle('g-alzata', !!attivano?.has(k));
      // the printed cells that can be played now: lit when the mouse is on the card
      const vive = mossaMia() && !puntata && (!pend || inAttesaDi.has(k)) ? entrateDi(k) : null;
      const { righe, dado } = celle(b.firstElementChild);
      for (const r of righe) r.el.classList.toggle('g-cella-mano', !!vive?.righe.has(defCarta(io, k).azioni.findIndex((a) => nomeSullaCarta(a.nome, b.firstElementChild) === r.nome)));
      for (const d of dado) d.el.classList.toggle('g-cella-mano', !!vive && stato().lati[io].dado === simboloRiga(d) && !!(vive.qualsiasi ? vive.conDado.size : vive.dado.length));
      b.onclick = (ev) => {
        if (dadiInScena()) return;
        let cella = colMouse.matches ? cellaToccata(ev.target, b.firstElementChild) : null;
        // the second click of a double click, or one meant for the card that was here a moment ago, plays nothing
        if (cella && (ev.detail > 1 || performance.now() - manoCambiata < 450)) cella = null;
        if (spettatore) return mostraCarta(io, k);
        if (puntata) {
          if (puntata.obbligata !== null) return flash(`${obbligata()} si offre da sola: non c’è niente da scegliere.`);
          // the card already chosen for the initiative, touched again, is put back
          if (sel?.puntata && sel.carta === k && sel.indice === i && ev.detail < 2) return annullaScelta();
          return scegliCarta(k, i);
        }
        if (!mossaMia()) return mostraCarta(io, k);
        if (tiroAperto()) return flash(tiroAperto().chi === io ? 'Prima tira i dadi.' : `Prima ${nome(tiroAperto().chi)} tira i dadi.`);
        if (domandaMia() || vista.domanda) return mostraCarta(io, k);
        if (pend) {
          if (!inAttesaDi.has(k)) return flash('Prima finisci l’azione in sospeso, o tocca «Salta».');
          if (!cella && sel?.carta === k && !sel.azione) return flash('Tocca un’azione sulla carta, o «Salta».');
          if (!(cella && sel?.carta === k)) { sel = vuota(k, { pendente: true, indice: i }); if (cella) soloLaCarta(); else disegna(); }
          premiCella(cella);
          if (daDisegnare) disegna();
          return;
        }
        if (carte.fazioni[io].carte[k].cat === 8) return flash('Fog of War: non si gioca. Occupa la mano finché un Recon la toglie.');
        const gia = !!sel && sel.carta === k && sel.indice === i;
        // the card already chosen, touched again, is put back (first its action, then the card itself)
        if (gia && !cella && ev.detail < 2) return annullaScelta();
        // a click on a second cell of the same card (the die first, then the action it powers up) keeps what was chosen
        if (!gia) scegliCarta(k, i, !!cella);
        if (sel?.carta === k) premiCella(cella);
        // a cell that cannot be played here draws nothing
        if (daDisegnare) disegna();
      };
    }
    if (!mano.length) box.replaceChildren(da(`<p class="g-tenue g-mano-vuota">${spettatore ? 'Mano vuota' : 'Nessuna carta in mano'}</p>`));
    if (!mano.length) delete box.dataset.firma;
    disegnaPile(q('.g-mie-pile'), io);
  }

  function cellaToccata(bersaglio, scatola) {
    const { righe, dado } = celle(scatola);
    const r = righe.findIndex((x) => x.el.contains(bersaglio));
    if (r >= 0) return { riga: r };
    const d = dado.findIndex((x) => x.el.contains(bersaglio));
    return d >= 0 ? { dado: d } : null;
  }
  // the same cell on the big card, which knows what a click on it means (and why it cannot be used)
  function premiCella(cella) {
    const grande = q('.g-dock-carta')?.firstElementChild;
    if (!cella || !grande) return;
    const { righe, dado } = celle(grande);
    (cella.riga !== undefined ? righe[cella.riga] : dado[cella.dado])?.el.onclick?.();
  }

  function disegnaDock() {
    const dock = q('.g-dock');
    const d = domandaMia();
    // the other player's card, shown in this column, leaves as soon as the column is needed
    const sgombra = () => q('.g-centro > .g-giocata')?.remove();
    if (d && (d.tipo === 'perdita' || d.tipo === 'evacuazione')) { sgombra(); return dockScelta(dock, d); }
    // while dice wait to be rolled, or the game asks for a tile or a piece, the card steps aside
    if (!sel || spettatore || tiroAperto() || d) { dock.hidden = true; dock.replaceChildren(); dock.dataset.firma = ''; return; }
    sgombra();
    dock.hidden = false;
    const def = defCarta(io, sel.carta);
    const firma = `${sel.carta}|${def.nome}`;
    if (dock.dataset.firma !== firma) {
      dock.dataset.firma = firma;
      dock.replaceChildren(da('<div class="g-dock-carta"></div>'), da('<div class="g-dock-sotto"></div>'));
      dock.firstElementChild.append(carta(sigle[io], sel.carta, { nera: def !== carte.fazioni[io].carte[sel.carta] }));
      dock.firstElementChild.onclick = (ev) => {
        // in the bid the printed cells do nothing of their own: they answer here
        if (!sel || (!sel.puntata && ev.target.closest('.low .a, .over p.die, button'))) return;
        flash(sel.puntata ? 'Per offrirla usa il bottone sotto la carta.' : 'Le azioni sono le righe stampate in basso: toccane una.');
      };
    }
    // (a boolean: with undefined, toggle would flip the class at every redraw)
    const scelgoCarte = !!(sel.azione && !sel.fase && !daScegliere() && passo().chiedi?.[0].tipo === 'carta');
    dock.classList.toggle('g-compatto', !!sel.azione && !scelgoCarte && !daScegliere() && sel.fase !== 'reclute');
    dock.classList.toggle('g-largo', sel.fase === 'reclute' || scelgoCarte);
    // on a phone the card may lie over the hand, except when another card of the hand has to stay within reach
    const dueCarte = sel.pendente && new Set(sospese().filter((o) => o.nome !== 'Skip').map((o) => o.carta)).size > 1;
    dock.classList.toggle('g-foglio', !sel.puntata && !dueCarte);
    evidenziaCarta(dock.firstElementChild.firstElementChild);
    const sotto = dock.lastElementChild;
    sotto.replaceChildren();
    const b = (testoB, fai, classe = '', x_ = '') => { const x = da(`<button class="g-bottone g-bottone-piccolo ${classe}" data-x="${x_}">${testoB}</button>`); x.onclick = fai; sotto.append(x); return x; };
    if (sel.puntata) {
      b(`Offri per l’iniziativa (${def.init})`, () => manda({ t: 'punta', carta: sel.carta }), 'g-acceso', 'offri');
      b('✕', annullaScelta, 'g-bottone-2', 'chiudi');
      return;
    }
    const pend = sospese();
    if (sel.pendente) sotto.append(da(`<p class="g-nota">Azione in più: <b>${testo(def.nome)}</b></p>`));
    if (sel.fase === 'via') return sceltaVia(sotto);
    if (sel.fase === 'reclute') return sceltaReclute(sotto);
    if (sel.fase === 'compagni') {
      const posti = sel.opzione.posti ?? 32, forse = sel.opzione.compagni.toString(2).split('1').length - 1, restano = posti - (sel.scelti.toString(2).split('1').length - 1);
      sotto.append(da(`<p class="g-nota">Tocca le pedine che vengono con lui (anche nessuna).${posti >= forse ? '' : restano > 0 ? ` Nella tessera ce ne stanno ancora <b>${restano}</b>.` : ' <b>La tessera è piena.</b>'}</p>`));
      b('Muovi', () => { sel.compagni = sel.scelti; sel.fase = null; concludi(); }, 'g-acceso', 'muovi');
      b('✕', annullaScelta, 'g-bottone-2', 'chiudi');
      return;
    }
    const st = sel.azione && !daScegliere() ? passo() : null;
    // cards to repeat are touched here: they are not in the hand any more, and nothing else is offered meanwhile
    if (st && !st.fine && st.chiedi[0].tipo === 'carta') {
      sotto.append(da(`<p class="g-nota">Carte giocate in questo turno che puoi ripetere:</p>`));
      ripetibili(sotto, st);
      b('✕', annullaScelta, 'g-bottone-2', 'chiudi');
      return;
    }
    const e = entrateDi(sel.carta);
    const premuto = (azione) => (stessaAzione(sel.azione, azione) && !sel.azione.variante ? ' g-premuto' : '');
    // standing up, hunkering down and passing are not printed on the card
    if (e.generiche.has('Ready self')) b(`Rialza ${testo(nomeUnita(io, def.u))}`, () => scegliAzione({ generica: 'Ready self' }), 'g-bottone-3' + premuto({ generica: 'Ready self' }), 'rialza');
    else {
      // an order can stand up units of other cards
      const rialzo = pend.find((o) => o.nome === 'Ready self');
      if (rialzo) b('Rialza', () => { sel = vuota(rialzo.carta, { pendente: true, indice: -1 }); scegliAzione({ generica: 'Ready self' }); }, 'g-bottone-3', 'rialza');
    }
    if (e.generiche.has('Hunker')) b('Hunker down', () => scegliAzione({ generica: 'Hunker' }), 'g-bottone-2', 'hunker');
    const salta = pend.find((o) => o.nome === 'Skip');
    if (salta) b('Salta', () => manda({ t: 'mossa', i: salta.i }), 'g-bottone-2', 'salta');
    else if (e.generiche.has('Skip')) b('Salta', () => scegliAzione({ generica: 'Skip' }), 'g-bottone-2', 'salta');
    // where one cell, or the die, gives more than one effect, each has its button; so do the actions printed nowhere
    const gruppi = [...[...e.righe].map(([riga, m]) => [{ riga, su: false }, m]), ...[...e.conDado].map(([riga, m]) => [{ riga, su: true }, m]), [{ su: true }, e.dado], [{ fuori: true }, e.fuori]];
    for (const [azione, m] of gruppi) {
      const vs = C.varianti(m);
      if (vs.length < 2 && !azione.fuori) continue;
      if (sel.azione ? !stessaAzione(sel.azione, azione) : sel.armato ? !(azione.su && azione.riga !== undefined) : azione.su && azione.riga !== undefined) continue;
      for (const o of vs) {
        const una = { ...azione, variante: C.variante(o) };
        b(nomeBottone(o, azione), () => scegliAzione(una), 'g-variante' + (sel.azione?.variante === una.variante ? ' g-premuto' : ''), 'variante');
      }
    }
    // a unit that is not on the board yet cannot be touched there (a Mark can go to it)
    if (st && !st.fine) for (const k of st.chiedi) if (k.tipo === 'pezzo' && !stato().lati[k.lato].pedine.some((p) => p.u === k.u)) b(`${testo(nomeUnita(k.lato, k.u))} (non in campo)`, () => { sel.fatte = [...st.fatte, C.idBase(k)]; avanza(); }, 'g-variante g-acceso', 'fuori-campo');
    b('Regole', () => ctx.documenti('rulebook', def.azioni.map((a) => a.nome)), 'g-bottone-2', 'regole');
    if (!sel.pendente || sel.azione) b('✕', annullaScelta, 'g-bottone-2', 'chiudi');
  }
  const stessaAzione = (p, q) => !!p && !!q && p.riga === q.riga && !!p.su === !!q.su && p.generica === q.generica && !!p.fuori === !!q.fuori;
  function nomeBottone(o, azione) {
    if (o.nome === 'Put back') return `Rimetti ${testo(P.nomeCarta(carte.fazioni[io].carte[o.x]))}`;
    if (o.riga === -2) return `Verso la Synapse: ${o.nome} 1`;
    return P.etichetta(o, carte.tipi, sigle[io]) + (azione.su ? ' (dado)' : '');
  }
  function ripetibili(sotto, st) {
    const griglia = da('<div class="g-reclute g-ripeti"></div>');
    for (const k of [...st.fatte.filter((id) => id.startsWith('c')).map((id) => Number(id.slice(1))), ...st.chiedi.map((c) => c.k)]) {
      const presa = st.fatte.includes('c' + k);
      const b = da(`<button class="g-recluta${presa ? ' g-presa' : ' g-valida'}" data-x="ripeti" data-k="${k}" aria-label="${testo(carte.fazioni[io].carte[k].nome)}">${presa ? '<span class="g-numero">1</span>' : ''}</button>`);
      b.prepend(carta(sigle[io], k));
      b.onclick = () => { if (presa) return; sel.fatte = [...st.fatte, 'c' + k]; avanza(); };
      griglia.append(b);
    }
    sotto.append(griglia);
  }

  // the printed cells of the big card: only outlines are added
  // which face of the Fate Die a printed die line answers to
  const simboloRiga = (d) => (d.simbolo.includes('wrath') ? 0 : d.simbolo.includes('strat') ? 1 : 2);
  function evidenziaCarta(scatola) {
    const def = defCarta(io, sel.carta);
    const { righe, dado } = celle(scatola);
    const e = sel.puntata ? null : entrateDi(sel.carta);
    const mio = stato().lati[io];
    const pedina = mio.pedine.find((p) => gruppo(io, p.u) === gruppo(io, def.u));
    const contesto = { pedina, fuori: def.u >= 0 && !pedina };
    for (const r of righe) {
      const i = def.azioni.findIndex((a) => nomeSullaCarta(a.nome, scatola) === r.nome);
      const viva = !!(sel.armato ? e?.conDado : e?.righe)?.has(i);
      r.el.classList.toggle('g-cella-viva', viva);
      r.el.classList.toggle('g-cella-scelta', !!sel.azione && sel.azione.riga === i);
      r.el.onclick = sel.puntata ? null : () => {
        if (viva) return scegliAzione({ riga: i, su: !!sel.armato });
        flash(sel.armato ? 'Il Fate Die non vale per quell’azione, ora.' : P.perche(r.nome, def.azioni[i], contesto));
      };
    }
    for (const d of dado) {
      const sim = simboloRiga(d);
      // one die line for each symbol; idx < 0: it powers up whatever action is chosen next
      const ogni = def.su.some((u) => u.sym === sim && u.idx < 0);
      const viva = !!e && mio.dado === sim && (ogni ? e.conDado.size > 0 : e.dado.length > 0);
      d.el.classList.toggle('g-cella-viva', viva);
      d.el.classList.toggle('g-cella-scelta', viva && (!!sel.armato || !!sel.azione?.su));
      d.el.onclick = sel.puntata ? null : () => {
        if (viva && ogni) { sel = vuota(sel.carta, { indice: sel.indice, pendente: sel.pendente, armato: !sel.armato }); return disegna(); }
        if (viva) return scegliAzione({ su: true });
        if (mio.dado !== sim) return flash(`Vale quando il tuo Fate Die mostra ${P.DADO[sim]}.`);
        if (mio.dadoUsato) return flash('Il Fate Die vale una volta a turno: l’hai già usato.');
        flash('Ora quella riga del dado non si può usare.');
      };
    }
  }

  function sceltaVia(sotto) {
    sotto.append(da('<p class="g-nota">Quale strada?</p>'));
    for (const v of sel.strade) {
      const passi = v.via.map((t) => mappaDati.caselle[t].nome).join(' → ') || 'Resta dov’è';
      const rischi = [v.mine && 'attraversa una mina', v.overwatch && 'entra in un Overwatch', v.portale && 'passa da un Portal'].filter(Boolean).join(', ');
      const b = da(`<button data-x="via" class="g-bottone g-bottone-piccolo ${v.mine || v.overwatch ? 'g-bottone-4' : ''}">${passi}${rischi ? `<small>${rischi}</small>` : ''}</button>`);
      b.onclick = () => scegliStrada(v);
      b.onpointerenter = () => { sel.sorvoloVia = v.via; evidenzia(); };
      sotto.append(b);
    }
    const no = da('<button class="g-bottone g-bottone-piccolo g-bottone-2" data-x="chiudi">✕</button>'); no.onclick = annullaScelta; sotto.append(no);
  }

  function sceltaReclute(sotto) {
    const r = sel.opzione.reclute;
    const dove = r.dove === 'mano' ? 'in mano' : 'negli scarti';
    sotto.append(da(`<p class="g-nota">Prendi ${P.fino(r.max)} ${r.da === 'rimosse' ? 'tra quelle perse' : 'dalla riserva'}, ${dove}.</p>`));
    const griglia = da('<div class="g-reclute"></div>');
    for (const [k, n] of r.carte) {
      const presi = sel.scelte.filter((z) => z === k).length;
      // clicking the same card again takes another copy: here two quick clicks are two clicks
      const b = da(`<button class="g-recluta${presi ? ' g-presa' : ''}" data-piu-volte aria-label="${testo(carte.fazioni[io].carte[k].nome)}"><span class="g-numero">${presi}/${n}</span></button>`);
      b.prepend(carta(sigle[io], k));
      b.onclick = () => {
        if (presi < n && sel.scelte.length < r.max) sel.scelte.push(k);
        else if (presi) sel.scelte = sel.scelte.filter((z) => z !== k);
        else if (r.max === 1) sel.scelte = [k];
        else return flash(`Al massimo ${r.max} carte.`);
        disegna();
      };
      griglia.append(b);
    }
    sotto.append(griglia);
    const ok = da(`<button class="g-bottone g-bottone-piccolo g-acceso" data-x="prendi">${sel.scelte.length ? `Prendi ${sel.scelte.length}` : 'Non prendo niente'}</button>`);
    ok.onclick = () => { sel.reclute = [...sel.scelte]; sel.fase = null; concludi(); };
    const no = da('<button class="g-bottone g-bottone-piccolo g-bottone-2" data-x="chiudi">✕</button>'); no.onclick = annullaScelta;
    sotto.append(ok, no);
  }

  function dockScelta(dock, d) {
    dock.hidden = false;
    dock.dataset.firma = '';
    dock.classList.remove('g-compatto');
    dock.classList.add('g-largo');
    const titolo = d.tipo === 'perdita' ? `Scegli quale carta perdi, ${P.ZONA[d.ctx] ?? ''}` : 'Quale carta evacui?';
    dock.replaceChildren(da(`<p class="g-banda g-banda-4">${titolo}</p>`), da('<div class="g-reclute g-perdite"></div>'));
    for (const k of d.opzioni) {
      if (k < 0) { const b = da('<button class="g-bottone g-bottone-piccolo g-bottone-2">Nessuna</button>'); b.onclick = () => manda({ t: 'scelta', valore: k }); dock.lastElementChild.append(b); continue; }
      const b = da(`<button class="g-recluta" aria-label="${testo(carte.fazioni[io].carte[k].nome)}"></button>`);
      b.append(carta(sigle[io], k));
      b.onclick = () => manda({ t: 'scelta', valore: k });
      dock.lastElementChild.append(b);
    }
  }

  // ---------------------------------------------------------------- the other player, the side panel
  function disegnaAvversario() {
    const box = q('.g-avversario');
    const l = stato().lati[altro], p = vista.posti[altro];
    box.style.cssText = colori(sigle[altro]);
    box.innerHTML = `<div class="g-fazione-nome"><span class="g-pallino${p.connesso ? ' g-acceso-si' : ''}" title="${p.connesso ? 'collegato' : 'non collegato'}"></span><b>${testo(nome(altro))}</b><span>${nomeFazione(sigle[altro])}${p.bot ? ' · bot' : ''}</span>${statoStretto()}</div><div class="g-mano-sua"></div><div class="g-pile-sue"></div>`;
    const mano = box.querySelector('.g-mano-sua');
    if (spettatore && l.mano) for (const k of l.mano) {
      const b = da(`<button class="g-carta-mini" aria-label="${testo(carte.fazioni[altro].carte[k].nome)}"></button>`);
      b.append(carta(sigle[altro], k)); b.onclick = () => mostraCarta(altro, k); mano.append(b);
    } else for (let i = 0; i < l.nMano; i++) {
      const d = da(`<span class="g-dorso-mini">${S.dorso(sigle[altro])}</span>`);
      d.onclick = () => flash('Le carte dell’avversario restano coperte.');
      mano.append(d);
    }
    if (!l.nMano) mano.append(da('<span class="g-tenue">mano vuota</span>'));
    disegnaPile(box.querySelector('.g-pile-sue'), altro);
  }

  // on a phone the side panel is closed: round, points, initiative and your Fate Die are said here
  function statoStretto() {
    const s = stato();
    const punti = (i) => { const t = mappaDati.obiettivo[i], l = s.lati[i]; return `<span class="g-numero">${l.punti}${t > 0 && t < 90 ? `/${t}` : ''}</span>${l.stelle ? ` <span title="punti vittoria">★${l.stelle}</span>` : ''}`; };
    const iniz = (i) => (s.iniziativa === i ? `<i class="g-mini" title="ha l’iniziativa">${S.iniziativa(sigle[i], i)}</i>` : '');
    const coperto = vista.dadoCoperto?.[io];
    const dado = spettatore ? '' : `<i class="g-mini g-mini-dado" title="il tuo Fate Die: ${coperto ? 'da tirare' : P.DADO[s.lati[io].dado]}">${fato(coperto ? null : s.lati[io].dado)}</i>`;
    return `<div class="g-stato-stretto"><b class="g-stencil">Round ${s.round}</b><span>${spettatore ? testo(nome(io)) : 'tu'} ${punti(io)}${iniz(io)}</span><span>${testo(nome(altro))} ${punti(altro)}${iniz(altro)}</span>${dado}</div>`;
  }

  function disegnaPile(box, lato) {
    const l = stato().lati[lato];
    const mie = !!l.mano && lato === io;
    box.replaceChildren();
    const b = (testoB, fai, n) => { const x = da(`<button class="g-pila"><span class="g-numero">${n}</span> ${testoB}</button>`); x.onclick = fai; box.append(x); };
    b('Mazzo', () => elencoCarte(lato, mie || spettatore ? 'Mazzo (l’ordine resta segreto)' : 'Mazzo e mano insieme', mie || spettatore ? l.mazzo : mazzoEMano(lato), mie || spettatore ? '' : 'Non si sa quali di queste siano in mano.'), l.nMazzo);
    b('Scarti', () => elencoCarte(lato, 'Scarti', l.scarti), l.scarti.length);
    b('Riserva', () => elencoCarte(lato, 'Riserva', l.riserva), l.riserva.length);
    if (l.giocate.length) b('Giocate', () => elencoCarte(lato, 'Giocate in questo turno', l.giocate), l.giocate.length);
    if (l.rimosse.length) b('Perse', () => elencoCarte(lato, 'Carte perse', l.rimosse), l.rimosse.length);
  }
  // what is public about the other player's deck and hand together: every card that is nowhere else
  function mazzoEMano(lato) {
    const l = stato().lati[lato];
    const altrove = [...l.scarti, ...l.riserva, ...l.rimosse, ...l.giocate, ...(l.puntata >= 0 ? [l.puntata] : [])];
    const out = [];
    for (const c of carte.fazioni[lato].carte) { const n = c.n - altrove.filter((k) => k === c.id).length; for (let i = 0; i < n; i++) out.push(c.id); }
    return out;
  }
  function elencoCarte(lato, titolo, lista, nota = '') {
    const box = da('<div></div>');
    if (nota) box.append(da(`<p class="g-tenue">${nota}</p>`));
    const griglia = da('<div class="g-griglia-carte"></div>');
    const conta = new Map();
    for (const k of lista) conta.set(k, (conta.get(k) ?? 0) + 1);
    for (const [k, n] of [...conta].sort((a, b) => a[0] - b[0])) {
      const c = da(`<figure class="g-in-elenco"><figcaption>${n > 1 ? `<span class="g-numero">×${n}</span>` : ''}</figcaption></figure>`);
      c.prepend(carta(sigle[lato], k));
      griglia.append(c);
    }
    if (!lista.length) griglia.append(da('<p class="g-tenue">Nessuna carta.</p>'));
    box.append(griglia);
    finestra(`${titolo} — ${testo(nome(lato))}`, box);
  }
  function mostraCarta(lato, k) {
    const box = da('<div class="g-carta-grande"></div>');
    box.append(carta(sigle[lato], k));
    finestra(testo(P.nomeCarta(carte.fazioni[lato].carte[k])), box);
  }

  function disegnaLato() {
    const s = stato();
    const testa = q('.g-lato-testa');
    testa.innerHTML = `<div class="g-round"><span class="g-stencil">Round ${s.round}</span><span class="g-scenario">Scenario ${ctx.scenario.n} · ${testo(ctx.scenario.nome)}</span></div>
      <div class="g-iniziativa" title="Iniziativa">${S.iniziativa(sigle[s.iniziativa], s.iniziativa)}<span>Iniziativa<br><b>${testo(nome(s.iniziativa))}</b></span></div>`;
    const box = q('.g-lato-giocatori');
    box.replaceChildren(...[altro, io].map((i) => {
      const l = s.lati[i], p = vista.posti[i];
      const obiettivo = mappaDati.obiettivo[i] > 0 && mappaDati.obiettivo[i] < 90 ? `${l.punti}/${mappaDati.obiettivo[i]}` : l.punti;
      const riq = da(`<section class="g-giocatore${s.fase === 'turno' && s.tocca === i ? ' g-di-turno' : ''}" style="${colori(sigle[i])}">
        <h3><span class="g-pallino${p.connesso ? ' g-acceso-si' : ''}"></span>${testo(nome(i))}${i === io && !spettatore ? ' (tu)' : ''}</h3>
        <div class="g-dati"><span title="punti obiettivo controllati"><span class="g-numero">${obiettivo}</span> ${obiettivo === 1 ? 'punto' : 'punti'}</span>${l.stelle ? `<span title="punti vittoria"><span class="g-numero">${l.stelle}</span> vittoria</span>` : ''}<span><span class="g-numero">${l.nMano}</span> in mano</span></div>
        ${risorsa(i, l)}
        <div class="g-fato-suo"></div></section>`);
      riq.querySelector('.g-apri-scheda')?.addEventListener('click', () => mostraScheda(i));
      const f = riq.querySelector('.g-fato-suo');
      const coperto = vista.dadoCoperto?.[i];
      f.innerHTML = fato(coperto ? null : l.dado) + `<span>${coperto ? 'da tirare' : P.DADO[l.dado] + (l.dadoUsato ? ' (usato)' : '')}</span>`;
      if (coperto && i === io && !spettatore) { f.classList.add('g-da-tirare'); f.tabIndex = 0; f.setAttribute('role', 'button'); f.onclick = () => manda({ t: 'fato' }); }
      else f.onclick = () => flash(coperto ? `Il Fate Die di ${nome(i)} non è ancora tirato.` : l.dadoUsato ? 'Questo Fate Die è già stato usato in questo turno.' : `Fate Die: ${P.DADO[l.dado]}. Vale per la riga della carta con lo stesso simbolo.`);
      return riq;
    }));
    const o = q('.g-obiettivi-testo');
    const chiave = `${ctx.scenario.n}`;
    if (o.dataset.k !== chiave) {
      o.dataset.k = chiave;
      o.innerHTML = ctx.scenario.obiettivi.map((x, i) => `<p><b>${testo(x.titolo)}</b> ${x.testo}</p>`).join('') + (ctx.scenario.speciali ? `<div class="g-speciali">${ctx.scenario.speciali}</div>` : '') + (vista.regole ? `<p><b>Regole cambiate:</b> ${testo(vista.regole)}</p>` : '') + (vista.obiettivo ? `<p><b>Obiettivo della sessione:</b> ${testo(vista.obiettivo)}</p>` : '');
    }
    registro();
  }
  // the tokens of the factions that have a supply of them, with their sheet
  const RISORSE = { ORK: ['Waaagh!', S.tokenWaaagh], DRU: ['Pain', S.tokenPain], CHA: ['Favor', S.tokenFavor] };
  function risorsa(i, l) {
    const r = RISORSE[sigle[i]];
    const piu = l.piuUno ? `<span class="g-bonus">+1 al prossimo attacco${l.piuUno > 1 ? ` ×${l.piuUno}` : ''}</span>` : '';
    if (!r) return piu ? `<div class="g-risorsa">${piu}</div>` : '';
    return `<div class="g-risorsa"><span class="g-gettone-risorsa">${r[1]()}</span><span class="g-numero">${l.risorsa}</span> ${r[0]} ${piu}<button class="g-apri-scheda g-bottone g-bottone-piccolo g-bottone-2">Scheda</button></div>`;
  }
  function mostraScheda(lato) {
    const box = da('<div class="g-la-scheda"></div>');
    box.append(scheda(sigle[lato]));
    finestra(`Scheda ${nomeFazione(sigle[lato])}`, box);
  }
  function registro() {
    const ol = q('.g-registro');
    const r = vista.registro;
    const firma = r.length ? r[r.length - 1].x + r.length : '';
    if (ol.dataset.firma === firma) return;
    ol.dataset.firma = firma;
    ol.innerHTML = r.map((v) => `<li class="g-voce g-voce-${v.t}"${v.l !== null && v.l !== undefined ? ` style="--lato:${colori(sigle[v.l]).match(/--f:([^;]+)/)?.[1] ?? 'currentColor'}"` : ''}>${testo(v.x)}</li>`).join('');
    ol.scrollTop = ol.scrollHeight;
  }

  // ---------------------------------------------------------------- the dice
  function nomeBersaglio(t) { return t.u >= 0 ? nomeUnita(t.lato, t.u) : 'il Portal'; }
  // the dice window keeps off the tile of the counter under fire: at the bottom of the map, or at the top if that
  // covers less of it. It looks at the tile, not at the counter, which may still be gliding there; and a roll keeps
  // its place when it is drawn again, so its button never moves from under the mouse
  let postoTiro = null;
  function scansa(t) {
    const sopra = q('.g-sopra-mappa'), box = sopra.querySelector('.g-tiro'), pezzo = t.u >= 0 && q(`[data-pezzo="${t.lato}:${t.u}"]`);
    const casella = pezzo && q(`.g-mappa .g-casella[data-t="${pezzo.dataset.t}"]`);
    sopra.classList.remove('g-in-alto');
    if (!box || !casella) return;
    const chiave = [t.chi, t.lato, t.u, t.serve, t.dadi, pezzo.dataset.t].join();
    if (postoTiro?.chiave !== chiave) {
      const copre = () => { const a = box.getBoundingClientRect(), b = casella.getBoundingClientRect(); return Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)); };
      const sotto = copre();
      sopra.classList.add('g-in-alto');
      postoTiro = { chiave, alto: sotto > 0 && copre() < sotto };
    }
    sopra.classList.toggle('g-in-alto', postoTiro.alto);
  }
  function disegnaTiro() {
    const sopra = q('.g-sopra-mappa');
    const t = tiroAperto();
    if (sopra.dataset.animazione === '1') return;
    if (!t) { sopra.querySelector('.g-tiro:not(.g-mostrato)')?.remove(); return; }
    sopra.replaceChildren();
    const mio = !spettatore && t.chi === io;
    const cosa = { attacco: (vista.ultimaMossa?.testo ?? 'Attacco').replace(` su ${nomeBersaglio(t)}`, ''), mina: 'Una mina!', overwatch: 'Overwatch!', bombardamento: 'Bombardamento' }[t.cosa];
    const box = da(`<div class="g-tiro g-riquadro">
      <p class="g-tiro-cosa">${testo(nome(t.cosa === 'attacco' ? 1 - t.lato : t.chi))} · ${testo(cosa)}</p>
      <p class="g-tiro-bersaglio">su <b>${testo(nomeBersaglio(t))}</b> di ${testo(nome(t.lato))}</p>
      <p>Serve <b>${P.serve(t.serve)}</b> · ${P.nDadi(t.dadi)} · <b>${P.percento(t.p)}</b></p>
      <div class="g-dadi">${Array.from({ length: t.dadi }, () => `<span class="g-dado">${d10(null)}</span>`).join('')}</div>
      ${mio ? '<button class="g-bottone g-bottone-4 g-acceso g-tira">Tira i dadi</button>' : `<p class="g-tenue">Tira ${testo(nome(t.chi))}…</p>`}
    </div>`);
    sopra.append(box);
    scansa(t);
    if (mio) box.querySelector('.g-tira').onclick = () => manda({ t: 'tira' });
    if (mio) box.querySelector('.g-dadi').onclick = () => manda({ t: 'tira' });
  }
  async function animaTiro(t) {
    const sopra = q('.g-sopra-mappa');
    sopra.dataset.animazione = '1';
    let box = sopra.querySelector('.g-tiro');
    if (!box) {
      box = da(`<div class="g-tiro g-riquadro"><p class="g-tiro-bersaglio">su <b>${testo(nomeBersaglio(t))}</b></p><p>Serve <b>${P.serve(t.serve)}</b></p><div class="g-dadi">${Array.from({ length: t.dadi }, () => '<span class="g-dado"></span>').join('')}</div></div>`);
      sopra.replaceChildren(box);
      scansa(t);
    }
    // the button keeps its place, unseen: the second click of a double click must not fall through to the map
    // (so does «Tira Anna…», which is no longer true once the dice roll)
    box.querySelector('.g-tira, :scope > .g-tenue')?.style.setProperty('visibility', 'hidden');
    const dadi = [...box.querySelectorAll('.g-dado')];
    suona('dadi');
    await Promise.all(t.valori.map((v, i) => tira(dadi[i], d10, v, 620 + i * 140).then(() => { dadi[i].innerHTML = d10(v, { esito: P.dadoColpisce(v, t.serve) ? 'g-dado-colpisce' : 'g-dado-manca' }); })));
    box.classList.add('g-mostrato');
    box.append(da(`<p class="g-esito ${t.colpito ? 'g-colpito' : 'g-mancato'}">${t.colpito ? 'Colpito!' : 'Mancato'}</p>`));
    suona(t.colpito ? 'colpito' : 'mancato');
    if (t.colpito && t.u >= 0) mappa.colpo(t.lato, t.u);
    // time to read the result: "reduce motion" stills the dice, it does not shorten this. A click closes it at once,
    // but not the second one of a double click on «Tira»
    await new Promise((ok) => { const fine = () => { clearTimeout(k); chiudiEsito = null; ok(); }; const k = setTimeout(fine, 1100); chiudiEsito = fine; box.addEventListener('click', (e) => { if (e.detail < 2) fine(); }); });
    delete sopra.dataset.animazione;
    box.remove();
    tiroChiuso = performance.now();
  }

  // ---------------------------------------------------------------- what to do now
  function riga() {
    if (!vista?.stato) return;
    const p = q('.g-riga p'), bb = q('.g-riga-bottoni');
    bb.replaceChildren();
    const scrivi = (t, classe = '') => { p.innerHTML = t; p.parentElement.className = 'g-riga ' + classe; };
    const b = (testoB, fai, classe = '', x_ = '') => { const x = da(`<button class="g-bottone g-bottone-piccolo ${classe}" data-x="${x_}">${testoB}</button>`); x.onclick = fai; bb.append(x); };
    if (avviso) return scrivi(testo(avviso.t), avviso.classe);
    const s = stato(), t = tiroAperto();
    // waiting for someone who has gone: say so, or it looks as if the game were stuck
    const via = (i) => (vista.posti[i].connesso ? '' : ' Non è collegato: la partita aspetta.');
    if (t) {
      if (!spettatore && t.chi === io) return scrivi(`Tira i dadi: serve ${P.serve(t.serve)}, ${P.nDadi(t.dadi)}, ${P.percento(t.p)}.`, 'g-tocca-a-te');
      return scrivi(`${testo(nome(t.chi))} deve tirare i dadi…${via(t.chi)}`);
    }
    if (vista.fase === 'fine') {
      // on a phone the side column is folded away: the result can be opened again from here
      b('Risultato', () => ctx.finita(vista), 'g-acceso g-solo-stretto', 'risultato');
      return scrivi(s.vincitore >= 0 ? `Partita finita: vince <b>${testo(nome(s.vincitore))}</b>.` : 'Partita finita senza vincitore.', 'g-fine');
    }
    if (dadoDaTirare()) { b('Tira il Fate Die', () => manda({ t: 'fato' }), 'g-acceso', 'fato'); return scrivi('Tira il tuo Fate Die.', 'g-tocca-a-te'); }
    const d = domandaMia();
    if (d) {
      const chi = () => { const l = Math.floor(d.ctx / 32), u = d.ctx % 32; return `${testo(nomeUnita(l, u))}`; };
      const testi = {
        casella: `Scegli dove va ${d.tipo === 'casella' ? chi() : ''}: tocca una casella accesa.`,
        fiammata: `Flame: scegli dove va ${d.tipo === 'fiammata' ? chi() : ''}, o lascialo lì.`,
        gruppo: `Muovi ${testo(nomeUnita(io, d.ctx))}: tocca la casella.`,
        guardia: 'Una guardia prende il colpo per l’eroe: scegli quale.',
        perdita: 'Scegli la carta che perdi (a sinistra).',
        ascensione: 'Chaos: scegli chi ascende.', esarca: 'Exarch: a quale unità va il +1 ai dadi d’attacco? Tocca la pedina.', evacuazione: 'Scegli la carta da evacuare.', bombardamento: 'Scegli il bersaglio del bombardamento.',
      };
      if (d.opzioni.includes(-1) && (d.tipo === 'fiammata' || d.tipo === 'gruppo')) b('Resta dov’è', () => manda({ t: 'scelta', valore: -1 }), 'g-bottone-2', 'resta');
      return scrivi(testi[d.tipo] ?? 'Fai la tua scelta.', 'g-tocca-a-te');
    }
    if (vista.domanda) return scrivi(`${testo(nome(vista.domanda.chi))} sta scegliendo…${via(vista.domanda.chi)}`);
    if (s.fase === 'puntata') {
      if (spettatore) return scrivi('Si offrono le carte per l’iniziativa.');
      if (s.lati[io].haPuntato) return scrivi(`Offerta fatta. Aspetta ${testo(nome(altro))}.${via(altro)}`);
      if (vista.opzioni?.obbligata != null) return scrivi(`${obbligata()} si offre da sola per l’iniziativa.`);
      return scrivi(sel ? 'Offri questa carta, o toccane un’altra.' : 'Offri una carta per l’iniziativa: toccala. Vince il numero più alto.', 'g-tocca-a-te');
    }
    if (!mossaMia()) return scrivi(`Turno di <b>${testo(nome(s.tocca))}</b>.${via(s.tocca)}`);
    if (sel?.fase === 'via') return scrivi('Scegli la strada.', 'g-tocca-a-te');
    if (sel?.fase === 'reclute') return scrivi(`Scegli ${P.fino(sel.opzione.reclute.max)} e conferma col bottone verde.`, 'g-tocca-a-te');
    if (sel?.fase === 'compagni') return scrivi('Tocca chi viene con lui, poi «Muovi».', 'g-tocca-a-te');
    if (sel?.pendente && !sel.azione) {
      const altre = new Set(sospese().filter((o) => o.nome !== 'Skip').map((o) => o.carta)).size > 1;
      return scrivi(altre ? 'Ordine: tocca una carta accesa e la sua azione, o «Salta».' : 'Azione in più: tocca un’azione sulla carta, o «Salta».', 'g-tocca-a-te');
    }
    if (!sel && attorePrima >= 0) return scrivi(`${testo(nomeUnita(io, attorePrima))}: tocca una delle sue carte, sono alzate.`, 'g-tocca-a-te');
    if (!sel) return scrivi(opz().length ? (colMouse.matches ? 'Il tuo turno: tocca un’azione sulle tue carte, o una tua pedina.' : 'Il tuo turno: tocca una carta, o una tua pedina.') : 'Non ti resta niente da giocare: «Fine turno».', 'g-tocca-a-te');
    if (sel.armato && !sel.azione) return scrivi('Fate Die: ora tocca l’azione da potenziare.', 'g-tocca-a-te');
    if (!sel.azione) return scrivi('Tocca un’azione stampata sulla carta.', 'g-tocca-a-te');
    if (daScegliere()) return scrivi('Scegli quale, col bottone sotto la carta.', 'g-tocca-a-te');
    const st = passo();
    if (st.fine) return scrivi('…');
    if (st.completi.length) b(P.basta(st.chiedi[0]), () => finisci(st.completi), 'g-acceso', 'basta');
    const h = sel.sorvolo;
    if (h && st.chiedi[0].tipo === 'pezzo') {
      const k = st.chiedi.find((z) => z.tipo === 'pezzo' && z.lato === h.lato && z.u === h.u);
      if (k && k.chi === 'bersaglio') {
        const x = st.mosse.find((o) => chiaviDi(o).some((z) => z.id === k.id));
        const c = x?.colpi?.find((y) => y.u === h.u && y.lato === h.lato);
        if (c) return scrivi(`${x.nome} su ${testo(nomeUnita(h.lato, h.u))}: serve ${P.serve(c.serve)}, ${P.nDadi(c.dadi)}, ${P.percento(c.p)}.${c.guardia ? ' Lo protegge una guardia.' : ''}`, 'g-tocca-a-te');
      }
    }
    // where the next click can be skipped, say so
    const subito = !st.avanti.length ? '' : st.avanti.every((z) => z.k.tipo === 'casella') ? ' O tocca subito la casella.' : ' O tocca subito il bersaglio o la casella.';
    scrivi(P.chiedi(st.chiedi[0], nomeAzione(), st.fatte.filter((id) => id.startsWith('c')).length, st.completi.length > 0) + subito, 'g-tocca-a-te');
  }

  function bottoniTurno() {
    const box = q('.g-turno-bottoni');
    box.replaceChildren();
    if (spettatore) return;
    const b = (testoB, fai, classe = '', x_ = '') => { const x = da(`<button class="g-bottone ${classe}" data-x="${x_}">${testoB}</button>`); x.onclick = fai; box.append(x); return x; };
    if (vista.annulla) b('↶<span class="g-solo-largo"> Annulla</span>', () => { sel = null; manda({ t: 'annulla' }); }, 'g-bottone-2 g-bottone-piccolo', 'annulla').setAttribute('aria-label', 'Annulla');
    if (mossaMia() && !tiroAperto() && !vista.domanda && !dadoDaTirare() && !opz().some((o) => o.pendente)) {
      const utili = opz().some((o) => o.nome !== 'Hunker');
      const chiede = confermaFine && Date.now() - confermaFine < 4000;
      b(chiede ? 'Confermi?' : 'Fine turno', (e) => {
        if (e.detail > 1) return;       // a double click does not answer its own question
        if (utili && !(confermaFine && Date.now() - confermaFine < 4000)) { confermaFine = Date.now(); bottoniTurno(); setTimeout(() => { confermaFine = 0; if (vista) bottoniTurno(); }, 4000); return; }
        confermaFine = 0; sel = null; attorePrima = -1; manda({ t: 'fine-turno' });
      }, chiede ? 'g-bottone-4' : utili ? '' : 'g-acceso', 'fine-turno');
    }
  }

  // ---------------------------------------------------------------- what happens between two views
  // on the header, not on the map: for a second it covers the opponent's cards and nothing that is being played
  function striscia(html, classe = '', ms = 1500) {
    const s = da(`<div class="g-striscia ${classe}">${html}</div>`);
    q('.g-su').append(s);
    const via = () => s.remove();
    s.onclick = via;
    setTimeout(via, ms);
  }
  function eventi(prima, v) {
    const a = prima.stato, b = v.stato;
    if (!a || !b) return;
    if (b.round !== a.round) striscia(`<span class="g-stencil">Round ${b.round}</span>`, 'g-striscia-round', 1300);
    if (a.fase === 'puntata' && b.fase !== 'puntata') rivelazione(b);
    else if (b.fase === 'turno' && (a.tocca !== b.tocca || a.fase !== 'turno') && b.tocca === io && !spettatore) { striscia('<span class="g-stencil">Il tuo turno</span>', 'g-striscia-turno', 1200); suona('turno'); }
    const mossa = v.ultimaMossa;
    if (mossa && mossa.n !== (prima.ultimaMossa?.n ?? 0) && mossa.carta >= 0 && (spettatore || mossa.lato !== io)) { mostraGiocata(mossa); suona('carta'); }
    const posti = (s) => s.lati.map((l) => l.pedine.map((p) => `${p.u}@${p.t}`).join()).join('|');
    const segni = (s) => s.lati.map((l) => [l.segni.join(''), l.portali.join(), l.mine.join(), l.fumo.join()].join('/')).join('|');
    if (posti(a) !== posti(b)) suona('pedina');
    if (segni(a) !== segni(b)) suona('segnalino');
    // at the end of the game a die nobody rolled is shown as it lies: it does not roll by itself
    for (const i of [0, 1]) if (v.fase !== 'fine' && prima.dadoCoperto?.[i] && !v.dadoCoperto?.[i]) {
      requestAnimationFrame(() => {
        const f = q('.g-lato-giocatori').children[i === io ? 1 : 0]?.querySelector('.g-fato-suo');
        const s = f?.querySelector('svg');
        if (s) { const box = da('<span class="g-fato-gira"></span>'); s.replaceWith(box); tira(box, fato, v.stato.lati[i].dado, 750); }
      });
    }
  }
  // the other player's card turns up beside the map, with the action they took marked on it
  function mostraGiocata(m) {
    const nera = defCarta(m.lato, m.carta) !== carte.fazioni[m.lato].carte[m.carta];
    const c = carta(sigle[m.lato], m.carta, { nera });
    celle(c).righe.find((r) => r.nome === nomeSullaCarta(m.azione, c))?.el.classList.add('g-cella-scelta');
    // in the column of my own card when that is free, else small in a corner of the map
    const dock = q('.g-dock'), libera = !dock.childElementCount && dock.offsetWidth > 180;
    giocata(q(libera ? '.g-centro' : '.g-mappa-box'), c, q(m.lato === io ? '.g-mano' : '.g-mano-sua')?.getBoundingClientRect());
  }
  function rivelazione(s) {
    const box = da('<div class="g-rivela"></div>');
    for (const i of [altro, io]) {
      const k = s.lati[i].puntata;
      const colonna = da(`<figure><figcaption>${testo(nome(i))}${s.iniziativa === i ? ' · <b>iniziativa</b>' : ''}</figcaption></figure>`);
      colonna.prepend(k >= 0 ? carta(sigle[i], k) : da(`<div class="g-nessuna g-tenue">nessuna carta</div>`));
      if (s.iniziativa === i) colonna.classList.add('g-vince');
      box.append(colonna);
    }
    const velo = da('<div class="g-velo-leggero"></div>');
    velo.append(box);
    q('.g-mappa-box').append(velo);
    gira([...box.querySelectorAll('.tue')]);
    suona('carte', 2);
    const via = () => velo.remove();
    velo.onclick = via;
    setTimeout(via, 2600);
  }

  async function mostra(v) {
    // two rolls in a row: the next window opens a moment after the first has closed, even with motion reduced, or
    // the click that closed the first would seem to have done nothing
    const altroTiro = v.tiro || (v.ultimoTiro && v.ultimoTiro.n !== visto.tiro);
    const manca = tiroChiuso + 300 - performance.now();
    if (altroTiro && manca > 0) await new Promise((ok) => setTimeout(ok, manca));
    const prima = vista;
    if (v.ultimoTiro && prima?.stato && v.ultimoTiro.n !== visto.tiro) { visto.tiro = v.ultimoTiro.n; await animaTiro(v.ultimoTiro); }
    else if (v.ultimoTiro) visto.tiro = v.ultimoTiro.n;
    const foto = prima?.stato && v.stato ? fotografa(el) : null;
    vista = v;
    if (inAttesa && v.passo !== inAttesa.passo) libera();
    if (prima && (prima.fase !== v.fase || prima.stato?.tocca !== v.stato?.tocca || prima.stato?.round !== v.stato?.round)) { sel = null; attorePrima = -1; confermaFine = 0; }
    if (sel?.opzione && prima && v.seq !== prima.seq) { sel = { carta: sel.carta, indice: sel.indice, azione: null, fatte: [] }; attorePrima = -1; }
    disegna();
    if (foto) { const m = muovi(el, foto); if (m.arrivate) suona('carte', m.arrivate); if (m.lasciate) suona('carta'); }
    if (prima) eventi(prima, v);
    if (v.fase === 'fine' && !v.tiro && !finitaMostrata) { finitaMostrata = true; suona(spettatore || v.stato.vincitore === io ? 'vittoria' : 'sconfitta'); setTimeout(() => ctx.finita(v), 900 * PAUSA()); }
  }
  async function smaltisci() {
    occupato = true;
    while (coda.length) await mostra(coda.shift());
    occupato = false;
  }

  return {
    elemento: el,
    aggiorna(v) { coda.push(v); if (!occupato) smaltisci().catch((e) => { occupato = false; console.error(e); }); },
    errore(t, vecchia = false) { libera(); flash(t, vecchia); },
    libera,
    // a game gone through step by step: what the step before put over the table goes away before the next one
    fermo: () => !occupato && !coda.length,      // nothing left to show
    coperto: () => !!q('.g-velo-leggero'),       // the two cards offered for the initiative are still up
    sgombra() { for (const x of el.querySelectorAll('.g-striscia, .g-velo-leggero, .g-giocata')) x.remove(); chiudiEsito?.(); },
    bottoni(lista) { q('.g-lato-bottoni').replaceChildren(...lista); },
    vista: () => vista,
    distruggi() { chiudiFinestra(); clearTimeout(timerAvviso); removeEventListener('resize', alRidimensionare); el.remove(); },
  };
}
