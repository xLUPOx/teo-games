// The memory of the games: going through a finished one again from its record alone, its numbers, and the numbers of
// all of them together. No Node here: the page imports this module as it is (the browser version as rivista.js).
// These are numbers to read: nothing here changes a card or a rule.
import { Partita, MAPPA_DI_SCENARIO, SIGLE, NOMI_FAZIONI, NOME_GIOCO } from './partite.mjs';

export const CAMPI = [['osservazioni', 'Osservazioni'], ['strategia', 'La strategia di chi ha vinto'], ['piaciuto', 'Cosa è piaciuto'], ['migliorare', 'Da migliorare']];
const COME = ['', 'ha raggiunto gli obiettivi', 'Full Rout', 'ha tenuto gli obiettivi', 'ha finito le carte', 'nessun vincitore'];

const intero = (v, da, a) => Number.isInteger(v) && v >= da && v <= a;
const stringa = (v, n) => typeof v === 'string' && v.length <= n;
const pulisci = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n) : '');
const data = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);

// ---------------------------------------------------------------- the record
/** A record, also one read from a file: only what is needed to play it again, checked. Throws saying why not. */
export function controlla(r) {
  const no = (perche) => { throw new Error(perche); };
  if (!r || typeof r !== 'object' || r.formato !== 1) no('Questo non è il file di una partita di questo gioco.');
  if (r.fase !== 'fine') no('Si rivedono solo le partite finite: prima le mani sono segrete.');
  if (!(r.scenario in MAPPA_DI_SCENARIO) || r.mappa !== MAPPA_DI_SCENARIO[r.scenario]) no('Lo scenario di questa partita non c’è.');
  if (!Array.isArray(r.posti) || r.posti.length !== 2 || !r.posti.every((p) => p && SIGLE.includes(p.fazione))) no('Le fazioni di questa partita non ci sono.');
  const risposte = (c) => c.risposte === undefined || (Array.isArray(c.risposte) && c.risposte.length <= 200 && c.risposte.every(Number.isInteger));
  if (!intero(r.seme, 0, 0xffffffff) || !stringa(r.risposte, 4000) || !Array.isArray(r.comandi) || r.comandi.length > 6000
    || !r.comandi.every((c) => c && (c.lato === 0 || c.lato === 1) && stringa(c.mossa, 200) && risposte(c))) no('Il file è rovinato: le mosse non si leggono.');
  return {
    formato: 1, versione: pulisci(r.versione, 20), id: pulisci(r.id, 40).replace(/[^\w-]/g, ''), creata: data(r.creata) ?? new Date(0).toISOString(), inizio: data(r.inizio), fine: data(r.fine),
    scenario: Number(r.scenario), mappa: r.mappa, contro: r.contro === 'bot' ? 'bot' : 'amico', livello: intero(r.livello, 0, 2) ? r.livello : 1, ospite: r.ospite === 1 ? 1 : 0,
    posti: r.posti.map((p, i) => ({ nome: pulisci(p.nome, 24) || `Player ${i + 1}`, fazione: p.fazione, bot: !!p.bot, pronto: true })),
    regole: pulisci(r.regole, 2000), obiettivo: pulisci(r.obiettivo, 500),
    spettatori: (Array.isArray(r.spettatori) ? r.spettatori : []).slice(0, 50).map((n) => pulisci(n, 24)),
    moduli: (Array.isArray(r.moduli) ? r.moduli : []).slice(0, 200).map((m) => ({ nome: pulisci(m?.nome, 24), quando: data(m?.quando), ...Object.fromEntries(CAMPI.map(([c]) => [c, pulisci(m?.[c], 4000)])) })),
    seme: r.seme, risposte: r.risposte, comandi: r.comandi.map((c) => ({ lato: c.lato, mossa: c.mossa, risposte: c.risposte ?? [], bot: !!c.bot })),
  };
}

