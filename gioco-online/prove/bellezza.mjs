// Giro 4: beauty, checked.
//  tessere   At least 5 different layouts for each Cover, plus hills, impassable tiles and places: each one painted and
//            compared with the others, pixel by pixel.
//  contrasto Every text of /stile, the start screen and a table, in light, dark and colour blind: at least 4.5 to 1 against
//            what is really behind it (the letters are hidden in a second picture, and the pixels under them are read).
//            The same numbers are worked out as seen with protanopia, deuteranopia and tritanopia.
//  colori    The colours that tell things apart stay apart for the three kinds of colour blindness.
// The user's cards keep their own styles and are left out. With a folder, it saves /stile as seen in the three ways.
//   node prove/bellezza.mjs [cartella per le schermate, o -] [parte: tessere, pagine, tavolo, memoria; senza: tutte] [tema: chiaro, scuro]
// The parts keep each run short: tiles and colours, the first pages, the table, the screens of the saved games; a theme
// alone halves a part again.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser, paginaGioco } from '../strumenti/browser.mjs';
import { passo } from '../strumenti/pilota.mjs';

const foto = process.argv[2] === '-' ? undefined : process.argv[2];
if (foto) mkdirSync(foto, { recursive: true });
const parte = process.argv[3];
const fai = (p) => !parte || parte === p;
let passati = 0, totale = 0;
const prova = (ok, che) => { totale++; if (ok) passati++; console.log(`${ok ? '✓' : '✗'} ${che}`); };
const browser = await apriBrowser();

// ---------------------------------------------------------------- the tiles
if (fai('tessere')) {
  const p = await paginaGioco(browser);
  await p.goto('http://gioco.locale/prova-carte');
  const r = await p.evaluate(async () => {
    const P = await import('/pittura.js');
    const leggi = (q) => { const c = P.dipingi({ bioma: 'rovine', seme: 7, lato: 64, ...q }); return c.getContext('2d').getImageData(0, 0, 64, 64).data; };
    // how much two paintings differ, on average, in the three colours
    const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length / 4); };
    const gruppi = [0, 1, 2, 3].map((cop) => ({ nome: `copertura ${cop}`, tessere: P.DISEGNI[cop].map((_, d) => leggi({ cop, disegno: d })) }));
    gruppi.push({ nome: 'colline', tessere: P.COLLINE.map((_, d) => leggi({ collina: true, disegno: d })) });
    gruppi.push({ nome: 'invalicabili', tessere: P.INVALICABILI.map((_, d) => leggi({ invalicabile: true, disegno: d })) });
    gruppi.push({ nome: 'luoghi', tessere: P.LUOGHI.map((luogo) => leggi({ cop: 1, luogo })) });
    gruppi.push({ nome: 'paesaggi', tessere: Object.values(P.BIOMA_DI_SCENARIO).filter((b, i, t) => t.indexOf(b) === i).map((bioma) => leggi({ bioma, cop: 2 })) });
    return gruppi.map((g) => { let minimo = Infinity; for (let i = 0; i < g.tessere.length; i++) for (let j = i + 1; j < g.tessere.length; j++) minimo = Math.min(minimo, diff(g.tessere[i], g.tessere[j])); return [g.nome, g.tessere.length, Math.round(minimo)]; });
  });
  for (const [nome, quante, minimo] of r) prova((nome.startsWith('copertura') ? quante >= 5 : quante >= 3) && minimo >= 12, `${nome}: ${quante} disegni, i due più simili differiscono di ${minimo} (su 765) in media per punto`);
  await p.close();
}

