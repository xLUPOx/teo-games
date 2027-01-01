// The bot does not see the hidden cards of the person it plays against. At many points of many games the person's hand and deck
// are dealt again several times (same cards, split differently) and the bot, asked again from the same state of its own, must give
// the same move. The games are set up as the server sets them up (one side is a person, whose moves here another bot makes and who
// answers every question with the default). Every faction and scenario, every level, in the offer for initiative and in the turn.
// node prove/non_bara.mjs [games=27] [deals=8] [first game=0]   (a part of the games, to keep each run short)
import { readFileSync } from 'fs';
import { caricaMotore, FAZIONI, SCENARI } from '../motore/motore.mjs';
const qui = (p) => new URL(p, import.meta.url);
const [PARTITE = 27, VOLTE = 8, DA = 0] = process.argv.slice(2).map(Number);
const mazzi = readFileSync(qui('../motore/mazzi_approvati.txt'), 'utf8');
const m = await caricaMotore(readFileSync(qui('../motore/motore.wasm')));
const TIPI = ['perdita', 'guardia', 'casella', 'fiammata', 'ascensione', 'evacuazione', 'bombardamento', 'variante', 'entrata', 'gruppo', 'esarca'];

function nuova(seme, mappa, f0, f1, persona) {
  let risposte = '';
  for (let n = 0; n < 20; n++) {
    const r = m.nuova(seme, mappa, f0, f1, 1 << persona, mazzi, risposte);
    if (!r.ok) throw new Error(r.errore);
    if (r.fatto) return;
    for (const d of r.domande) risposte += `${d.chi},${TIPI.indexOf(d.tipo)},${d.ctx},${d.predefinita};`;
  }
  throw new Error('la partita non parte');
}
function scegli(lato, mossa) {
  const risposte = [];
  for (let n = 0; n < 50; n++) {
    const e = m.scegli(lato, mossa, risposte);
    if (!e.ok) throw new Error(`mossa rifiutata (${mossa}): ${e.errore}`);
    if (e.fatto) return;
    risposte.push(e.domanda.predefinita);
  }
  throw new Error('domande senza fine');
}

const conta = [0, 1, 2].map(() => ({ prove: 0, cambiate: 0, diverse: 0, puntate: 0, mosse: 0 }));
let partite = 0;
for (let k = DA; k < PARTITE; k++) {
  const livello = k % 3, lato = k % 2, f0 = k % 9, f1 = (k * 4 + 1) % 9, mappa = (k * 4) % 15, seme = 9000 + k;
  nuova(seme, mappa, f0, f1, 1 - lato);
  const c = conta[livello];
  // the hard level takes longer for each answer: it is asked at one point in six
  const ogni = livello === 2 ? 6 : 1;
  let punto = 0;
  for (let n = 0; ; n++) {
    const s = m.stato(2);
    if (s.fase === 'fine') { partite++; break; }
    if (n > 4000) { console.log(`partita ${k} senza fine`); break; }
    for (const i of s.fase === 'puntata' ? [0, 1] : [s.tocca]) {
      let attesa = null;
      if (i === lato && punto++ % ogni === 0) {
        const p = m.prova_coperte(i, livello, VOLTE, seme * 1000 + n);
        if (!p.ok) throw new Error(p.errore);
        c.prove += p.volte; c.cambiate += p.cambiate; c.diverse += p.diverse; c[s.fase === 'puntata' ? 'puntate' : 'mosse']++;
        if (p.diverse) console.log(`DIVERSA partita ${k} punto ${n} livello ${livello} ${FAZIONI[f0]}-${FAZIONI[f1]} scenario ${SCENARI[mappa]}: ${p.diverse} mosse diverse da «${p.mossa}»`);
        attesa = p.mossa;
      }
      const b = m.bot(i, i === lato ? livello : 1);
      // the test leaves nothing changed: the bot then gives the move it gave inside the test
      if (attesa !== null && (b.mossa ?? '') !== attesa) throw new Error(`la prova ha cambiato qualcosa: «${attesa}» poi «${b.mossa}»`);
      if (b.mossa) scegli(i, b.mossa);
    }
  }
}
let diverse = 0;
for (const [l, c] of conta.entries()) {
  diverse += c.diverse;
  console.log(`livello ${['facile', 'normale', 'difficile'][l]}: ${c.puntate} offerte e ${c.mosse} mosse provate, ${c.prove} rimescolate (${c.cambiate} con una mano diversa), ${c.diverse} risposte diverse`);
}
console.log(`partite ${partite}/${PARTITE - DA}: ${diverse ? 'IL BOT CAMBIA MOSSA CON LE CARTE NASCOSTE' : 'le carte nascoste non cambiano la mossa'}`);
process.exit(diverse || partite < PARTITE - DA ? 1 : 0);
