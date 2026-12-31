// Takes the cards out of the cards page (fonti/carte.html) as they are: their styles, their drawings and the functions that
// build them. Nothing of the look is rewritten. It also pairs every card of the engine with its card of the page.
// Writes pagina/carte/{carte.css, fonte.js, mappa.json}.  node strumenti/estrai_carte.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import vm from 'vm';
import { caricaMotore } from '../motore/motore.mjs';

const qui = (p) => new URL(p, import.meta.url);
export const MAZZI = ['../motore/mazzi_approvati.txt', '../motore/correzioni_dalle_carte.txt'].map((p) => readFileSync(qui(p), 'utf8')).join('\n');
const html = readFileSync(qui('../fonti/carte.html'), 'utf8');
const errore = (t) => { console.error('estrai_carte: ' + t); process.exit(1); };

// ---- styles: all of them, except those of the page around the cards; "body" becomes the box that holds a card
function regole(css) {
  const out = []; let i = 0;
  while (i < css.length) {
    if (css.startsWith('/*', i)) { i = css.indexOf('*/', i) + 2; continue; }
    if (/\s/.test(css[i])) { i++; continue; }
    let j = i, apici = null;
    for (; j < css.length; j++) { const c = css[j]; if (apici) { if (c === apici && css[j - 1] !== '\\') apici = null; continue; } if (c === '"' || c === "'") apici = c; else if (css.startsWith('url(', j)) j = css.indexOf(')', j); else if (c === '{' || c === ';') break; }
    if (css[j] === ';') { out.push({ testa: css.slice(i, j).trim(), corpo: null }); i = j + 1; continue; }
    let prof = 1, k = j + 1; apici = null;
    for (; k < css.length && prof; k++) { const c = css[k]; if (apici) { if (c === apici && css[k - 1] !== '\\') apici = null; continue; } if (css.startsWith('/*', k)) k = css.indexOf('*/', k) + 1; else if (c === '"' || c === "'") apici = c; else if (c === '{') prof++; else if (c === '}') prof--; }
    out.push({ testa: css.slice(i, j).trim(), corpo: css.slice(j + 1, k - 1) }); i = k;
  }
  return out;
}
const DI_PAGINA = /^(header|nav|html|@page|@media print)/;
function adatta(r) {
  if (DI_PAGINA.test(r.testa)) return '';
  if (r.testa.startsWith('@media')) { const dentro = regole(r.corpo).map(adatta).join(''); return dentro ? `${r.testa}{${dentro}}\n` : ''; }
  const sel = r.testa.split(',').map((s) => s.trim()).filter((s) => !DI_PAGINA.test(s));
  if (!sel.length) return '';
  if (sel.length === 1 && sel[0] === 'body') {
    // what a card inherits from the page: the font and the figures; the rest of the body rule is the page itself
    return '.tue{font:17px/1.5 "Zilla Slab",Rockwell,Georgia,serif;font-variant-numeric:lining-nums;text-align:left;font-style:normal;letter-spacing:normal;word-spacing:normal;text-transform:none;white-space:normal}\n';
  }
  const nuovi = sel.map((s) => (s === 'h1' || s === 'h2' ? `.tue ${s}` : s));
  const corpo = r.testa === ':root' ? r.corpo.replace('color-scheme:dark;', '') : r.corpo;
  return `${nuovi.join(',')}{${corpo}}\n`;
}
const stili = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
const css = '/* From fonti/carte.html by strumenti/estrai_carte.mjs: do not edit */\n' + stili.flatMap(regole).map(adatta).join('');

// ---- drawings shared by the cards
const defs = html.match(/<svg width="0" height="0"[\s\S]*?<\/defs><\/svg>/)?.[0] ?? errore('non trovo i disegni condivisi');

