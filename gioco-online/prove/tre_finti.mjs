// Giro 1, step 1: three make-believe users on the real server. In no message to a player is there the other player's
// hand (nor the deck, the hidden bid, the other's choices or a die not yet rolled); the spectator receives both hands.
// Then: nobody can act for somebody else, and the record downloaded at the end, replayed, gives the same final state.
// On the way: «annulla» gives back exactly the previous picture; a player who drops and comes back, and the program
// stopped and started again on the same saves, find the game where it was.
//   node prove/tre_finti.mjs [scenario ...]
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { Finto, mossaACaso, generatore } from '../strumenti/finto.mjs';

const scenari = process.argv.slice(2).map(Number);
if (!scenari.length) scenari.push(1, 2, 4);
const dir = mkdtempSync(join(tmpdir(), 'u40k-'));
let server = await avvia({ porta: 0, salvataggi: dir, silenzioso: true });
let violazioni = [], controllati = 0;

// what a message to the player `io` must never contain
function controlla(m, io, spettatoreAtteso) {
  if (m.t !== 'vista') return;
  controllati++;
  const no = (x) => violazioni.push(`${io}: ${x} (seq ${m.seq})`);
  const testo = JSON.stringify(m);
  if (/"istantanea"|"eventi"|"codici"/.test(testo)) no('campo interno nel messaggio');
  if (m.tiro && ('valori' in m.tiro || 'colpito' in m.tiro)) no('il risultato di un dado prima del clic');
  if (!m.stato) return;
  for (const i of [0, 1]) {
    const l = m.stato.lati[i];
    if (m.dadoCoperto[i] && l.dado !== null) no(`Fate Die coperto ma visibile (lato ${i})`);
    if (io === 's') {
      if (!Array.isArray(l.mano)) no(`lo spettatore non vede la mano ${i}`);
      else if (l.mano.length !== l.nMano) no(`mano ${i} incompleta per lo spettatore`);
    } else if (i !== io) {
      if (l.mano !== null) no('mano dell’avversario');
      if (l.mazzo !== null) no('mazzo dell’avversario');
      if (l.ordine !== null) no('azione in sospeso dell’avversario');
      if (m.stato.fase === 'puntata' && l.puntata >= 0) no('offerta segreta dell’avversario');
    }
  }
  if (io !== 's') {
    if (m.domanda && m.domanda.chi !== io && m.domanda.opzioni) no('le scelte dell’avversario');
    if (m.opzioni?.fase === 'turno' && m.stato.tocca !== io) no('le mosse dell’avversario');
  } else if (m.opzioni) no('mosse mandate allo spettatore');
}