// ---------------------------------------------------------------- contrast
const MATRICI = {
  normale: null,
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const salvataggi = mkdtempSync(join(tmpdir(), 'bellezza-'));
// one finished game, played by the bot on both sides, for the screens of the saved games
if (fai('memoria')) {
  const dove = (f) => new URL('../motore/' + f, import.meta.url);
  const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(dove(f), 'utf8')).join('\n');
  const p = Partita.nuova(await caricaMotore(readFileSync(dove('motore.wasm'))), mazzi, { scenario: 3, lato: 0, contro: 'bot', nome: 'Bruno', fazione: 'ORK', fazioneBot: 'TYR', livello: 1 }, 'prova', 501);
  while (p.d.fase !== 'fine' || p.tiroAperto()) {
    if (p.d.fase === 'preparazione') { const q = p.domandaPrep; p.comando(q.chi, { t: 'prep', valore: q.opzioni[0] }); continue; }
    if (p.tiroAperto()) { p.rivelaTiro(); continue; }
    const s = p.d.sospesa;
    if (s) { p.esegui(s.lato, s.mossa, { risposte: [...s.risposte, s.domanda.predefinita], visti: s.visti, loggati: s.loggati, bot: s.bot, primaVolta: false }); continue; }
    const q = p.motore.stato(2), l = q.fase === 'puntata' ? (q.lati[0].haPuntato ? 1 : 0) : q.tocca;
    p.esegui(l, p.motore.bot(l, 1).mossa, { bot: p.d.posti[l].bot });
  }
  p.modulo(0, { nome: 'Bruno', strategia: 'tenere il centro', piaciuto: 'i dadi', migliorare: 'niente' });
  const d = p.dati();
  d.codici = { 0: 'codice-uno', 1: 'codice-due', s: 'codice-tre' };
  writeFileSync(join(salvataggi, `partita-${d.id}.json`), JSON.stringify(d));
}
const S = await avvia({ porta: 0, salvataggi, silenzioso: true, seme: 11 });