// ---- functions: everything up to where the page writes itself, then the layout of each card
const da = html.indexOf('<script>{'), a = html.indexOf('}</script>');
const script = html.slice(da + '<script>{'.length, a);
const taglio = script.indexOf("document.getElementById('nav')"); if (taglio < 0) errore('lo script della pagina è cambiato');
const costruzione = script.slice(0, taglio);
const impagina = script.slice(script.indexOf('const wide='), script.indexOf('fit();document.fonts'));
const perRadice = impagina.replace("const fit=()=>document.querySelectorAll('.card')", "const fit=(radice)=>radice.querySelectorAll('.card')");
if (perRadice === impagina) errore('la funzione fit della pagina è cambiata');
if (!/const vars=t=>`[^`]*`;/.test(costruzione)) errore('non trovo i colori di fazione');
const fonte = `// From fonti/carte.html by strumenti/estrai_carte.mjs: do not edit. The only change: fit() lays out the cards inside an element.
export const DEFS = ${JSON.stringify(defs)};
export function fonte() {
${costruzione}
${perRadice}
return { factions, groups, card, fog, lowm, vars, fit, aid, pain, favor, tok, ptok, otok, atok, gtok, ftok, pic, back, mk };
}
`;

// ---- which card of the page is which card of the engine
const ctx = { out: null }; vm.createContext(ctx);
vm.runInContext(`${costruzione}; out = { factions, fog, lowm };`, ctx);
const { factions } = ctx.out;
const motore = await caricaMotore(readFileSync(qui('../motore/motore.wasm')));
const catalogo = motore.catalogo(MAZZI);
const PAGINA = ['space-marines', 'orks', 'necrons', 'drukhari', 'tau-empire', 'chaos', 'aeldari', 'tyranids', 'astra-militarum'];
const NOMI = { Oath: 'Oath of Moment' };
const SIM = ['wrath', 'strat', 'warp'];
const squadra = (n) => ({ 1: 'A', 2: 'B', 4: 'C', 3: 'AB' }[n] || '');
const apostrofi = (s) => s.replace(/[’']/g, "'");
// the engine keeps "Move" (one counter) beside Group Move for the units with several counters: on the card it is all "Group Move"
const nomeRiga = (k, nome) => (nome === 'Move' && k.a.some((z) => z[0] === 'Group Move') ? 'Group Move' : NOMI[nome] || nome);
function azioniMotore(c, k) {
  const gruppo = k.a.some((z) => z[0] === 'Group Move');
  let az = c.azioni;
  if (gruppo) { const x = Math.max(...az.filter((z) => z.nome === 'Move' || z.nome === 'Group Move').map((z) => z.x)); az = [{ nome: 'Group Move', x, lo: 0, hi: 9, sq: 0 }, ...az.filter((z) => z.nome !== 'Move' && z.nome !== 'Group Move')]; }
  const stampate = new Set(k.a.filter((z) => z[5]).map((z) => z[0]));
  return az.map((z) => { const n = NOMI[z.nome] || z.nome; const r = z.hi < 9 && z.hi > 0 ? '≤' + z.hi : z.lo > 0 ? '≥' + z.lo : z.hi === 0 && stampate.has(n) ? '≤0' : ''; return `${n}|${z.x}|${z.sq & 7 ? squadra(z.sq & 7) : ''}|${r}`; }).sort().join(';');
}
const azioniPagina = (k) => k.a.map(([n, v, q, , , r]) => `${n}|${v || 0}|${q || ''}|${r || ''}`).sort().join(';');
const upPagina = (k) => k.f.map(([s, t]) => { const x = [...t.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1].replace(/ [≤≥]\d+| \([ABC]\)/g, '')); const n = x.join('+') || t.replace(/<[^>]+>/g, '').replace(/:.*$/, ''); return `${s}:${n.replace(/^Bomb/, 'Blast')}`; }).sort().join(';');
// an upgrade of a row the card does not have never applies (a deck change that removes it); Blast and Bomb are one action
const upMotore = (c) => c.su.filter((u) => u.idx < c.azioni.length).map((u) => { let n = NOMI[u.nome] || u.nome; if (n === 'Bomb') n = 'Blast'; if (u.extra === 5) return `${SIM[u.sym]}:Its action gains 2 Favor.`; if (u.extra === 6) return `${SIM[u.sym]}:+1 Favor, then Dark Pact.`; return `${SIM[u.sym]}:${n}${u.x > 0 && n !== 'Foresight' ? ' ' + u.x : ''}`; }).sort().join(';');

function differenze(c, k) {
  const d = [];
  if ((k.s || '').replace('+', '') !== squadra(c.sq)) d.push(`squadra ${k.s} / ${c.sq}`);
  if (k.i !== c.init) d.push(`iniziativa ${k.i} / ${c.init}`);
  if ((k.d || 0) !== c.df) d.push(`difesa ${k.d} / ${c.df}`);
  if (k.n !== c.n) d.push(`copie ${k.n} / ${c.n}`);
  if (azioniPagina(k) !== azioniMotore(c, k)) d.push(`azioni ${azioniPagina(k)} / ${azioniMotore(c, k)}`);
  if (upPagina(k) !== upMotore(c)) d.push(`potenziamenti ${upPagina(k)} / ${upMotore(c)}`);
  const titolo = apostrofi(c.nome.replace(/ \(.*\)$/, '').replace(/ [AB]$/, '')), t = apostrofi(k.t), u = apostrofi(c.unita);
  if (!(t === u || t === titolo || (u && u.startsWith(t)) || t.startsWith(titolo))) d.push(`titolo ${k.t} / ${c.nome}`);
  for (const up of c.su) { if (up.idx < 0 || up.idx >= c.azioni.length) continue; const nome = nomeRiga(k, c.azioni[up.idx].nome); const riga = k.a.find((z) => z[0] === nome); if (!riga || riga[3] !== SIM[up.sym]) d.push(`il simbolo ${SIM[up.sym]} non è sulla riga ${nome}`); }
  return d;
}

const mappa = {}; const guai = [];
for (let f = 0; f < 9; f++) {
  const fz = factions.find((x) => x.id === PAGINA[f]), eng = catalogo.fazioni[f], usate = new Set();
  const abbina = (c, nere) => {
    const prove = fz.cards.map((k, i) => ({ k, i })).filter((x) => Boolean(x.k.z) === nere && !usate.has(x.i)).map((x) => ({ ...x, d: differenze(c, x.k) })).sort((p, q) => p.d.length - q.d.length);
    if (!prove.length || prove[0].d.length) { guai.push(`${eng.sigla} ${c.nome}: ${prove.length ? prove[0].k.t + ' differisce: ' + prove[0].d.join(' · ') : 'nessuna carta rimasta'}`); return null; }
    usate.add(prove[0].i); return prove[0].i;
  };
  const m = { pagina: PAGINA[f], carte: [], nere: {} };
  for (const c of eng.carte) m.carte[c.id] = c.cat === 8 ? 'fog' : c.cat === 9 ? 'lowm' : abbina(c, false);
  for (const c of eng.nere || []) if (c.nome !== eng.carte[c.id].nome) m.nere[c.id] = abbina(c, true);
  const libere = fz.cards.map((k, i) => ({ k, i })).filter((x) => !usate.has(x.i));
  if (libere.length) guai.push(`${eng.sigla}: carte della pagina senza corrispondente: ${libere.map((x) => x.i + ' ' + x.k.t)}`);
  mappa[eng.sigla] = m;
}
if (guai.length) errore('carte non abbinate:\n  ' + guai.join('\n  '));

mkdirSync(qui('../pagina/carte/'), { recursive: true });
writeFileSync(qui('../pagina/carte/carte.css'), css);
writeFileSync(qui('../pagina/carte/fonte.js'), fonte);
writeFileSync(qui('../pagina/carte/mappa.json'), JSON.stringify(mappa));
console.log(`carte: stili ${css.length} caratteri, funzioni ${fonte.length}; abbinate ${Object.values(mappa).reduce((n, m) => n + m.carte.filter((x) => typeof x === 'number').length + Object.keys(m.nere).length, 0)} carte di unità e comando`);
