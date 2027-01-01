// Reads the fifteen scenarios of the scenario book (fonti/scenario.html), writes pagina/scenari.json (texts for the
// screens) and compares every map with the one the engine plays (tiles, Cover, points, hills, impassable, scouted,
// controlled, entry tiles, starting counters, initiative, goals, deck additions). Exits with 1 on any difference.
// node strumenti/estrai_mappe.mjs
import { readFileSync, writeFileSync } from 'fs';
import { apriBrowser } from './browser.mjs';
import { caricaMotore, SCENARI } from '../motore/motore.mjs';

const qui = (p) => new URL(p, import.meta.url);
const browser = await apriBrowser();
const pagina = await browser.newPage();
await pagina.route(/^https?:/, (r) => r.abort());
await pagina.goto('file://' + qui('../fonti/scenario.html').pathname, { waitUntil: 'domcontentloaded' });
const libro = await pagina.evaluate(() => [...document.querySelectorAll('section[id]')].filter((s) => /^s\d+$/.test(s.id)).map((s) => {
  const testo = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
  const html = (e) => (e ? e.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '★').replace(/\s+/g, ' ').trim() : '');
  const caselle = [...s.querySelectorAll('.map .t')].map((t) => {
    const [riga, col] = t.style.gridArea.split('/').map((x) => parseInt(x, 10));
    const ob = t.querySelector('.ob'), cv = t.querySelector('.cv');
    return {
      nome: testo(t.querySelector(':scope > b')), col: col - 1, y: riga - 1,
      cop: t.classList.contains('x') ? 0 : Number(testo(cv?.querySelector('i'))), collina: !!cv?.classList.contains('hl'), invalicabile: t.classList.contains('x'),
      // one star for each relic (r2 only places the second one)
      punti: ob ? Number(testo(ob)) : t.querySelectorAll('svg.rl').length, controllo: ob?.classList.contains('k1') ? 0 : ob?.classList.contains('k2') ? 1 : -1,
      scoperta: [t.classList.contains('s1'), t.classList.contains('s2')], etichetta: testo(t.querySelector(':scope > small')),
      reliquie: t.querySelectorAll('svg.rl').length, antenna: !!t.querySelector('svg.an'),
      entrata: [...t.querySelectorAll('.em')].map((e) => ({ lato: e.classList.contains('e2') ? 1 : 0, squadra: testo(e) })),
    };
  });
  const lati = [...s.querySelectorAll('dl.strip > div')].map((d) => ({
    mazzo: testo(d.querySelector('.dk')),
    note: [...d.querySelectorAll('.dk ~ p, .note')].map(testo).join(' '),
    pedine: [...d.querySelectorAll('.row')].map((r) => ({ casella: testo(r.querySelector('b')), tipi: [...r.querySelectorAll('.cn')].map((c) => ({ tipo: [...c.classList].find((x) => /^k[a-z]+$/.test(x)), sigla: testo(c) })) })),
    entrata: html(d.querySelector('.ent')),
  }));
  return {
    n: Number(s.id.slice(1)), nome: testo(s.querySelector('h2')).replace(/^\d+\s*/, ''),
    etichette: [...s.querySelectorAll('.tags span')].map(testo),
    racconto: testo(s.querySelector('.tale')),
    obiettivi: [...s.querySelectorAll('.goal')].map((g) => ({ titolo: testo(g.querySelector('h3').firstChild), testo: html(g.querySelector('p')), iniziativa: !!g.querySelector('h3 .ini') || undefined })),
    speciali: [...s.querySelectorAll('h3')].filter((h) => /special rules/i.test(h.textContent)).map((h) => html(h.parentElement)).join(''),
    caselle, lati,
  };
}));
await browser.close();

const motore = await caricaMotore(readFileSync(qui('../motore/motore.wasm')));
const mazzi = ['../motore/mazzi_approvati.txt', '../motore/correzioni_dalle_carte.txt'].map((p) => readFileSync(qui(p), 'utf8')).join('\n');
const { mappe, fazioni } = motore.catalogo(mazzi);