/** Every visible text of the page with its colour, then the page photographed with and without the letters. */
async function misura(p) {
  await p.evaluate(() => {
    let n = 0;
    const visibile = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
    // not scrolled out of sight inside a box, and (for what can be hit) not under something else
    const inVista = (e) => { const r = e.getBoundingClientRect(); for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.overflow !== 'visible' && !(x instanceof SVGElement)) { const c = x.getBoundingClientRect(); if (r.top < c.top - 2 || r.bottom > c.bottom + 2 || r.left < c.left - 2 || r.right > c.right + 2) return false; } }
      if (e instanceof SVGElement || r.bottom > innerHeight || r.top < 0) return true; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !h || h === e || e.contains(h) || h.contains(e); };
    const scelti = [];
    for (const e of document.body.querySelectorAll('*')) {
      if (e.closest('.tue, [aria-hidden="true"], .g-fantasma, .g-giocata')) continue;
      const svg = e instanceof SVGElement;
      if (svg ? e.tagName.toLowerCase() !== 'text' : ![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
      if (!svg && (e.closest('select') || e.tagName === 'OPTION' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE')) continue;
      if (!visibile(e) || !inVista(e) || e.closest('button:disabled') || e.closest('details:not([open]) > :not(summary)')) continue;
      e.dataset.testo = String(n++);
      scelti.push(e);
    }
  });
  const dati = await p.evaluate(() => [...document.querySelectorAll('[data-testo]')].map((e) => {
    const s = getComputedStyle(e), svg = e instanceof SVGElement;
    let opacita = 1;
    for (let x = e; x && x instanceof Element; x = x.parentElement) opacita *= Number(getComputedStyle(x).opacity);
    if (svg) opacita *= Number(s.fillOpacity);
    const r = e.getBoundingClientRect();
    // only where its own letters are, not those of the elements inside it
    let zone = [r];
    if (!svg) zone = [...e.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim()).flatMap((c) => { const g = document.createRange(); g.selectNodeContents(c); return [...g.getClientRects()]; });
    return { n: e.dataset.testo, colore: svg ? s.fill : s.color, opacita, x: r.left + scrollX, y: r.top + scrollY, zone: zone.map((z) => [z.left + scrollX, z.top + scrollY, z.width, z.height]), testo: e.textContent.trim().slice(0, 30), dove: (e.closest('[class]')?.getAttribute('class') ?? e.tagName).slice(0, 60) };
  }));
  // a long page is photographed whole; the table stays as it is on the screen (a taller picture would lay it out again)
  const lunga = await p.evaluate(() => document.documentElement.scrollHeight > innerHeight + 2);
  const intera = async () => 'data:image/png;base64,' + (await p.screenshot({ fullPage: lunga, animations: 'disabled' })).toString('base64');
  const prima = await intera();
  const velo = await p.addStyleTag({ content: '[data-testo] { color: transparent !important; text-shadow: none !important; caret-color: transparent !important; -webkit-text-fill-color: transparent !important; } svg text[data-testo] { fill-opacity: 0 !important; }' });
  const dopo = await intera();
  await velo.evaluate((e) => e.remove());
  await p.evaluate(() => document.querySelectorAll('[data-testo]').forEach((e) => delete e.dataset.testo));
  return p.evaluate(async ({ dati, prima, dopo, MATRICI }) => {
    const carica = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
    const [a, b] = await Promise.all([carica(prima), carica(dopo)]);
    const tela = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x; };
    const A = tela(a), B = tela(b);
    const lin = (v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; };
    const simula = (rgb, m) => { const l = rgb.map(lin); return m ? m.map((r) => Math.max(0, Math.min(1, r[0] * l[0] + r[1] * l[1] + r[2] * l[2]))) : l; };
    const lum = (l) => .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
    const rapporto = (p, q) => (Math.max(p, q) + .05) / (Math.min(p, q) + .05);
    const colore = (s) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
    return dati.map((d) => {
      const c = colore(d.colore), alfa = (c[3] / 255) * d.opacita;
      const lettere = [];
      for (const [zx, zy, zw, zh] of d.zone) {
        const x = Math.max(0, Math.floor(zx)), y = Math.max(0, Math.floor(zy)), w = Math.min(a.width - x, Math.ceil(zw)), h = Math.min(a.height - y, Math.ceil(zh));
        if (w < 2 || h < 2) continue;
        const pa = A.getImageData(x, y, w, h).data, pb = B.getImageData(x, y, w, h).data;
        // the pixels that hiding the letters changed and that had the letters' own colour (not those of a neighbour's)
        for (let i = 0; i < pa.length; i += 4) { const k = Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]), suo = [0, 1, 2].reduce((s, z) => s + Math.abs(pa[i + z] - (c[z] * alfa + pb[i + z] * (1 - alfa))), 0); if (k > 24 && suo < 300) lettere.push([k, [pb[i], pb[i + 1], pb[i + 2]]]); }
      }
      // nothing changed where the letters are: they cannot be seen at all
      if (lettere.length < 2) return { ...d, invisibile: true };
      // the core of the letters: where hiding them changed most (edges are blends)
      lettere.sort((p, q) => q[0] - p[0]);
      const cuore = lettere.slice(0, Math.max(6, Math.floor(lettere.length * .5)));
      const ris = {};
      for (const [nome, m] of Object.entries(MATRICI)) {
        const v = cuore.map(([, fondo]) => { const t = [0, 1, 2].map((k) => c[k] * alfa + fondo[k] * (1 - alfa)); return rapporto(lum(simula(t, m)), lum(simula(fondo, m))); }).sort((p, q) => p - q);
        ris[nome] = v[Math.floor(v.length * .15)];
      }
      return { ...d, ...ris };
    }).filter(Boolean);
  }, { dati, prima, dopo, MATRICI });
}