const minuti = (d) => (d.inizio && d.fine ? Math.max(1, Math.round((Date.parse(d.fine) - Date.parse(d.inizio)) / 60000)) : null);
/** What a list of games says of one of them, from its written record (no need to play it again). */
export function riassunto(d) {
  const registro = d.registro ?? [];
  const fine = registro.findLast((x) => x.t === 'fine');
  return { vincitore: fine && Number.isInteger(fine.l) ? fine.l : -1, round: registro.at(-1)?.r ?? 0, minuti: minuti(d), moduli: (d.moduli ?? []).length };
}

// ---------------------------------------------------------------- going through a game again
const vuoti = () => [0, 1].map(() => ({ azioni: 0, tipi: {}, unita: {}, tiri: 0, colpi: 0, attesi: 0, perse: 0, iniziativa: 0, conquiste: 0, uscite: 0, fato: 0 }));

export class Rivista {
  /** carica: gives a new copy of the engine; mazzi: the decks as text; dati: a record that `controlla` has passed. */
  constructor(carica, mazzi, dati) {
    this.carica = carica;
    this.mazzi = mazzi;
    this.dati = dati;
    this.p = null;
    this.passi = [];        // one for each step: what happened, and in which round
    this.viste = [];        // one for each step: the table, so that any step is shown at once, also going back
    this.numeri = null;
  }

  /** Plays it through once: the steps with what happened in each, and the numbers. */
  async prepara() {
    await this.daCapo();
    const lati = vuoti(), punti = [];
    let lette = 0, mossa = null;
    const unita = (lato, u) => (lati[lato].unita[u] ??= { azioni: 0, perse: 0 });
    const conta = (eventi) => {
      const q = this.p.motore.stato(2);
      for (const e of eventi) {
        if (e.t === 'dado') { const x = lati[e.chi]; x.tiri++; x.colpi += e.colpito ? 1 : 0; x.attesi += e.p; }
        else if (e.t === 'persa') { lati[e.lato].perse++; if (e.u >= 0) unita(e.lato, e.u).perse++; }
        else if (e.t === 'rivela' && e.iniziativa >= 0) lati[e.iniziativa].iniziativa++;
        else if (e.t === 'nota' && String(e.x).startsWith('die|')) lati[e.lato].fato++;
        else if (e.t === 'round' && e.n > 1) punti.push({ round: e.n - 1, punti: q.lati.map((l) => l.punti), stelle: q.lati.map((l) => l.stelle) });
      }
    };
    // what happened in this step, and the table as it stands after it (the written record is kept once, not in each)
    const segna = () => {
      const nuove = this.p.d.registro.slice(lette);
      lette = this.p.d.registro.length;
      this.passi.push({ round: nuove.at(-1)?.r ?? this.passi.at(-1)?.round ?? 1, righe: nuove.map((x) => x.x), lato: nuove.find((x) => x.l !== null)?.l ?? null });
      const { registro, ...tavolo } = this.p.vista('s');
      this.viste.push({ tavolo: JSON.stringify(tavolo), righe: lette });
    };
    conta(this.p.ultimo.eventi);
    this.passi = []; this.viste = [];
    segna();
    for (;;) {
      const prima = this.k;
      if (!this.avanti()) break;
      if (this.k > prima) {       // a move: all of its events are there, the rolls still to be shown too
        conta(this.p.ultimo.eventi);
        const m = this.p.ultimaMossa;
        if (m && m.n !== mossa) {
          mossa = m.n;
          const x = lati[m.lato];
          x.azioni++;
          x.tipi[m.azione] = (x.tipi[m.azione] ?? 0) + 1;
          if (m.u >= 0) unita(m.lato, m.u).azioni++;
        }
      }
      segna();
    }
    const q = this.p.motore.stato(2), registro = this.p.d.registro;
    for (const r of registro) {
      if (r.l === null) continue;
      if (r.t === 'controllo') lati[r.l].conquiste++;
      if (r.t === 'fuori') lati[r.l].uscite++;
    }
    const nomi = this.p.carte.fazioni.map((f) => f.unita.map((u) => u.nome));
    for (const i of [0, 1]) {
      // units with several counters of the same name are read together
      const insieme = {};
      for (const [u, x] of Object.entries(lati[i].unita)) {
        const n = (insieme[nomi[i][u] ?? '?'] ??= { azioni: 0, perse: 0 });
        n.azioni += x.azioni; n.perse += x.perse;
      }
      lati[i].unita = Object.entries(insieme).map(([nome, x]) => ({ nome, ...x })).sort((a, b) => b.azioni - a.azioni || b.perse - a.perse);
      lati[i].punti = q.lati[i].punti;
      lati[i].stelle = q.lati[i].stelle;
    }
    punti.push({ round: q.round, punti: q.lati.map((l) => l.punti), stelle: q.lati.map((l) => l.stelle) });
    this.numeri = { lati, punti, vincitore: q.vincitore, motivo: q.motivo, round: q.round, minuti: minuti(this.dati) };
    return this;
  }

