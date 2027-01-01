// Giro 2, step 3: REGOLE.md, one line for each rule with its automatic proof.
// The rules of the engine have C++ tests (motore/regole/): they are built with g++ and run here, and every one must pass.
// The few rules kept by the program around the engine are checked at the bottom of this file. REGOLE.md is written from
// these results, so a line cannot be there without its proof.
//   node prove/regole.mjs             runs the proofs; fails if one does not pass or REGOLE.md is not up to date
//   node prove/regole.mjs --scrivi    writes REGOLE.md again
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caricaMotore } from '../motore/motore.mjs';
import { Partita, PRONTI } from '../server/partite.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';

const qui = (p) => fileURLToPath(new URL(p, import.meta.url));
const motoreDir = qui('../motore/');

// ---------------------------------------------------------------- the engine
const tmp = mkdtempSync(join(tmpdir(), 'u40k-regole-'));
let uscita;
try {
  execFileSync('g++', ['-std=c++17', '-O1', '-I.', 'regole/regole.cpp', '-o', join(tmp, 'regole')], { cwd: motoreDir, stdio: 'inherit' });
  try { uscita = execFileSync(join(tmp, 'regole'), ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'], { cwd: motoreDir, encoding: 'utf8', maxBuffer: 1 << 26 }); }
  catch (e) { uscita = e.stdout; }
} finally { rmSync(tmp, { recursive: true, force: true }); }
const prove = uscita.split('\n').filter((r) => r.startsWith('{')).map((r) => JSON.parse(r));
const file = new Map();
for (const f of readdirSync(join(motoreDir, 'regole'))) if (f.endsWith('.hpp')) for (const m of readFileSync(join(motoreDir, 'regole', f), 'utf8').matchAll(/^REGOLA\((\w+),/gm)) file.set(m[1], f);

// ---------------------------------------------------------------- the program around the engine
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((p) => readFileSync(join(motoreDir, p), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(join(motoreDir, 'motore.wasm')));
const fuoriMotore = [];
const prova = (testo, ok, dove, nota = '') => fuoriMotore.push({ testo, ok, dove, nota });

async function lowMorale() {
  for (let n = 0; n < 400; n++) {
    const r = generatore(900 + n);
    const scenario = PRONTI.scenari[n % PRONTI.scenari.length];
    const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: 0, contro: 'amico', nome: 'Uno', fazione: 'AM' }, 'lm' + n, 100 + n);
    for (const i of [0, 1]) { p.entra(i, i ? 'Due' : 'Uno'); p.comando(i, { t: 'fazione', fazione: i ? 'NEC' : 'AM' }); p.comando(i, { t: 'pronto' }); }
    for (let k = 0; k < 4000; k++) {
      let fatto = false;
      for (const i of [0, 1]) {
        const v = p.vista(i), o = v.opzioni;
        if (i === 0 && o?.fase === 'puntata' && o.obbligata !== null) {
          const altra = o.carte.find((c) => c !== o.obbligata);
          if (altra !== undefined) {
            const prima = JSON.stringify(p.vista(0).stato);
            const no = p.comando(0, { t: 'punta', carta: altra });
            const uguale = JSON.stringify(p.vista(0).stato) === prima;
            const copia = new Partita(await caricaMotore(modulo), mazzi, JSON.parse(JSON.stringify(p.dati())));
            const passo = copia.passoBot();
            const nascosto = copia.vista(1).stato.lati[0].haPuntato === false;
            if (passo?.tipo === 'obbligata') passo.fai();
            const daSola = passo?.tipo === 'obbligata' && copia.vista(0).stato.lati[0].haPuntato === true && nascosto && copia.vista(1).stato.lati[0].haPuntato === false;
            const si = p.comando(0, { t: 'punta', carta: o.obbligata });
            return { ok: /Low Morale/.test(no.errore ?? '') && uguale && !si.errore, daSola, partite: n + 1 };
          }
        }
        const m = mossaACaso(v, p.statici(), i, r);
        if (!m) continue;
        const e = p.comando(i, m);
        if (e.errore) throw new Error(`Low Morale, partita ${n}: ${e.errore}`);
        fatto = true;
        break;
      }
      if (!fatto) break;
    }
  }
  return { ok: false, partite: 400 };      // never met: the proof says nothing, so it fails
}

async function pile() {
  const r = generatore(77);
  const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario: 2, lato: 0, contro: 'amico', nome: 'Uno', fazione: 'SM' }, 'pile', 41);
  for (const i of [0, 1]) { p.entra(i, i ? 'Due' : 'Uno'); p.comando(i, { t: 'fazione', fazione: i ? 'NEC' : 'SM' }); p.comando(i, { t: 'pronto' }); }
  for (let k = 0; k < 60; k++) for (const i of [0, 1]) { const m = mossaACaso(p.vista(i), p.statici(), i, r); if (m) p.comando(i, m); }
  const altro = p.vista(0).stato.lati[1];
  return ['scarti', 'riserva', 'rimosse'].every((z) => Array.isArray(altro[z])) && altro.mano === null && altro.mazzo === null;
}