const MODI = [['chiaro', 'no'], ['scuro', 'no'], ['chiaro', 'si'], ['scuro', 'si']];
const elenco = async (p) => { await p.goto(`${S.locale}/?chiave=${S.chiave}`); await p.getByRole('button', { name: 'Partite salvate' }).click(); await p.locator('.g-salvata').first().waitFor(); };
const finestra = (quale) => async (p) => { await elenco(p); await p.getByRole('button', { name: quale, exact: true }).first().click(); await p.locator('.g-finestra-fine .g-numeri').first().waitFor(); };
const dellaMemoria = [
  ['elenco delle partite', elenco],
  ['riepilogo', finestra('Riepilogo di tutte')],
  ['rapporto', finestra('Rapporto')],
  ['revisione', async (p) => {
    await elenco(p);
    await p.getByRole('button', { name: 'Rivedi', exact: true }).first().click();
    await p.locator('.g-rivista').waitFor();
    const avanti = async () => { await p.locator('.g-rivista [data-x="avanti"]').click(); await p.waitForTimeout(120); };
    for (let i = 0; i < 12; i++) await avanti();
    // nothing must be passing over the map: banners, the card just played, the dice (they leave by themselves, and a
    // roll still open leaves at the next step)
    for (let i = 0; i < 6; i++) {
      await p.waitForTimeout(2600);
      if (!(await p.locator('.g-striscia, .g-velo-leggero, .g-giocata, .g-tiro').count())) return;
      await avanti();
    }
    throw new Error('la revisione non si è fermata');
  }],
];
const prime = [
  ['/stile', async (p) => { await p.goto(S.locale + '/stile'); await p.waitForFunction(() => document.body.dataset.pedine); }],
  ['inizio', async (p) => { await p.goto(`${S.locale}/?chiave=${S.chiave}`); await p.getByRole('button', { name: 'Nuova partita' }).waitFor(); }],
  ['nuova partita', async (p) => { await p.goto(`${S.locale}/?chiave=${S.chiave}`); await p.getByRole('button', { name: 'Nuova partita' }).click(); await p.locator('.g-voce-scenario').first().waitFor(); }],
  ['tavolo', async (p) => {
    await p.goto(`${S.locale}/?chiave=${S.chiave}`);
    await p.getByRole('button', { name: 'Nuova partita' }).click();
    await p.getByRole('button', { name: 'Crea la partita' }).click();
    for (let i = 0; i < 40 && !(await p.locator('.g-tavolo').count()); i++) {
      await p.waitForTimeout(150);
      const pronto = p.getByRole('button', { name: 'Sono pronto' });
      if (await pronto.count()) await pronto.click().catch(() => {});
      const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
      if (await k.count()) await k.first().click().catch(() => {});
    }
    await p.locator('.g-tavolo').waitFor();
    for (let n = 0; n < 40; n++) { await passo(p, 500 + n); await p.waitForTimeout(60); }
    // the table must be still: wait for the bot to stop (the two pictures are taken one after the other)
    for (let uguale = 0, ultimo = -1; uguale < 6; await p.waitForTimeout(500)) { const seq = await p.evaluate(() => window.g.vista().seq); uguale = seq === ultimo ? uguale + 1 : 0; ultimo = seq; }
    await p.waitForTimeout(2000);
  }],
];
const pagine = !parte ? [...prime, ...dellaMemoria] : parte === 'memoria' ? dellaMemoria : prime.filter(([nome]) => (parte === 'tavolo' ? nome === 'tavolo' : parte === 'pagine' && nome !== 'tavolo'));
for (const [tema, daltonici] of MODI.filter(([t]) => !process.argv[4] || t === process.argv[4])) {
  const modo = `${tema}${daltonici === 'si' ? ' daltonici' : ''}`;
  for (const [nome, apri] of pagine) {
    const contesto = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const p = await contesto.newPage();
    const errori = [];
    p.on('pageerror', (e) => errori.push(e.stack));
    await p.addInitScript(([t, d]) => { localStorage.setItem('tema', t); localStorage.setItem('daltonici', d); localStorage.setItem('suoni', 'no'); }, [tema, daltonici]);
    await apri(p);
    await p.waitForFunction(() => !document.documentElement.dataset.dipinge);
    const tutti = await misura(p), r = tutti.filter((x) => !x.invisibile), invisibili = tutti.filter((x) => x.invisibile);
    const bassi = r.filter((x) => x.normale < 4.5);
    const peggiore = (k) => r.reduce((m, x) => Math.min(m, x[k]), Infinity);
    const sim = ['protanopia', 'deuteranopia', 'tritanopia'].map((k) => [k, r.filter((x) => x[k] < 4.5).length]);
    prova(r.length > 5 && !bassi.length && !invisibili.length && sim.every(([, n]) => !n) && !errori.length, `${modo}, ${nome}: ${r.length} testi, il più debole ${peggiore('normale').toFixed(2)} a 1 (protan. ${peggiore('protanopia').toFixed(2)}, deuteran. ${peggiore('deuteranopia').toFixed(2)}, tritan. ${peggiore('tritanopia').toFixed(2)})`);
    for (const x of [...r].filter((x) => x.normale < 4.5 || x.protanopia < 4.5 || x.deuteranopia < 4.5 || x.tritanopia < 4.5).sort((p, q) => p.normale - q.normale).slice(0, 12)) console.log(`    ${x.normale.toFixed(2)} (${x.protanopia.toFixed(2)}/${x.deuteranopia.toFixed(2)}/${x.tritanopia.toFixed(2)}) «${x.testo}» ${x.colore} in ${x.dove} @${Math.round(x.x)},${Math.round(x.y)}`);
    for (const x of invisibili.slice(0, 8)) console.log(`    non si vede: «${x.testo}» ${x.colore} in ${x.dove} @${Math.round(x.x)},${Math.round(x.y)}`);
    if (foto && nome === '/stile' && daltonici === 'si') {
      const png = 'data:image/png;base64,' + (await p.screenshot({ fullPage: true, animations: 'disabled' })).toString('base64');
      for (const [nomeM, m] of Object.entries(MATRICI)) if (m) {
        const u = await p.evaluate(async ([png, m]) => {
          const i = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = png; });
          const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
          const d = x.getImageData(0, 0, c.width, c.height), v = d.data;
          const lin = (n) => { const s = n / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }, srgb = (l) => 255 * (l <= .0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - .055);
          for (let k = 0; k < v.length; k += 4) { const l = [lin(v[k]), lin(v[k + 1]), lin(v[k + 2])]; for (let z = 0; z < 3; z++) v[k + z] = srgb(Math.max(0, Math.min(1, m[z][0] * l[0] + m[z][1] * l[1] + m[z][2] * l[2]))); }
          x.putImageData(d, 0, 0);
          return c.toDataURL('image/png');
        }, [png, m]);
        writeFileSync(join(foto, `stile-${tema}-${nomeM}.png`), Buffer.from(u.split(',')[1], 'base64'));
      }
    } else if (foto && (nome === '/stile' || nome === 'tavolo' || dellaMemoria.some(([n]) => n === nome))) await p.screenshot({ path: join(foto, `${nome.replace(/\W+/g, '')}-${tema}${daltonici === 'si' ? '-dalt' : ''}.png`), fullPage: nome === '/stile' });
    await contesto.close();
  }
}