  /** A new engine and the game at its start. */
  async daCapo() {
    const d = this.dati;
    const p = new Partita(await this.carica(), this.mazzi, {
      ...d, posti: d.posti.map((x) => ({ ...x })), fase: 'attesa', comandi: [], registro: [], sospesa: null, tiriVisti: 0,
      dadoCoperto: [false, false], annullabili: { lato: -1, n: 0 }, passo: 0, velocita: 'normale',
    });
    p.avviaPreparata();
    if (p.d.fase === 'preparazione') throw new Error('Il file è rovinato: mancano le scelte di preparazione.');
    p.d.dadoCoperto = [false, false];
    p.presenti = { 0: 1, 1: 1, s: [] };
    this.p = p; this.k = 0;
  }

  /** One step on, as it happened: the next roll, the answer to a question, or the next move. False at the end. */
  avanti() {
    const p = this.p;
    const guasta = () => new Error(`La mossa ${this.k + 1} non si può rifare: la partita è di un’altra versione del gioco, o il file è rovinato.`);
    if (p.tiroAperto()) p.rivelaTiro();
    else {
      const c = this.dati.comandi[this.k], s = p.d.sospesa;
      if (!c) return false;
      let r;
      if (s) {
        const valore = c.risposte[s.risposte.length];
        if (valore === undefined) throw guasta();
        r = p.esegui(s.lato, s.mossa, { risposte: [...s.risposte, valore], visti: s.visti, loggati: s.loggati, bot: s.bot, primaVolta: false });
      } else r = p.esegui(c.lato, c.mossa, { bot: c.bot });
      if (r.errore) throw guasta();
      if (!p.d.sospesa) this.k++;
    }
    p.d.dadoCoperto = [false, false];       // the dice are on the table: nothing is hidden when a game is gone through
    if (p.d.fase === 'fine') p.d.fine = this.dati.fine;
    return true;
  }

  /** The table at step n, as somebody watching sees it: both hands. A new copy each time. */
  vista(n) {
    const v = this.viste[Math.max(0, Math.min(this.viste.length - 1, Math.round(n) || 0))];
    const registro = this.p.d.registro.slice(Math.max(0, v.righe - 300), v.righe).map(({ r, l, x, t }) => ({ r, l, x, t }));
    return { ...JSON.parse(v.tavolo), registro };
  }

  statici() { return this.p.statici(); }
}

// ---------------------------------------------------------------- the report of one game
const quando = (s) => new Date(s).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' });
const pc = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '—');

/** The rows of the numbers of a game, the same on the screen and in the file: [what, side 0, side 1]. */
export function righeNumeri(n) {
  const [a, b] = n.lati;
  const due = (f) => [f(a), f(b)];
  const righe = [
    ['Punti obiettivo', ...due((x) => x.punti)],
    ...(a.stelle || b.stelle ? [['Punti vittoria', ...due((x) => x.stelle)]] : []),
    ['Tessere conquistate', ...due((x) => x.conquiste)],
    ['Iniziativa vinta', ...due((x) => x.iniziativa)],
    ['Azioni fatte', ...due((x) => x.azioni)],
    ['Tiri di dadi', ...due((x) => x.tiri)],
    ['Tiri andati a segno', ...due((x) => (x.tiri ? `${x.colpi} (${pc(x.colpi, x.tiri)})` : '0'))],
    ['Tiri a segno attesi', ...due((x) => (x.tiri ? x.attesi.toFixed(1).replace('.', ',') : '0'))],
    ['Carte perse', ...due((x) => x.perse)],
    ['Pedine uscite dal tabellone', ...due((x) => x.uscite)],
    ['Fate Die usato', ...due((x) => x.fato)],
  ];
  const tipi = [...new Set([...Object.keys(a.tipi), ...Object.keys(b.tipi)])].sort((x, y) => (b.tipi[y] ?? 0) + (a.tipi[y] ?? 0) - (b.tipi[x] ?? 0) - (a.tipi[x] ?? 0));
  return { righe, azioni: tipi.map((t) => [t, a.tipi[t] ?? 0, b.tipi[t] ?? 0]) };
}