const diff = [];
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (libro.length !== 15) diff.push(`scenari nel libro: ${libro.length}`);
for (let m = 0; m < 15; m++) {
  const n = SCENARI[m], l = libro.find((x) => x.n === n), e = mappe[m];
  const d = (cosa) => diff.push(`scenario ${n} ${l.nome}: ${cosa}`);
  const tile = (nome) => e.caselle.findIndex((c) => c.nome === nome);
  if (l.caselle.length !== e.caselle.length) d(`caselle ${l.caselle.length} nel libro, ${e.caselle.length} nel motore`);
  for (const c of l.caselle) {
    const q = e.caselle[tile(c.nome)];
    if (!q) { d(`la casella ${c.nome} non c’è nel motore`); continue; }
    if (q.col !== c.col || q.y !== c.y) d(`${c.nome} posizione ${c.col},${c.y} / ${q.col},${q.y}`);
    if (q.cop !== c.cop) d(`${c.nome} copertura ${c.cop} / ${q.cop}`);
    if (q.punti !== c.punti) d(`${c.nome} punti ${c.punti} / ${q.punti}`);
    if (q.collina !== c.collina) d(`${c.nome} collina ${c.collina} / ${q.collina}`);
    if (q.invalicabile !== c.invalicabile) d(`${c.nome} invalicabile ${c.invalicabile} / ${q.invalicabile}`);
    const t = tile(c.nome);
    for (let i = 0; i < 2; i++) {
      const sc = e.scoperte[i].includes(t), co = e.controllate[i].includes(t);
      // a controlled tile is scouted too: the book shows its control marker
      if ((c.scoperta[i] || c.controllo === i) !== (sc || co)) d(`${c.nome} scoperta P${i + 1} ${c.scoperta[i]} / ${sc}`);
      if ((c.controllo === i) !== co) d(`${c.nome} controllata P${i + 1} ${c.controllo === i} / ${co}`);
    }
    if (c.etichetta === 'Beacon' && e.faro !== t) d(`faro in ${c.nome}, nel motore ${e.faro >= 0 ? e.caselle[e.faro].nome : 'nessuno'}`);
    if (c.etichetta === 'Pad' && e.pad !== t) d(`pad in ${c.nome}, nel motore ${e.pad >= 0 ? e.caselle[e.pad].nome : 'nessuno'}`);
  }
  // entry markers
  for (let i = 0; i < 2; i++) {
    const libroE = l.caselle.filter((c) => c.entrata.some((x) => x.lato === i)).map((c) => c.nome).sort();
    const motoreE = [...new Set(e.entrate[i])].map((t) => e.caselle[t].nome).sort();
    if (!uguali(libroE, motoreE)) d(`entrate P${i + 1} ${libroE} / ${motoreE}`);
  }
  // deck additions
  const forze = [0, 1].map((i) => { const t = l.lati[i].mazzo + ' ' + l.lati[i].note; return (/\+ Line/.test(t) ? 1 : 0) | (/Fire support/.test(t) ? 2 : 0) | (/scout cards start in the supply/i.test(t) ? 4 : 0) | (/\+ Hero/.test(t) ? 16 : 0); });
  if (!uguali(forze, e.forze)) d(`aggiunte al mazzo ${forze} (libro) / ${e.forze} (motore): ${l.lati.map((x) => x.mazzo + ' ' + x.note).join(' | ')}`);
  // initiative
  const chi = l.obiettivi.findIndex((o) => o.iniziativa);
  const casuale = l.etichette.some((t) => /Random initiative/.test(t));
  if ((casuale ? -1 : chi) !== e.iniziativa) d(`iniziativa ${casuale ? 'casuale' : 'P' + (chi + 1)} / ${e.iniziativa}`);
}

// starting counters: every unit of a baseline must stand where the book puts its token, in many games
const sigle = ['SM', 'ORK', 'NEC', 'DRU', 'TAU', 'CHA', 'AEL', 'TYR', 'AM'];
let prove = 0;
for (let m = 0; m < 15; m++) {
  const n = SCENARI[m], l = libro.find((x) => x.n === n), e = mappe[m];
  const dove = (lato, tipo, sigla) => l.lati[lato].pedine.filter((r) => r.tipi.some((t) => t.tipo === tipo && (!sigla || t.sigla === sigla))).map((r) => r.casella);
  for (let f = 0; f < 9; f++) for (let lato = 0; lato < 2; lato++) for (let seme = 1; seme <= 3; seme++) {
    const r = motore.nuova(seme * 31 + f, m, lato === 0 ? f : (f + 1) % 9, lato === 1 ? f : (f + 1) % 9, 0, mazzi);
    if (!r.ok) { diff.push(`scenario ${n}: la partita non parte (${r.errore})`); continue; }
    prove++;
    const s = motore.stato(2);
    const u = fazioni[f].unita;
    for (const p of s.lati[lato].pedine) {
      const x = u[p.u]; const casella = e.caselle[p.t].nome;
      const sq = x.sq === 1 ? 'A' : x.sq === 2 ? 'B' : '';
      const cat = x.cat;   // 0 hero, 1 general, 2 sergeant, 3 infantry, 4 assault, 5 scout, 6 heavy, 7 special
      let attese;
      if (cat === 0) attese = dove(lato, 'khr');
      else if (cat === 5) attese = sq ? dove(lato, 'ksc', 'S' + sq) : [...dove(lato, 'ksc', 'SA'), ...dove(lato, 'ksc', 'SB')];
      else if (cat === 6) attese = dove(lato, 'khw');
      else if (cat === 3) attese = sq === 'B' ? dove(lato, 'kas') : dove(lato, 'kin');
      else if (cat === 4) attese = sq === 'A' ? dove(lato, 'kin') : dove(lato, 'kas');
      else if (cat === 2) attese = sq === 'B' ? dove(lato, 'kas') : sq === 'A' ? dove(lato, 'kin') : [];
      else attese = [];
      if (!attese.includes(casella)) diff.push(`scenario ${n} ${l.nome}: ${sigle[f]} ${x.nome} (P${lato + 1}) parte in ${casella}, il libro dice ${attese.join('/') || 'nessun posto'}`);
    }
  }
}

writeFileSync(qui('../pagina/scenari.json'), JSON.stringify(libro.map((l) => ({ n: l.n, mappa: SCENARI.indexOf(l.n), nome: l.nome, etichette: l.etichette, racconto: l.racconto, obiettivi: l.obiettivi, speciali: l.speciali, lati: l.lati.map((x) => ({ mazzo: x.mazzo, note: x.note, entrata: x.entrata })) }))));
// the board of every scenario, for the previews of the menus (the game itself asks the engine)
writeFileSync(qui('../pagina/mappe.json'), JSON.stringify(mappe.map((m) => ({ nome: m.nome, caselle: m.caselle.map((c) => ({ t: c.t, nome: c.nome, col: c.col, y: c.y, cop: c.cop, punti: c.punti, collina: c.collina, invalicabile: c.invalicabile })), entrate: m.entrate, faro: m.faro, pad: m.pad }))));
const unici = [...new Set(diff)];
console.log(`${libro.length} scenari, ${prove} partenze controllate, differenze: ${unici.length}`);
for (const x of unici.slice(0, 80)) console.log('  ' + x);
process.exit(unici.length ? 1 : 0);