const lm = await lowMorale();
prova('Chi ha Low Morale in mano deve puntare quella', lm.ok, 'prove/regole.mjs');
prova('Low Morale e Lost Synapse si offrono da sole per l’iniziativa, e l’altro giocatore non viene avvisato', !!lm.daSola, 'prove/regole.mjs');
prova('Scarti, riserva e carte rimosse dell’avversario si possono guardare; la mano no', await pile(), 'prove/regole.mjs', 'il rulebook fa guardare anche il mazzo: online resta nascosto, vedi DOMANDE.md');

// rules kept by parts that have their own proof: listed here, run with their own command
const altrove = [
  ['Le carte puntate restano coperte finché non hanno puntato tutti e due', 'prove/tre_finti.mjs'],
  ['Mappe, coperture, obiettivi e partenze dei 15 scenari sono quelli dello scenario book', 'strumenti/estrai_mappe.mjs'],
  ['Ogni azione stampata sulle carte e ogni riga del dado è quella del motore, con gli stessi numeri', 'prove/carte_righe.mjs'],
];

// ---------------------------------------------------------------- REGOLE.md
const ORDINE = ['Cosa serve', 'Carte e unità', 'Preparazione', 'Tessere', 'Tessere non attraversabili', 'Colline', 'Informazioni aperte', 'Il round', 'Giocare una carta',
  'Azioni di movimento', 'Azioni di supporto', 'Azioni di combattimento', 'Due azioni in una', 'Azioni con segnalini', 'Azioni di fazione', 'Tratti', 'Combattimento', 'Perdite',
  'Controllo e obiettivi', 'Fate Die', 'Eroi', 'Unità', 'Dove entrano', 'Space Marines', 'Orks', 'Necron', 'Drukhari', 'T’au', 'T\'au', 'Chaos', 'Aeldari', 'Tyranids', 'Astra Militarum',
  'Due mazzi', 'Più pedine', 'Come finisce', 'Scenario book'];
const posto = (s) => { const i = ORDINE.indexOf(s); return i < 0 ? ORDINE.length : i; };
const cella = (t) => t.replace(/\|/g, '\\|');
const sezioni = [...new Set(prove.map((p) => p.sezione))].sort((a, b) => posto(a) - posto(b));
let md = `# Regole e prove

Ogni riga è una regola del rulebook o dello scenario book, con la prova automatica che la controlla.
Questo file lo scrive \`node prove/regole.mjs --scrivi\`: non si modifica a mano. \`node prove/regole.mjs\` rifà le prove
e si ferma se una non passa o se il file non è più quello giusto.

${prove.length} regole del motore (\`motore/regole/\`) e ${fuoriMotore.length + altrove.length} tenute dal resto del programma.
`;
for (const s of sezioni) {
  md += `\n## ${s}\n\n| Regola | Prova |\n|---|---|\n`;
  for (const p of prove.filter((x) => x.sezione === s)) md += `| ${cella(p.testo)}${p.nota ? ` *(${cella(p.nota)})*` : ''} | \`${p.id}\` in \`${file.get(p.id)}\` |\n`;
}
md += `\n## Tenute dal programma attorno al motore\n\n| Regola | Prova |\n|---|---|\n`;
for (const p of fuoriMotore) md += `| ${cella(p.testo)}${p.nota ? ` *(${cella(p.nota)})*` : ''} | \`${p.dove}\` |\n`;
for (const [testo, dove] of altrove) md += `| ${cella(testo)} | \`${dove}\` |\n`;

const rotte = [...prove.filter((p) => !p.ok).map((p) => p.id), ...fuoriMotore.filter((p) => !p.ok).map((p) => p.testo)];
const percorso = qui('../REGOLE.md');
if (process.argv.includes('--scrivi')) writeFileSync(percorso, md);
const vecchio = existsSync(percorso) ? readFileSync(percorso, 'utf8') : '';
console.log(`${prove.length} regole del motore, ${prove.filter((p) => p.ok).length} passano; ${fuoriMotore.length} del programma, ${fuoriMotore.filter((p) => p.ok).length} passano (Low Morale alla partita ${lm.partite}).`);
if (rotte.length) console.log('NON PASSANO: ' + rotte.join(', '));
if (vecchio !== md) console.log('REGOLE.md non è quello giusto: rifallo con --scrivi.');
const senzaFile = prove.filter((p) => !file.has(p.id)).map((p) => p.id);
if (senzaFile.length) console.log('Senza file: ' + senzaFile.join(', '));
process.exit(rotte.length || vecchio !== md || senzaFile.length || !prove.length ? 1 : 0);