for (const scenario of scenari) {
  const r = generatore(1000 + scenario);
  const u = [new Finto(server.porta), new Finto(server.porta), new Finto(server.porta)];
  await Promise.all(u.map((x) => x.apri()));
  let [a, b, s] = u;
  await a.chiedi({ t: 'ciao', chiave: server.chiave });
  const creata = await a.chiedi({ t: 'crea', scenario, lato: scenario % 2, contro: 'amico', nome: 'Anna', fazione: scenario % 2 ? 'NEC' : 'SM', regole: 'nessuna', obiettivo: 'prova' });
  if (creata.t !== 'creata') throw new Error(creata.testo);
  const ia = scenario % 2, ib = 1 - ia;
  const ruoli = [ia, ib, 's'];
  // a friend without the key can neither create nor list
  const no = await b.chiedi({ t: 'crea', scenario, lato: 0 });
  if (no.t !== 'errore') violazioni.push('chi non ha la chiave crea partite');
  u.forEach((x, n) => { x.ascolta = (m) => controlla(m, ruoli[n], n === 2); });
  await a.chiedi({ t: 'entra', codice: creata.codice, nome: 'Anna' });
  await b.chiedi({ t: 'entra', codice: creata.inviti.amico, nome: 'Bruno' });
  await s.chiedi({ t: 'entra', codice: creata.inviti.guarda, nome: 'Carla' });
  await b.chiedi({ t: 'fazione', fazione: scenario % 2 ? 'SM' : 'NEC' });
  await a.chiedi({ t: 'pronto' });
  await b.chiedi({ t: 'pronto' });

  const pari = async () => { const top = Math.max(...u.map((x) => x.vista.seq)); for (let n = 0; u.some((x) => x.vista.seq < top); n++) { if (n > 500) throw new Error('un utente non riceve'); await new Promise((ok) => setTimeout(ok, 1)); } };
  await pari();
  // somebody comes back with the same link, on the server that is running now
  const codiciDi = [creata.codice, creata.inviti.amico, creata.inviti.guarda], nomi = ['Anna', 'Bruno', 'Carla'];
  const torna = async (n) => {
    const x = new Finto(server.porta);
    await x.apri();
    x.ascolta = (m) => controlla(m, ruoli[n], n === 2);
    const pronta = x.aspetta((m) => m.t === 'vista');
    await x.chiedi({ t: 'entra', codice: codiciDi[n], nome: nomi[n] });
    await pronta;
    u[n] = x; [a, b, s] = u;
  };
  const quadro = (x) => JSON.stringify({ stato: x.vista.stato, fase: x.vista.fase, tiro: x.vista.tiro, domanda: x.vista.domanda });
  let mosse = 0, rifiutate = 0, provati = 0, annullate = 0, ritorni = 0, riavvii = 0, prossimoRitorno = 25, prossimoRiavvio = 60;
  const storia = [];
  while (s.vista.fase !== 'fine' || s.vista.tiro) {
    if (mosse > 6000) throw new Error('la partita non finisce');
    // the spectator and the player who is not asked try to act: nothing may change
    if (mosse % 40 === 7) {
      const chi = r() < 0.5 ? s : u[[a, b].findIndex((x, n) => !mossaACaso(x.vista, x.statici, ruoli[n], r)) === 0 ? 0 : 1];
      const era = JSON.stringify(s.vista.stato);
      const n = ruoli[u.indexOf(chi)];
      if (chi === s || !mossaACaso(chi.vista, chi.statici, n, r)) {
        provati++;
        const risposta = await chi.chiedi({ t: chi === s || r() < 0.5 ? 'fine-turno' : 'tira' });
        if (risposta.t !== 'errore' || JSON.stringify(s.vista.stato) !== era) violazioni.push('qualcuno ha mosso fuori dal suo turno');
        await pari();
      }
    }
    // one of the three drops and comes back
    if (mosse >= prossimoRitorno) {
      prossimoRitorno += 70;
      const n = ritorni % 3, era = quadro(u[n]);
      u[n].chiudi();
      await new Promise((ok) => setTimeout(ok, 20));
      await torna(n);
      await pari();
      ritorni++;
      if (quadro(u[n]) !== era) violazioni.push(`scenario ${scenario}: chi rientra trova un’altra situazione`);
    }
    // the program stops and starts again in the middle of the game
    if (mosse >= prossimoRiavvio) {
      prossimoRiavvio += 130;
      const era = u.map(quadro);
      await server.chiudi();
      server = await avvia({ porta: 0, salvataggi: dir, silenzioso: true });
      for (const n of [2, 0, 1]) await torna(n);
      await pari();
      riavvii++;
      u.forEach((x, n) => { if (quadro(x) !== era[n]) violazioni.push(`scenario ${scenario}: dopo il riavvio la partita non è quella di prima (utente ${n})`); });
    }
    let fatto = false;
    for (const [n, x] of [a, b].entries()) {
      if (x.vista.annulla && r() < 0.06 && storia.length) {
        const prima = storia.pop();
        if (prima.chi !== n) continue;
        await x.chiedi({ t: 'annulla' });
        await pari();
        annullate++; fatto = true;
        if (JSON.stringify(s.vista.stato) !== prima.stato) violazioni.push(`scenario ${scenario}: «annulla» non riporta a prima della mossa ${mosse}`);
        break;
      }
      const m = mossaACaso(x.vista, x.statici, ruoli[n], r);
      if (!m) continue;
      const prima = x.errori.length, stato = JSON.stringify(s.vista.stato);
      if (m.t === 'mossa' || m.t === 'fine-turno') storia.push({ chi: n, stato });
      else if (m.t !== 'tira' && m.t !== 'scelta') storia.length = 0;
      await x.chiedi(m);
      if (x.errori.length > prima) { rifiutate++; if (rifiutate > 20) throw new Error('mosse rifiutate: ' + x.errori.slice(-3).join(' | ') + ' ' + JSON.stringify(m)); }
      await pari();
      mosse++; fatto = true;
      break;
    }
    if (!fatto) throw new Error('nessuno può fare niente: ' + JSON.stringify({ a: { ...a.vista, registro: a.vista.registro.slice(-5), stato: undefined }, b: { domanda: b.vista.domanda, opzioni: b.vista.opzioni } }).slice(0, 900));
  }
  // the download is only for a finished game, and replaying it gives the same final state
  const json = await (await fetch(`${server.locale}/scarica?c=${creata.inviti.guarda}`)).json();
  const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('../motore/' + f, import.meta.url), 'utf8')).join('\n');
  const rigiocata = new Partita(await caricaMotore(readFileSync(new URL('../motore/motore.wasm', import.meta.url))), mazzi, json);
  const uguale = JSON.stringify(rigiocata.motore.stato(2)) === JSON.stringify(s.vista.stato);
  if (!uguale) violazioni.push(`scenario ${scenario}: la partita rigiocata finisce in modo diverso`);
  const testo = await (await fetch(`${server.locale}/scarica?c=${creata.inviti.guarda}&che=racconto`)).text();
  const st = s.vista.stato;
  console.log(`scenario ${scenario}: ${annullate} annullate, ${ritorni} rientri, ${riavvii} riavvii`);
  console.log(`scenario ${scenario}: ${mosse} clic, ${st.round} round, vince ${st.vincitore} (motivo ${st.motivo}), ${json.comandi.length} mosse salvate, rigiocata ${uguale ? 'uguale' : 'DIVERSA'}, racconto ${testo.split('\n').length} righe, ${rifiutate} rifiutate, ${provati} tentativi fuori turno respinti`);
  u.forEach((x) => x.chiudi());
}
await server.chiudi();
rmSync(dir, { recursive: true, force: true });
console.log(`messaggi controllati: ${controllati}; violazioni: ${violazioni.length}`);
for (const v of violazioni.slice(0, 15)) console.log('  ' + v);
process.exit(violazioni.length ? 1 : 0);
