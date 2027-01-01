// One game as the host sees it: who may do what now, what each viewer may know, and the record that saves it.
// No Node here: the same module runs in the server and in the page that plays against the bot.
// The game is the seed plus the list of choices; replaying them on a fresh engine gives the same state.
// A viewer never receives the other player's hand: everything sent comes from stato(chi) of the engine.

export const VERSIONE = '0.8.0';
export const NOME_GIOCO = 'Undaunted 40K';

export const SIGLE = ['SM', 'ORK', 'NEC', 'DRU', 'TAU', 'CHA', 'AEL', 'TYR', 'AM'];
export const NOMI_FAZIONI = { SM: 'Space Marines', ORK: 'Orks', NEC: 'Necrons', DRU: 'Drukhari', TAU: 'T’au Empire', CHA: 'Chaos', AEL: 'Aeldari', TYR: 'Tyranids', AM: 'Astra Militarum' };
export const MAPPA_DI_SCENARIO = { 1: 0, 2: 1, 4: 2, 6: 3, 12: 4, 3: 5, 5: 6, 7: 7, 8: 8, 9: 9, 10: 10, 11: 11, 13: 12, 14: 13, 15: 14 };
// what can be played in this round of work (the others are shown greyed out)
export const PRONTI = { scenari: Object.keys(MAPPA_DI_SCENARIO).map(Number).sort((a, b) => a - b), fazioni: SIGLE };
export const VELOCITA = { lento: 1700, normale: 950, veloce: 420, subito: 40 };
export const LIVELLI = ['facile', 'normale', 'difficile'];      // the three bots of the engine, by number

const TIPI_DOMANDA = ['perdita', 'guardia', 'casella', 'fiammata', 'ascensione', 'evacuazione', 'bombardamento', 'variante', 'entrata', 'gruppo', 'esarca'];
const MOTIVI = ['', 'obiettivi', 'Full Rout', 'obiettivi tenuti', 'carte finite', 'nessun vincitore'];
const COSE = { attacco: 'l’attacco', mina: 'la mina', overwatch: 'l’Overwatch', bombardamento: 'il bombardamento' };
const ZONE = ['dalla mano', 'dagli scarti', 'dal mazzo', 'quella offerta', 'evacuata'];
const CAMPI = ['k', 'card', 'u', 'place', 'x', 'lo', 'hi', 'sq', 'tu', 'tt', 'ct', 'np', 'k2', 'x2', 'rem', 'cost', 'src', 'p0', 'p1', 'p2', 'mask', 'up', 'tor', 'pend', 'port', 'mv', 'extra', 'row', 'mvfrom', 'mvx', 'mvf'];

/** Reads the record of a move ("o 1,2,... r:3,4"). */
export function leggiMossa(record) {
  if (!record.startsWith('o ')) return null;
  const [, campi, ...altro] = record.split(' ');
  const v = campi.split(',').map(Number);
  const m = Object.fromEntries(CAMPI.map((c, i) => [c, v[i]]));
  m.via = [m.p0, m.p1, m.p2].slice(0, m.np);
  const r = altro.find((a) => a.startsWith('r:'));
  m.reclute = r ? r.slice(2).split(',').map(Number) : [];
  return m;
}