// ---------------------------------------------------------------- the colours that tell things apart
if (fai('tessere')) {
  const p = await browser.newPage();
  await p.addInitScript(() => { localStorage.setItem('daltonici', 'si'); });
  for (const tema of ['chiaro', 'scuro']) {
    await p.addInitScript((t) => localStorage.setItem('tema', t), tema);
    await p.goto(S.locale + '/stile');
    await p.waitForFunction(() => document.body.dataset.pedine);
    const r = await p.evaluate((MATRICI) => {
      const colore = (v) => { const e = document.createElement('div'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color.match(/[\d.]+/g).map(Number); e.remove(); return c; };
      const lin = (n) => { const s = n / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; };
      const lab = (rgb, m) => { let l = rgb.map(lin); if (m) l = m.map((r) => Math.max(0, Math.min(1, r[0] * l[0] + r[1] * l[1] + r[2] * l[2])));
        const X = (.4124 * l[0] + .3576 * l[1] + .1805 * l[2]) / .95047, Y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2], Z = (.0193 * l[0] + .1192 * l[1] + .9505 * l[2]) / 1.08883;
        const f = (t) => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
        return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; };
      const coppie = [['--g-sqA', '--g-sqB'], ['--g-sqA', '--g-sqC'], ['--g-sqB', '--g-sqC'], ['--g-valido', '--g-errore'], ['--g-valido', '--g-accento']];
      const out = [];
      for (const [a, b] of coppie) for (const [nome, m] of Object.entries(MATRICI)) { const x = lab(colore(a), m), y = lab(colore(b), m); out.push([a, b, nome, Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])]); }
      return out;
    }, MATRICI);
    const peggio = r.reduce((m, x) => (x[3] < m[3] ? x : m));
    prova(peggio[3] >= 20, `${tema} daltonici: squadre, valido, errore e scelta restano diversi nei tre daltonismi; la coppia più vicina è ${peggio[0]} / ${peggio[1]} (${peggio[2]}): ΔE ${peggio[3].toFixed(0)}`);
    for (const x of r.filter((x) => x[3] < 20)) console.log(`    ${x[0]} / ${x[1]} ${x[2]}: ΔE ${x[3].toFixed(1)}`);
  }
  await p.close();
}

console.log(`${passati}/${totale} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(passati === totale ? 0 : 1);
