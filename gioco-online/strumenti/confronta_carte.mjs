// Photographs the 256 cards and the 3 faction sheets in the cards page and in the game, at the same size, and compares
// them pixel by pixel. Passes only with no different pixel.  node strumenti/confronta_carte.mjs
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { apriBrowser, paginaGioco, fontGoogle } from './browser.mjs';

const qui = (p) => new URL(p, import.meta.url);
const browser = await apriBrowser();
const fondo = 'position:fixed;left:0;top:0;width:360px;background:#777;z-index:2147483647;padding:0;margin:0';

async function foto(pagina, quante, prendi) {
  const immagini = [];
  for (let i = 0; i < quante; i++) {
    await pagina.evaluate(([i, stile, prendi]) => {
      document.getElementById('banco-foto')?.remove();
      const banco = document.createElement('div'); banco.id = 'banco-foto'; banco.style.cssText = stile;
      banco.append(window[prendi](i)); document.body.append(banco);
    }, [i, fondo, prendi]);
    const scatola = await pagina.locator('#banco-foto .card, #banco-foto .aid').first();
    immagini.push(await scatola.screenshot({ animations: 'disabled' }));
  }
  return immagini;
}

// the cards page, as it is
// wide enough for the page to lay every card out at its full 360 px (below 1572 px the black cards are narrower)
const originale = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await fontGoogle(originale);
await originale.goto('file://' + qui('../fonti/carte.html').pathname);
await originale.evaluate(() => document.fonts.ready);
await originale.waitForTimeout(300);
const larghezze = await originale.evaluate(() => [...new Set([...document.querySelectorAll('.card')].map((c) => c.offsetWidth))]);
if (larghezze.length !== 1 || larghezze[0] !== 360) throw new Error('le carte della pagina non sono tutte larghe 360: ' + larghezze);
const chiavi = await originale.evaluate(() => {
  // the faction of each card comes from its section; its figure (the text) identifies it
  window.tutte = [...document.querySelectorAll('section.fac')].flatMap((s) => [...s.querySelectorAll('.card, .aid')].map((el) => ({ el, s })));
  window.copia = (i) => { const { el, s } = window.tutte[i]; const d = document.createElement('div'); d.setAttribute('style', s.getAttribute('style')); d.append(el.closest('.slot').cloneNode(true)); return d; };
  return window.tutte.map(({ el, s }) => s.id + '|' + el.innerText.replace(/\s+/g, ' ').trim());
});

// the same cards as the game builds them
const gioco = await paginaGioco(browser, { viewport: { width: 1280, height: 900 } });
await gioco.goto('http://gioco.locale/prova-carte');
const chiaviGioco = await gioco.evaluate(async () => {
  const m = await import('/carte.js');
  await m.preparaCarte();
  const mappa = await (await fetch('/carte/mappa.json')).json();
  const elenco = [];
  for (const [sigla, x] of Object.entries(mappa)) {
    for (let id = 0; id < x.carte.length; id++) elenco.push({ el: m.carta(sigla, id), pagina: x.pagina });
    for (const id of Object.keys(x.nere)) elenco.push({ el: m.carta(sigla, +id, { nera: true }), pagina: x.pagina });
    const s = m.scheda(sigla); if (s) elenco.push({ el: s, pagina: x.pagina });
  }
  // the engine has some cards of the page twice (a card split by the deck changes): once is enough
  const visti = new Set(), unici = [];
  for (const e of elenco) { const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;width:360px'; host.append(e.el); document.body.append(host); const k = e.pagina + '|' + e.el.innerText.replace(/\s+/g, ' ').trim(); host.remove(); if (!visti.has(k)) { visti.add(k); unici.push({ ...e, k }); } }
  window.tutte = unici;
  window.copia = (i) => window.tutte[i].el.cloneNode(true);
  return unici.map((u) => u.k);
});

const carte = chiavi.filter((k) => !/^[a-z-]+\|(WAAAGH|Pain|Dark Gods)/i.test(k));
console.log(`pagina: ${chiavi.length} (carte ${carte.length}); gioco: ${chiaviGioco.length}`);
// pair by faction and text (equal copies of one card pair in order)
const code = new Map(); chiaviGioco.forEach((k, i) => (code.get(k) ?? code.set(k, []).get(k)).push(i));
const manca = chiavi.filter((k) => !code.has(k));
const A = await foto(originale, chiavi.length, 'copia');
const B = await foto(gioco, chiaviGioco.length, 'copia');
let diverse = 0; const nomi = [];
for (let i = 0; i < chiavi.length; i++) {
  const j = code.get(chiavi[i])?.[0];
  if (j === undefined) continue;
  if (!A[i].equals(B[j])) {
    // count the pixels that differ (PNG bytes can differ only if the pixels do, but say how many)
    const n = await gioco.evaluate(async ([a, b]) => {
      const img = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
      const x = await img(a), y = await img(b); if (x.width !== y.width || x.height !== y.height) return -1;
      let n = 0; for (let p = 0; p < x.data.length; p += 4) if (x.data[p] !== y.data[p] || x.data[p + 1] !== y.data[p + 1] || x.data[p + 2] !== y.data[p + 2] || x.data[p + 3] !== y.data[p + 3]) n++;
      return n;
    }, [A[i].toString('base64'), B[j].toString('base64')]);
    if (n !== 0) {
      diverse++; nomi.push(`${chiavi[i].slice(0, 70)} (${n} pixel)`);
      mkdirSync(qui('../prove/schermate/'), { recursive: true });
      writeFileSync(qui(`../prove/schermate/carta-${i}-pagina.png`), A[i]); writeFileSync(qui(`../prove/schermate/carta-${i}-gioco.png`), B[j]);
    }
  }
}
await browser.close();
const trovate = chiavi.length - manca.length;
console.log(`confrontate ${trovate} su ${chiavi.length}; diverse ${diverse}; senza corrispondente nel gioco ${manca.length}`);
for (const n of nomi.slice(0, 12)) console.log('  ' + n);
for (const k of manca.slice(0, 12)) console.log('  manca: ' + k.slice(0, 90));
process.exit(diverse || manca.length || carte.length !== 256 || chiavi.length - carte.length !== 3 ? 1 : 0);
