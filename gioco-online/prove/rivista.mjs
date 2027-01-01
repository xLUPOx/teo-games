// Going through a finished game again: whole games (a person and the bot, every faction, with answers, take-backs and
// preparation choices) are played, saved, and played through again from the record alone. The table at the end and the
// written record are the same; any step is the same whether reached forwards or by going back; the numbers agree with
// the written record; only finished games are accepted and a spoiled file says so.
//   node prove/rivista.mjs [partite]
import { readFileSync } from 'node:fs';
import { caricaMotore } from '../motore/motore.mjs';
import { Partita, SIGLE, MAPPA_DI_SCENARIO } from '../server/partite.mjs';
import { Rivista, controlla, rapporto, riepilogo, riepilogoTesto } from '../server/rivista.mjs';

const qui = (p) => new URL(p, import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(qui('../motore/' + f), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(qui('../motore/motore.wasm')));
const carica = () => caricaMotore(modulo);
const N = Number(process.argv[2] || 12);
let guasti = 0;
const vero = (ok, che) => { if (!ok) { guasti++; console.log('NO: ' + che); } };

let stato = 12345;
const caso = (n) => { stato = (Math.imul(stato, 1103515245) + 12345) >>> 0; return (stato >>> 16) % n; };

async function gioca(scenario, f0, f1, seme, lato) {
  const p = Partita.nuova(await carica(), mazzi, { scenario, lato, contro: 'bot', nome: 'Prova', fazione: [f0, f1][lato], fazioneBot: [f0, f1][1 - lato], livello: 1 }, 'prova' + seme, seme);
  let annullate = 0, mosse = 0;
  for (let n = 0; p.d.fase !== 'fine' || p.tiroAperto(); n++) {
    if (n > 8000) throw new Error('la partita non finisce');
    if (p.d.fase === 'preparazione') { const q = p.domandaPrep; p.comando(q.chi, { t: 'prep', valore: q.opzioni[caso(q.opzioni.length)] }); continue; }
    if (p.tiroAperto()) { p.rivelaTiro(); continue; }
    const s = p.d.sospesa;
    if (s) {
      const q = s.domanda, valore = p.d.posti[q.chi].bot ? q.predefinita : q.opzioni[caso(q.opzioni.length)];
      const r = p.esegui(s.lato, s.mossa, { risposte: [...s.risposte, valore], visti: s.visti, loggati: s.loggati, bot: s.bot, primaVolta: false });
      if (r.errore) throw new Error(r.errore);
      continue;
    }
    const q = p.motore.stato(2), l = q.fase === 'puntata' ? (q.lati[0].haPuntato ? 1 : 0) : q.tocca;
    const c = p.motore.bot(l, 1), r = p.esegui(l, c.mossa, { bot: p.d.posti[l].bot });
    if (r.errore) throw new Error(r.errore);
    mosse++;
    if (l === lato && p.d.annullabili.lato === l && p.d.annullabili.n && caso(5) === 0) { p.annulla(l); annullate++; }
  }
  p.modulo(lato, { nome: 'Prova', osservazioni: 'bella <partita> & "lunga"', piaciuto: '' });
  return { p, annullate };
}

const scenari = Object.keys(MAPPA_DI_SCENARIO).map(Number);
const dati = [];
let passiTotali = 0, annullate = 0;
for (let k = 0; k < N; k++) {
  const scenario = scenari[k % scenari.length], f0 = SIGLE[k % 9], f1 = SIGLE[(k * 4 + 3) % 9];
  const { p, annullate: a } = await gioca(scenario, f0, f1, 900 + k, k % 2);
  annullate += a;
  const record = JSON.parse(JSON.stringify({ ...p.dati(), codici: { 0: 'segreto' } }));
  const d = controlla(record);
  vero(!('codici' in d), 'i codici non restano');
  const r = await new Rivista(carica, mazzi, d).prepara();
  passiTotali += r.passi.length;
  const ultimo = r.vista(r.passi.length - 1);
  vero(ultimo.fase === 'fine', `partita ${k}: all’ultimo passo è finita`);
  vero(JSON.stringify(r.p.motore.stato(2)) === JSON.stringify(p.motore.stato(2)), `partita ${k}: il tavolo finale è lo stesso`);
  const righe = (x) => x.map(({ c, r: a, l, x: t, t: u }) => `${c}|${a}|${l}|${u}|${t}`);
  const A = righe(p.d.registro), B = righe(r.p.d.registro);
  const i = A.findIndex((x, j) => x !== B[j]);
  vero(i < 0 && A.length === B.length, `partita ${k} (scenario ${scenario}, ${f0}-${f1}): il registro è lo stesso, riga per riga. Dalla riga ${i}: ${JSON.stringify(A.slice(i, i + 3))} rifatta ${JSON.stringify(B.slice(i, i + 3))}`);
  // nothing is written twice: for each move, as many lines of losses and dice as the engine reports when it plays
  // the move in one go
  {
    const pulita = new Partita(await carica(), mazzi, { ...p.d, posti: p.d.posti.map((x) => ({ ...x })), fase: 'attesa', comandi: [], registro: [], sospesa: null, tiriVisti: 0, dadoCoperto: [false, false], annullabili: { lato: -1, n: 0 }, passo: 0 });
    pulita.avviaPreparata();
    const diverse = [];
    p.d.comandi.forEach((cmd, n) => {
      const e = pulita.motore.scegli(cmd.lato, cmd.mossa, cmd.risposte);
      const motore = [e.eventi.filter((x) => x.t === 'persa').length, e.eventi.filter((x) => x.t === 'dado').length];
      const scritte = [p.d.registro.filter((x) => x.c === n && x.t === 'persa').length, p.d.registro.filter((x) => x.c === n && (x.t === 'colpito' || x.t === 'mancato')).length];
      if (motore.join() !== scritte.join()) diverse.push({ mossa: n + 1, motore, scritte });
    });
    vero(!diverse.length, `partita ${k}: perdite e dadi scritti una volta sola. ${JSON.stringify(diverse.slice(0, 3))}`);
  }
  // any step shown is the table that stepping there one by one gives (worked out again here, on a new engine)
  const passi = [...new Set([0, 1, r.passi.length - 2, r.passi.length - 1, caso(r.passi.length), caso(r.passi.length), caso(r.passi.length)])].sort((x, y) => x - y);
  // the same content, whatever the order of the fields
  const nudo = ({ seq, durata, ...v }) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((c) => [c, x[c]])) : x));
  const altra = new Rivista(carica, mazzi, d);
  await altra.daCapo();
  let fatti = 0;
  for (const n of passi) {
    while (fatti < n) { vero(altra.avanti(), `partita ${k}: il passo ${fatti + 1} c’è`); fatti++; }
    const a = nudo(altra.p.vista('s')), b = nudo(r.vista(n));
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    vero(a === b, `partita ${k}: il passo ${n} non è lo stesso: ${a.slice(i - 80, i + 60)} | ${b.slice(i - 80, i + 60)}`);
  }
  vero(!altra.avanti(), `partita ${k}: dopo l’ultimo passo non ce ne sono altri`);
  const due = r.vista(passi[3]);
  due.stato.lati[0].punti = 999;
  vero(r.vista(passi[3]).stato.lati[0].punti !== 999, `partita ${k}: chi guarda non può cambiare la partita salvata`);
  // both hands are shown, as to somebody watching
  const meta = r.vista(r.passi.length >> 1);
  vero(meta.stato.lati.every((l) => Array.isArray(l.mano)), `partita ${k}: si vedono tutte e due le mani`);
  // the numbers agree with the written record
  for (const i of [0, 1]) {
    const conta = (t) => p.d.registro.filter((x) => x.l === i && t.includes(x.t)).length;
    vero(r.numeri.lati[i].tiri === conta(['colpito', 'mancato']), `partita ${k}: tiri di ${i}`);
    vero(r.numeri.lati[i].colpi === conta(['colpito']), `partita ${k}: colpi di ${i}`);
    vero(r.numeri.lati[i].perse === conta(['persa']), `partita ${k}: carte perse di ${i}`);
    vero(r.numeri.lati[i].azioni === conta(['azione']), `partita ${k}: azioni di ${i}: ${r.numeri.lati[i].azioni} e ${conta(['azione'])}`);
  }
  vero(r.numeri.vincitore === p.motore.stato(2).vincitore, `partita ${k}: vincitore`);
  const testo = rapporto(d, r.numeri, 'Prova');
  vero(testo.includes('NUMERI') && testo.includes('bella <partita> & "lunga"') && !testo.includes('NaN') && !testo.includes('undefined'), `partita ${k}: il rapporto`);
  if (k === 0) console.log(testo);
  dati.push(record);
}
const tutte = riepilogo([...dati, { ...dati[0], fase: 'gioco', moduli: [] }]);
vero(tutte.finite === N && tutte.salvate === N + 1, 'il riepilogo conta le finite');
vero(tutte.lati[0] + tutte.lati[1] + tutte.lati[2] === N, 'il riepilogo conta le vittorie');
vero(tutte.fazioni.reduce((a, f) => a + f.giocate, 0) === 2 * N, 'il riepilogo conta le fazioni');
vero(tutte.moduli.length === N, 'il riepilogo raccoglie i moduli');
const testoTutte = riepilogoTesto(tutte, { 1: 'Primo' });
vero(!testoTutte.includes('NaN') && !testoTutte.includes('undefined'), 'il testo del riepilogo');
console.log(testoTutte);

// what is not a finished game is refused, and a spoiled one says so
const rifiutata = async (r, che) => { try { const x = controlla(r); await new Rivista(carica, mazzi, x).prepara(); vero(false, che); } catch (e) { return e.message; } };
const buona = dati[0];
for (const [che, r] of [['non un oggetto', null], ['altro file', { a: 1 }], ['partita in corso', { ...buona, fase: 'gioco' }], ['scenario sbagliato', { ...buona, scenario: 99 }],
  ['fazione sbagliata', { ...buona, posti: [buona.posti[0], { ...buona.posti[1], fazione: 'XX' }] }], ['mosse che non sono testo', { ...buona, comandi: [{ lato: 0, mossa: 5 }] }],
  ['mossa impossibile', { ...buona, comandi: buona.comandi.map((c, i) => (i === 3 ? { ...c, mossa: 'm 999' } : c)) }], ['seme strano', { ...buona, seme: -1 }]]) {
  console.log(`${che}: ${await rifiutata(r, che + ' va rifiutata')}`);
}
console.log(`rivista: ${N} partite, ${passiTotali} passi, ${annullate} mosse annullate, ${guasti} guasti`);
process.exit(guasti ? 1 : 0);