export const intestazione = (d, n, scenario) => [
  `Scenario ${d.scenario}${scenario ? ': ' + scenario : ''}`,
  `${quando(d.creata)}${n.minuti ? ` · ${n.minuti} ${n.minuti === 1 ? 'minuto' : 'minuti'}` : ''}${d.versione ? ` · versione ${d.versione}` : ''}`,
  d.posti.map((p, i) => `Player ${i + 1}: ${p.nome} (${NOMI_FAZIONI[p.fazione]})${p.bot ? ', bot' : ''}`).join(' · ') + (d.spettatori.length ? ` · a guardare: ${d.spettatori.join(', ')}` : ''),
  n.vincitore >= 0 ? `Vince ${d.posti[n.vincitore].nome} al round ${n.round} (${n.motivo === 4 ? `${d.posti[1 - n.vincitore].nome} ` : ''}${COME[n.motivo] ?? ''}).` : `La partita finisce al round ${n.round} senza vincitore.`,
];

/** The report of a session, as a text to keep. */
export function rapporto(d, n, scenario = '') {
  const nomi = d.posti.map((p) => p.nome);
  const larghe = (righe) => {
    const w = [0, 1, 2].map((c) => Math.max(...righe.map((r) => String(r[c]).length)));
    return righe.map((r) => `${String(r[0]).padEnd(w[0] + 2)}${String(r[1]).padStart(w[1])}   ${String(r[2]).padStart(w[2])}`.trimEnd());
  };
  const { righe, azioni } = righeNumeri(n);
  const out = [`${NOME_GIOCO} — Rapporto di sessione`, ...intestazione(d, n, scenario)];
  if (d.regole) out.push(`Regole cambiate: ${d.regole}`);
  if (d.obiettivo) out.push(`Obiettivo della sessione: ${d.obiettivo}`);
  out.push('', 'NUMERI', ...larghe([['', ...nomi], ...righe]));
  out.push('', 'AZIONI', ...larghe([['', ...nomi], ...azioni]));
  out.push('', 'PUNTI A FINE ROUND', ...larghe([['Round', ...nomi], ...n.punti.map((p) => [p.round, ...[0, 1].map((i) => p.punti[i] + (p.stelle[0] || p.stelle[1] ? ` (+${p.stelle[i]})` : ''))])]));
  out.push('', 'UNITÀ (azioni fatte, carte perse)');
  n.lati.forEach((l, i) => { out.push(`${nomi[i]}:`); for (const u of l.unita) out.push(`  ${u.nome}: ${u.azioni}, ${u.perse}`); });
  const moduli = d.moduli.filter((m) => CAMPI.some(([c]) => m[c]));
  if (moduli.length) {
    out.push('', 'IMPRESSIONI');
    for (const m of moduli) { out.push('', m.nome || 'Senza nome'); for (const [c, t] of CAMPI) if (m[c]) out.push(`  ${t}: ${m[c]}`); }
  }
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------- all the games together
/** Numbers over many saved records (the finished ones count), and every answer of every form. */
export function riepilogo(partite) {
  const finite = partite.filter((d) => d.fase === 'fine');
  const fazioni = {}, scenari = {}, lati = [0, 0, 0], bot = [0, 1, 2].map(() => ({ tu: 0, bot: 0, pari: 0 }));
  let round = 0, tempo = 0, conTempo = 0;
  for (const d of finite) {
    const r = d.riassunto ?? riassunto(d);      // a list of games already carries it
    round += r.round;
    if (r.minuti) { tempo += r.minuti; conTempo++; }
    d.posti.forEach((p, i) => { const f = (fazioni[p.fazione] ??= { giocate: 0, vinte: 0 }); f.giocate++; if (r.vincitore === i) f.vinte++; });
    lati[r.vincitore >= 0 ? r.vincitore : 2]++;
    const s = (scenari[d.scenario] ??= { giocate: 0, round: 0, vinte: [0, 0] });
    s.giocate++; s.round += r.round;
    if (r.vincitore >= 0) s.vinte[r.vincitore]++;
    if (d.contro === 'bot') bot[d.livello ?? 1][r.vincitore < 0 ? 'pari' : r.vincitore === (d.ospite ?? 0) ? 'tu' : 'bot']++;
  }
  const moduli = partite.flatMap((d) => (d.moduli ?? []).filter((m) => CAMPI.some(([c]) => m[c])).map((m) => ({ ...m, scenario: d.scenario, contro: d.posti.map((p) => p.nome || 'Player') })))
    .sort((a, b) => String(b.quando).localeCompare(String(a.quando)));
  return {
    salvate: partite.length, finite: finite.length, round: finite.length ? round / finite.length : 0, minuti: conTempo ? tempo / conTempo : 0,
    fazioni: Object.entries(fazioni).map(([sigla, x]) => ({ sigla, nome: NOMI_FAZIONI[sigla], ...x })).sort((a, b) => b.giocate - a.giocate || b.vinte - a.vinte),
    scenari: Object.entries(scenari).map(([n, x]) => ({ n: Number(n), giocate: x.giocate, round: x.round / x.giocate, vinte: x.vinte })).sort((a, b) => a.n - b.n),
    lati, bot, moduli,
  };
}

const uno = (x) => x.toFixed(1).replace('.', ',');
export function riepilogoTesto(r, nomiScenari = {}) {
  const out = [`${NOME_GIOCO} — Riepilogo delle partite`, `${r.salvate} ${r.salvate === 1 ? 'salvata' : 'salvate'}, ${r.finite} ${r.finite === 1 ? 'finita' : 'finite'}.`];
  if (r.finite) {
    out.push(`In media ${uno(r.round)} round${r.minuti ? ` e ${uno(r.minuti)} minuti` : ''} a partita.`, `Player 1 ha vinto ${r.lati[0]}, Player 2 ${r.lati[1]}${r.lati[2] ? `, senza vincitore ${r.lati[2]}` : ''}.`);
    out.push('', 'FAZIONI (vinte su giocate)', ...r.fazioni.map((f) => `  ${f.nome}: ${f.vinte} su ${f.giocate}`));
    out.push('', 'SCENARI', ...r.scenari.map((s) => `  ${s.n}${nomiScenari[s.n] ? ' ' + nomiScenari[s.n] : ''}: ${s.giocate} ${s.giocate === 1 ? 'giocata' : 'giocate'}, Player 1 ${s.vinte[0]}, Player 2 ${s.vinte[1]}, ${uno(s.round)} round in media`));
    if (r.bot.some((b) => b.tu + b.bot + b.pari)) out.push('', 'CONTRO IL BOT', ...['Facile', 'Normale', 'Difficile'].map((l, i) => `  ${l}: tu ${r.bot[i].tu}, bot ${r.bot[i].bot}`).filter((_, i) => r.bot[i].tu + r.bot[i].bot + r.bot[i].pari));
  }
  if (r.moduli.length) {
    out.push('', 'IMPRESSIONI');
    for (const [c, t] of CAMPI) {
      const voci = r.moduli.filter((m) => m[c]);
      if (voci.length) out.push('', t.toUpperCase(), ...voci.map((m) => `  - ${m[c]} (${m.nome || 'senza nome'}, scenario ${m.scenario}${m.quando ? ', ' + new Date(m.quando).toLocaleDateString('it-IT') : ''})`));
    }
  }
  return out.join('\n') + '\n';
}