const casuale = () => crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
const errore = (testo) => ({ errore: testo });
/** «2», «2 e 4», «2, 4 e 9». */
const elenca = (v) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} e ${v.at(-1)}`);

export class Partita {
  /** motore: a fresh copy of the engine; mazzi: the approved decks as text; dati: the saved record. */
  constructor(motore, mazzi, dati) {
    this.motore = motore;
    this.mazzi = mazzi;
    this.d = dati;
    this.seq = 1;
    this.ultimo = null;          // the events of the last step, released one roll at a time
    this.ultimoTiro = null;
    this.ultimaMossa = null;
    this.domandaPrep = null;
    this.presenti = { 0: 0, 1: 0, s: [] };
    if (dati.fase !== 'attesa') this.ricostruisci();
  }

  // `semeProva` is for the tests only, so that a game can be played again the same way
  static nuova(motore, mazzi, imp, id, semeProva = null) {
    const scenario = Number(imp.scenario);
    if (!(scenario in MAPPA_DI_SCENARIO)) throw new Error('scenario sconosciuto');
    const lato = imp.lato === 1 ? 1 : 0;
    const contro = imp.contro === 'bot' ? 'bot' : 'amico';
    const posti = [0, 1].map(() => ({ nome: null, fazione: null, bot: false, pronto: false }));
    posti[lato] = { nome: pulisci(imp.nome, 24) || 'Player ' + (lato + 1), fazione: fazioneValida(imp.fazione), bot: false, pronto: false };
    const livello = [0, 1, 2].includes(imp.livello) ? imp.livello : 1;
    if (contro === 'bot') posti[1 - lato] = { nome: 'Bot ' + LIVELLI[livello], fazione: fazioneValida(imp.fazioneBot) || (posti[lato].fazione === 'SM' ? 'NEC' : 'SM'), bot: true, pronto: true };
    const dati = {
      formato: 1, versione: VERSIONE, id, creata: new Date().toISOString(), scenario, mappa: MAPPA_DI_SCENARIO[scenario],
      contro, velocita: 'normale', livello, regole: pulisci(imp.regole, 2000), obiettivo: pulisci(imp.obiettivo, 500), ospite: lato,
      posti, fase: 'attesa', seme: 0, risposte: '', comandi: [], sospesa: null, tiriVisti: 0, dadoCoperto: [true, true],
      annullabili: { lato: -1, n: 0 }, registro: [], moduli: [], spettatori: [], inizio: null, fine: null, passo: 0,
    };
    const p = new Partita(motore, mazzi, dati);
    p.semeProva = semeProva;
    if (contro === 'bot') { if (!posti[lato].fazione) throw new Error('scegli la tua fazione'); posti[lato].pronto = true; p.prepara(); }
    return p;
  }

  dati() { return this.d; }

  // `passo` numbers the state of the game, and is saved with it: a command says which state it was decided on, so that
  // one from a second tab, a slow line or a double click is never carried out on a state its player has not seen
  cambiato() { this.d.passo = (this.d.passo ?? 0) + 1; this.seq++; }

  // ---------------------------------------------------------------- who is here
  entra(ruolo, nome) {
    nome = pulisci(nome, 24);
    if (ruolo === 's') {
      let n = nome || 'Spettatore';
      for (let i = 2; this.presenti.s.includes(n); i++) n = `${nome || 'Spettatore'} ${i}`;
      this.presenti.s.push(n);
      if (!this.d.spettatori.includes(n)) this.d.spettatori.push(n);
      this.seq++;
      return n;
    }
    const p = this.d.posti[ruolo];
    if (nome && (!p.nome || this.d.fase === 'attesa')) p.nome = nome;
    if (!p.nome) p.nome = 'Player ' + (ruolo + 1);
    this.presenti[ruolo]++;
    this.seq++;
    return p.nome;
  }
  lascia(ruolo, nome) {
    if (ruolo === 's') { const i = this.presenti.s.indexOf(nome); if (i >= 0) this.presenti.s.splice(i, 1); }
    else if (this.presenti[ruolo] > 0) this.presenti[ruolo]--;
    this.seq++;
  }

  // ---------------------------------------------------------------- the engine
  umani() { return (this.d.posti[0].bot ? 0 : 1) | (this.d.posti[1].bot ? 0 : 2); }

  chiamaNuova() {
    const d = this.d, f = d.posti.map((p) => SIGLE.indexOf(p.fazione));
    const r = this.motore.nuova(d.seme, d.mappa, f[0], f[1], this.umani(), this.mazzi, d.risposte);
    if (!r.ok) throw new Error(r.errore);
    this.carte = this.motore.carte();
    this.mappa = this.motore.mappa();
    return r;
  }

  prepara() {
    const d = this.d;
    d.seme = this.semeProva ?? casuale(); d.risposte = ''; d.comandi = []; d.sospesa = null; d.registro = []; d.annullabili = { lato: -1, n: 0 };
    this.avviaPreparata();
  }
  avviaPreparata() {
    const d = this.d, r = this.chiamaNuova();
    this.cambiato();
    if (!r.fatto) { d.fase = 'preparazione'; this.domandaPrep = r.domande[0]; return; }
    d.fase = 'gioco'; this.domandaPrep = null; d.dadoCoperto = [true, true]; d.tiriVisti = 0; d.inizio = d.inizio || new Date().toISOString();
    this.ultimo = { eventi: r.eventi, dadi: [], pos: 0, loggati: 0 };
    this.rilascia(null);
  }

  /** Rebuilds the engine from the record: after a restart, and to take a move back. */
  ricostruisci() {
    const d = this.d;
    const r = this.chiamaNuova();
    if (!r.fatto) { d.fase = 'preparazione'; this.domandaPrep = r.domande[0]; return; }
    this.ultimo = { eventi: r.eventi, dadi: [], pos: 0, loggati: r.eventi.length };
    for (let n = 0; n < d.comandi.length; n++) {
      const c = d.comandi[n], e = this.motore.scegli(c.lato, c.mossa, c.risposte);
      if (!e.ok || !e.fatto) throw new Error(`la partita salvata non si ricostruisce (mossa ${n + 1}: ${e.errore || 'manca una risposta'})`);
      const dadi = indiciDadi(e.eventi);
      this.ultimo = { eventi: e.eventi, dadi, pos: n === d.comandi.length - 1 ? Math.min(d.tiriVisti, dadi.length) : dadi.length, loggati: e.eventi.length };
    }
    if (d.sospesa) {
      const s = d.sospesa, e = this.motore.scegli(s.lato, s.mossa, s.risposte);
      if (!e.ok || e.fatto) { d.sospesa = null; return; }
      s.domanda = e.domanda;
      const dadi = indiciDadi(e.eventi);
      this.ultimo = { eventi: e.eventi, dadi, pos: Math.min(s.visti, dadi.length), loggati: s.loggati };
    }
  }

  // ---------------------------------------------------------------- the state that is shown
  indiceIstantanea() {
    const u = this.ultimo;
    if (u && u.pos < u.dadi.length) return u.eventi[u.dadi[u.pos]].istantanea;
    return this.d.sospesa ? -2 : -1;
  }
  quadro() { return this.motore.stato(2, this.indiceIstantanea()); }
  tiroAperto() {
    const u = this.ultimo;
    return u && u.pos < u.dadi.length ? u.eventi[u.dadi[u.pos]] : null;
  }

  // ---------------------------------------------------------------- names and the written record
  chi(lato) { return this.d.posti[lato].nome || `Player ${lato + 1}`; }
  nomeUnita(lato, u, quadro) {
    const p = quadro?.lati[lato].pedine.find((x) => x.u === u);
    if (p) return p.nome;
    return this.carte.fazioni[lato].unita[u]?.nome ?? '?';
  }
  // the name printed on the card: the engine's own names also tell the variants apart, which no card does
  nomeCarta(lato, k) {
    const c = this.carte.fazioni[lato].carte[k];
    if (!c) return '?';
    return c.nome === 'FOG' ? 'Fog of War' : c.unita || c.nome.replace(/ \([^)]*\)$/, '');
  }
  casella(t) { return this.mappa.caselle[t]?.nome ?? '?'; }

  scrivi(testo, lato = null, tipo = 'fatto') {
    const q = this.motore.stato(2);
    this.d.registro.push({ r: q.round, l: lato, x: testo, t: tipo, c: this.comandoCorrente ?? -1 });
  }

  descrivi(lato, record, quadro) {
    if (record === 'f') return { testo: 'finisce il turno' };
    const m = leggiMossa(record);
    if (!m) return { testo: record };
    const nome = m.card >= 0 ? this.nomeCarta(lato, m.card) : (this.carte.fazioni[lato].sigla === 'ORK' ? 'WAAAGH!' : 'Pain');
    const azione = this.carte.tipi[m.k] ?? '?';
    const chiMuove = azione === 'Guide' || azione === 'Teleport' ? m.tu : m.u;
    let testo = `${nome}: ${azione}${m.x > 0 && azione !== 'Skip' ? ' ' + m.x : ''}`;
    if (chiMuove >= 0 && azione !== 'Skip') { const u = this.nomeUnita(lato, chiMuove, quadro); if (u !== nome) testo += ` con ${u}`; }
    // a passed-up step, in words: and of Synaptic Surge, which asks for each counter in turn, whose step it was
    if (azione === 'Skip') { const o = quadro?.lati[lato].ordine; testo = `${nome}: ${o?.tipo === 'sinapsi' ? `${this.nomeUnita(lato, o.x, quadro)}, mossa saltata` : 'salta'}`; }
    const nemico = 1 - lato;
    const attacco = /Attack|Charge|Breach|Flame|Pierce|Demo|Grenade|Bomb|Suppress|Assault|Push|Pull/.test(azione);
    // for some actions the two targets are not "enemy unit, tile": cards to repeat, two enemy units, a unit of yours
    const nemiche = azione === 'Markerlight' || azione === 'Oath' || azione === 'Poison Recon', tue = azione === 'Dark Pact' || azione === 'Fighting Juice';
    const bersagli = azione === 'Inspire' || azione === 'Force' ? [m.tu, m.tt].filter((k) => k >= 0).map((k) => this.nomeCarta(lato, k))
      : nemiche || tue ? [m.tu, m.tt].filter((u) => u >= 0).map((u) => this.nomeUnita(nemiche ? nemico : lato, u, quadro)) : null;
    if (bersagli) { if (bersagli.length) testo += ` su ${bersagli.join(' e ')}`; }
    else if (attacco && m.tu >= 0) testo += ` su ${this.nomeUnita(nemico, m.tu, quadro)}`;
    else if (m.tt >= 0) testo += ` su ${this.casella(m.tt)}`;
    return { testo, lato, carta: m.card, k: m.k, azione, riga: m.row, u: chiMuove, via: m.via, tu: attacco ? m.tu : -1, tt: bersagli ? -1 : m.tt };
  }

  registraEvento(ev, quadro) {
    if (ev.t === 'round') this.scrivi(`Round ${ev.n}`, null, 'round');
    else if (ev.t === 'turno') this.scrivi(`Turno di ${this.chi(ev.lato)}`, ev.lato, 'turno');
    else if (ev.t === 'rivela') {
      const q = this.motore.stato(2);
      const testo = [0, 1].map((i) => {
        const k = ev.puntate[i];
        return k >= 0 ? `${this.chi(i)} offre ${this.nomeCarta(i, k)} (${this.carte.fazioni[i].carte[k].init})` : `${this.chi(i)} non offre carte`;
      }).join(', ');
      this.scrivi(`${testo}. Iniziativa a ${this.chi(ev.iniziativa)}.`, ev.iniziativa, 'iniziativa');
      if (ev.cambio) this.d.dadoCoperto = [true, true];
      void q;
    } else if (ev.t === 'dado') {
      const bersaglio = ev.u >= 0 ? this.nomeUnita(ev.lato, ev.u, quadro) : 'il Portal';
      this.scrivi(`${this.chi(ev.chi)} tira per ${COSE[ev.cosa] ?? ev.cosa} su ${bersaglio}: serve ${Math.min(ev.serve, 10)}, esce ${elenca(ev.valori)} → ${ev.colpito ? 'colpito' : 'mancato'}`, ev.chi, ev.colpito ? 'colpito' : 'mancato');
    } else if (ev.t === 'persa') {
      this.scrivi(`${this.chi(ev.lato)} perde una carta ${this.nomeCarta(ev.lato, ev.carta)} (${ZONE[ev.zona] ?? ''})`, ev.lato, 'persa');
    } else if (ev.t === 'nota' && ev.x.startsWith('die|')) {
      this.scrivi(`${this.chi(ev.lato)} usa il Fate Die: ${ev.x.slice(4)}`, ev.lato);
    } else if (ev.t === 'fine') {
      this.d.fase = 'fine';
      this.d.fine = new Date().toISOString();
      this.d.dadoCoperto = [false, false];      // nothing is left to roll: the finished game reads like its replay
      this.scrivi(ev.vincitore >= 0 ? `Fine della partita: vince ${this.chi(ev.vincitore)} (${MOTIVI[ev.motivo] ?? ''})` : 'Fine della partita senza vincitore', ev.vincitore >= 0 ? ev.vincitore : null, 'fine');
    }
  }

  // what changed on the table between two pictures of it
  registraCambi(prima, dopo) {
    if (!prima || !dopo) return;
    for (const i of [0, 1]) {
      const a = new Map(prima.lati[i].pedine.map((p) => [p.u, p])), b = new Map(dopo.lati[i].pedine.map((p) => [p.u, p]));
      for (const [u, p] of a) if (!b.has(u)) this.scrivi(`${p.nome} di ${this.chi(i)} lascia il tabellone`, i, 'fuori');
      for (const [u, p] of b) {
        const q = a.get(u);
        if (!q) { this.scrivi(`${p.nome} di ${this.chi(i)} entra in ${this.casella(p.t)}`, i); continue; }
        if (q.t !== p.t) this.scrivi(`${p.nome}: ${this.casella(q.t)} → ${this.casella(p.t)}`, i, 'mossa');
        if (!q.soppressa && p.soppressa) this.scrivi(`${p.nome} di ${this.chi(i)} è soppressa`, i);
        if (q.soppressa && !p.soppressa) this.scrivi(`${p.nome} si rialza`, i);
        if (!q.rotta && p.rotta) this.scrivi(`${p.nome} di ${this.chi(i)} è in rotta`, i);
        if (q.rotta && !p.rotta) this.scrivi(`${p.nome} torna in combattimento`, i);
      }
      dopo.lati[i].segni.forEach((s, t) => {
        const era = prima.lati[i].segni[t];
        if (s === era) return;
        if (s === 2) this.scrivi(`${this.chi(i)} controlla ${this.casella(t)}`, i, 'controllo');
        else if (s === 1 && era === 0) this.scrivi(`${this.chi(i)} scopre ${this.casella(t)}`, i);
        else if (era === 2) this.scrivi(`${this.chi(i)} perde il controllo di ${this.casella(t)}`, i);
      });
      const pa = prima.lati[i].punti, pb = dopo.lati[i].punti;
      if (pa !== pb) this.scrivi(`${this.chi(i)}: ${pb} ${pb === 1 ? 'punto' : 'punti'} obiettivo`, i, 'punti');
      if (prima.lati[i].stelle !== dopo.lati[i].stelle) this.scrivi(`${this.chi(i)}: ${dopo.lati[i].stelle} ${dopo.lati[i].stelle === 1 ? 'punto' : 'punti'} vittoria`, i, 'punti');
    }
  }

  // writes what has become visible: the events up to the next roll not yet seen, and the changes on the table
  rilascia(prima) {
    const u = this.ultimo;
    const fino = u.pos < u.dadi.length ? u.dadi[u.pos] : u.eventi.length;
    const dopo = this.quadro();
    this.registraCambi(prima, dopo);
    for (let i = u.loggati; i < fino; i++) this.registraEvento(u.eventi[i], dopo);
    u.loggati = Math.max(u.loggati, fino);
    this.cambiato();
  }

  rivelaTiro() {
    const u = this.ultimo, ev = this.tiroAperto(), d = this.d;
    const prima = this.quadro();
    const { istantanea, ...visto } = ev;       // the snapshot number stays here
    this.ultimoTiro = { ...visto, n: d.passo + 1 };      // a number never used before, also after a restart
    this.comandoCorrente = d.sospesa ? d.comandi.length : d.comandi.length - 1;
    this.registraEvento(ev, prima);
    u.loggati = u.dadi[u.pos] + 1;
    u.pos++;
    if (!d.sospesa) d.tiriVisti = u.pos;
    this.rilascia(prima);
    this.segnaSospesa();
  }
  // a move that waits for an answer remembers what has already been shown and written: when the answer comes the
  // move is played again from the start, and nothing must be written twice
  segnaSospesa() {
    const s = this.d.sospesa, u = this.ultimo;
    if (s) { s.visti = u.pos; s.loggati = u.loggati; }
  }

  // ---------------------------------------------------------------- one step
  esegui(lato, mossa, { risposte = [], visti = 0, loggati = 0, bot = false, primaVolta = true } = {}) {
    const d = this.d;
    const prima = this.quadro();
    const e = this.motore.scegli(lato, mossa, risposte);
    if (!e.ok) return errore(e.errore);
    const dadi = indiciDadi(e.eventi);
    this.comandoCorrente = d.comandi.length;
    if (primaVolta && e.record !== 'f' && !e.record.startsWith('p ')) {
      const descr = this.descrivi(lato, e.record, prima);
      this.ultimaMossa = { ...descr, n: d.passo + 1 };
      this.scrivi(`${this.chi(lato)} — ${descr.testo}`, lato, 'azione');
    }
    if (e.record.startsWith('p ') && primaVolta) this.scrivi(`${this.chi(lato)} ha offerto una carta`, lato);
    this.ultimo = { eventi: e.eventi, dadi, pos: Math.min(visti, dadi.length), loggati };
    if (!e.fatto) {
      d.sospesa = { lato, mossa, risposte, domanda: e.domanda, visti: this.ultimo.pos, loggati: this.ultimo.loggati, bot };
      d.annullabili = { lato: -1, n: 0 };
    } else {
      d.sospesa = null;
      d.comandi.push({ lato, mossa: e.record, risposte, bot });
      d.tiriVisti = this.ultimo.pos;
      const annullabile = e.annullabile && !bot && !dadi.length;
      d.annullabili = annullabile ? { lato, n: (d.annullabili.lato === lato ? d.annullabili.n : 0) + 1 } : { lato: -1, n: 0 };
    }
    this.rilascia(prima);
    this.segnaSospesa();
    return {};
  }

  annulla(lato) {
    const d = this.d;
    if (d.fase !== 'gioco' || d.annullabili.lato !== lato || !d.annullabili.n || d.sospesa) return errore('Non si può annullare: sono già usciti dadi o carte nuove, o il turno è cambiato.');
    d.comandi.pop();
    d.registro = d.registro.filter((r) => r.c < d.comandi.length);
    d.annullabili.n--;
    d.tiriVisti = 0;
    this.ultimaMossa = null;
    this.ricostruisci();
    // everything before was already seen, also for whoever opens the saved game again
    this.ultimo.pos = d.tiriVisti = this.ultimo.dadi.length;
    this.cambiato();
    return {};
  }

  // ---------------------------------------------------------------- what people ask for
  comando(ruolo, m) {
    const d = this.d;
    if (m.t === 'modulo') return this.modulo(ruolo, m);
    if (ruolo === 's') return errore('Chi guarda non muove: può solo compilare il modulo all’uscita.');
    if (m.passo !== undefined && m.passo !== (d.passo ?? 0)) return { ...errore('La partita è andata avanti: guarda il tavolo e ripeti, se serve.'), vecchia: true };
    if (m.t === 'velocita') { if (!(m.v in VELOCITA)) return errore('velocità sconosciuta'); d.velocita = m.v; this.seq++; return {}; }
    if (d.fase === 'attesa') return this.inAttesa(ruolo, m);
    if (d.fase === 'preparazione') {
      const q = this.domandaPrep;
      if (m.t !== 'prep') return errore('Prima si finisce la preparazione.');
      if (!q || q.chi !== ruolo) return errore('Questa scelta tocca all’avversario.');
      if (!q.opzioni.includes(m.valore)) return errore('Scelta non valida.');
      d.risposte += `${q.chi},${TIPI_DOMANDA.indexOf(q.tipo)},${q.ctx},${m.valore};`;
      this.avviaPreparata();
      return {};
    }
    if (m.t === 'fato') { if (!d.dadoCoperto[ruolo]) return errore('Il tuo Fate Die è già tirato.'); d.dadoCoperto[ruolo] = false; this.cambiato(); return {}; }
    if (d.fase === 'fine' && !this.tiroAperto()) return errore('La partita è finita.');
    const tiro = this.tiroAperto();
    if (m.t === 'tira') {
      if (!tiro) return errore('Non c’è nessun tiro da fare.');
      if (tiro.chi !== ruolo) return errore(`Questi dadi li tira ${this.chi(tiro.chi)}.`);
      this.rivelaTiro();
      return {};
    }
    if (tiro) return errore(tiro.chi === ruolo ? 'Prima tira i dadi.' : `Prima ${this.chi(tiro.chi)} deve tirare i dadi.`);
    if (m.t === 'scelta') {
      const s = d.sospesa;
      if (!s) return errore('Non c’è nessuna scelta da fare.');
      if (s.domanda.chi !== ruolo) return errore(`Questa scelta tocca a ${this.chi(s.domanda.chi)}.`);
      if (!s.domanda.opzioni.includes(m.valore)) return errore('Scelta non valida.');
      return this.esegui(s.lato, s.mossa, { risposte: [...s.risposte, m.valore], visti: s.visti, loggati: s.loggati, bot: s.bot, primaVolta: false });
    }
    if (d.sospesa) return errore(d.sospesa.domanda.chi === ruolo ? 'Prima fai la scelta richiesta.' : `Aspetta la scelta di ${this.chi(d.sospesa.domanda.chi)}.`);
    if (m.t === 'annulla') return this.annulla(ruolo);
    const s = this.motore.stato(2);
    if (m.t === 'punta') {
      if (s.fase !== 'puntata') return errore('Ora non si offre.');
      if (s.lati[ruolo].haPuntato) return errore('Hai già offerto una carta per l’iniziativa.');
      if (!Number.isInteger(m.carta)) return errore('Carta non valida.');
      return this.esegui(ruolo, 'p ' + m.carta);
    }
    if (s.fase !== 'turno' || s.tocca !== ruolo) return errore(`Non è il tuo turno: tocca a ${this.chi(s.tocca)}.`);
    if (d.dadoCoperto[ruolo]) return errore('Prima tira il tuo Fate Die.');
    if (m.t === 'fine-turno') return this.esegui(ruolo, 'f');
    if (m.t === 'mossa') {
      if (!Number.isInteger(m.i) || m.i < 0) return errore('Mossa non valida.');
      let cmd = 'm ' + m.i;
      const numeri = (a) => Array.isArray(a) && a.length <= 8 && a.every(Number.isInteger);
      if (m.reclute) { if (!numeri(m.reclute)) return errore('Reclute non valide.'); if (m.reclute.length) cmd += ' r:' + m.reclute.join(','); }
      if (m.via) { if (!numeri(m.via)) return errore('Percorso non valido.'); cmd += ' v:' + m.via.join(','); }
      if (m.compagni !== undefined) { if (!Number.isInteger(m.compagni) || m.compagni < 0) return errore('Compagni non validi.'); cmd += ' g:' + m.compagni; }
      return this.esegui(ruolo, cmd);
    }
    return errore('Comando sconosciuto.');
  }

  inAttesa(ruolo, m) {
    const p = this.d.posti[ruolo];
    if (m.t === 'fazione') {
      const f = fazioneValida(m.fazione);
      if (!f) return errore('Fazione non disponibile in questa versione.');
      p.fazione = f; p.pronto = false; this.seq++; return {};
    }
    if (m.t === 'pronto') {
      if (!p.fazione) return errore('Scegli prima la tua fazione.');
      p.pronto = m.v !== false;
      this.seq++;
      if (this.d.posti.every((x) => x.pronto && x.fazione)) this.prepara();
      return {};
    }
    return errore('La partita non è ancora cominciata.');
  }

  modulo(ruolo, m) {
    const d = this.d;
    const campi = ['osservazioni', 'strategia', 'piaciuto', 'migliorare'];
    const voce = { ruolo, nome: pulisci(m.nome, 24) || (ruolo === 's' ? 'Spettatore' : this.chi(ruolo)), quando: new Date().toISOString() };
    for (const c of campi) voce[c] = pulisci(m[c], 4000);
    if (ruolo === d.ospite) {
      if (typeof m.regole === 'string') d.regole = pulisci(m.regole, 2000);
      if (typeof m.obiettivo === 'string') d.obiettivo = pulisci(m.obiettivo, 500);
    }
    if (campi.some((c) => voce[c])) d.moduli.push(voce);
    this.seq++;
    return {};
  }

  // ---------------------------------------------------------------- the steps nobody has to click
  /** The next automatic step, if any: the bot's bid, move, roll, answer or Fate Die. */
  passoBot() {
    const d = this.d;
    if (d.fase !== 'gioco' && !(d.fase === 'fine' && this.tiroAperto())) return null;
    const tiro = this.tiroAperto();
    if (tiro) return d.posti[tiro.chi].bot ? { tipo: 'tiro', fai: () => this.rivelaTiro() } : null;
    for (const i of [0, 1]) if (d.posti[i].bot && d.dadoCoperto[i]) return { tipo: 'fato', fai: () => { d.dadoCoperto[i] = false; this.cambiato(); } };
    if (d.sospesa) {
      const s = d.sospesa;
      if (!d.posti[s.domanda.chi].bot) return null;
      return { tipo: 'scelta', fai: () => this.esegui(s.lato, s.mossa, { risposte: [...s.risposte, s.domanda.predefinita], visti: s.visti, loggati: s.loggati, bot: s.bot, primaVolta: false }) };
    }
    const q = this.motore.stato(2);
    if (q.fase === 'puntata') {
      for (const i of [0, 1]) if (d.posti[i].bot && !q.lati[i].haPuntato) return { tipo: 'punta', lato: i, fai: (mossa) => this.eseguiBot(i, mossa) };
      // Low Morale and Lost Synapse offer themselves for initiative: nobody has to click them
      for (const i of [0, 1]) {
        const k = q.lati[i].haPuntato ? null : this.motore.opzioni(i).obbligata;
        if (k != null) return { tipo: 'obbligata', fai: () => this.esegui(i, 'p ' + k) };
      }
      return null;
    }
    if (q.fase === 'turno' && d.posti[q.tocca].bot) return { tipo: 'mossa', lato: q.tocca, fai: (mossa) => this.eseguiBot(q.tocca, mossa) };
    return null;
  }
  // `mossa` is given when the bot has already thought about it elsewhere (the browser version thinks beside the page)
  eseguiBot(lato, mossa = null) {
    const c = mossa ? { ok: true, mossa } : this.motore.bot(lato, this.d.livello);
    if (!c.ok || !c.mossa) throw new Error('il bot non sa che fare: ' + JSON.stringify(c));
    const r = this.esegui(lato, c.mossa, { bot: true });
    if (r.errore) throw new Error(`il bot ha proposto una mossa non valida (${c.mossa}): ${r.errore}`);
  }
  /** How long to wait before the bot's step, so that a person can follow it. */
  ritardo(passo) {
    const v = VELOCITA[this.d.velocita] ?? VELOCITA.normale;
    return passo.tipo === 'punta' || passo.tipo === 'fato' ? Math.min(v, 300) : passo.tipo === 'tiro' ? Math.round(v * 1.2) : v;
  }

  // ---------------------------------------------------------------- what one viewer sees
  domandaPer(ruolo, q) {
    if (!q) return null;
    if (q.chi === ruolo) return { chi: q.chi, tipo: q.tipo, ctx: q.ctx, copie: q.copie, opzioni: q.opzioni, predefinita: q.predefinita };
    return { chi: q.chi, tipo: q.tipo };
  }

  /** The names of the cards and units and the board: the same for everybody, sent once. */
  statici() {
    if (!this.carte) return null;
    return { carte: this.carte, mappa: this.mappa };
  }

  vista(ruolo) {
    const d = this.d, chi = ruolo === 's' ? 2 : ruolo;
    const v = {
      seq: this.seq, passo: d.passo ?? 0, versione: d.versione, id: d.id, scenario: d.scenario, contro: d.contro, velocita: d.velocita,
      regole: d.regole, obiettivo: d.obiettivo, ospite: d.ospite, fase: d.fase, ruolo,
      posti: d.posti.map((p, i) => ({ nome: p.nome, fazione: p.fazione, bot: p.bot, pronto: p.pronto, connesso: p.bot || this.presenti[i] > 0 })),
      spettatori: [...this.presenti.s],
      registro: d.registro.slice(-300).map(({ r, l, x, t }) => ({ r, l, x, t })),
      moduli: d.moduli.length,
      durata: d.inizio ? Math.round((Date.parse(d.fine ?? new Date().toISOString()) - Date.parse(d.inizio)) / 60000) : null,
    };
    if (d.fase === 'preparazione') v.domanda = this.domandaPer(ruolo, this.domandaPrep);
    if (d.fase !== 'gioco' && d.fase !== 'fine') return v;
    const tiro = this.tiroAperto();
    v.stato = this.motore.stato(chi, this.indiceIstantanea());
    for (const i of [0, 1]) if (d.dadoCoperto[i]) v.stato.lati[i].dado = null;
    // a player is not told that the other has bid: a card that offers itself (Low Morale) would give itself away
    if (ruolo !== 's') v.stato.lati[1 - ruolo].haPuntato = false;
    v.dadoCoperto = d.dadoCoperto;
    if (tiro) v.tiro = { chi: tiro.chi, lato: tiro.lato, u: tiro.u, serve: tiro.serve, dadi: tiro.dadi, p: tiro.p, cosa: tiro.cosa };
    v.ultimoTiro = this.ultimoTiro;
    v.ultimaMossa = this.ultimaMossa;
    if (tiro) return v;
    if (d.sospesa) { v.domanda = this.domandaPer(ruolo, d.sospesa.domanda); return v; }
    if (ruolo !== 's' && d.fase === 'gioco' && !d.posti[ruolo].bot) {
      const s = this.motore.stato(2);
      if ((s.fase === 'puntata' && !s.lati[ruolo].haPuntato) || (s.fase === 'turno' && s.tocca === ruolo && !d.dadoCoperto[ruolo])) v.opzioni = this.motore.opzioni(ruolo);
      v.annulla = d.annullabili.lato === ruolo && d.annullabili.n > 0;
    }
    return v;
  }
}

function indiciDadi(eventi) { const out = []; eventi.forEach((e, i) => { if (e.t === 'dado') out.push(i); }); return out; }
function pulisci(t, n) { return typeof t === 'string' ? t.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n) : ''; }
function fazioneValida(f) { return PRONTI.fazioni.includes(f) ? f : null; }
