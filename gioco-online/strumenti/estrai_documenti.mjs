// Reads the user's documents (rulebook and quick reference pages) and writes their text for the documents panel of the
// game, keeping headings, paragraphs, lists and tables, without their styles: the game shows them in its own look.
//   node strumenti/estrai_documenti.mjs   →  pagina/documenti.json
// From the scenario book only the general pages are read: the fifteen scenarios are drawn from scenari.json.
import { readFileSync, writeFileSync } from 'fs';
import { apriBrowser } from './browser.mjs';

const radice = new URL('..', import.meta.url);
const browser = await apriBrowser();
const out = {};
for (const nome of ['rulebook', 'quick', 'scenario']) {
  const pagina = await browser.newPage();
  await pagina.route(/^https?:\/\//, (r) => r.abort());
  await pagina.setContent(readFileSync(new URL(`fonti/${nome}.html`, radice), 'utf8'), { waitUntil: 'load' });
  out[nome] = await pagina.evaluate(() => {
    const spazi = (s) => s.replace(/\s+/g, ' ');
    // inline text: bold, italic, the action names and the die symbols
    const inline = (n) => {
      if (n.nodeType === 3) return spazi(n.textContent).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      if (n.nodeType !== 1) return '';
      const tag = n.tagName.toLowerCase();
      if (tag === 'svg') { const c = n.getAttribute('class') || ''; const d = c.includes('wrath') ? 'Wrath' : c.includes('strat') ? 'Stratagem' : c.includes('warp') ? 'Warp' : null; return d ? `<b class="g-dado-${d.toLowerCase()}">[${d}]</b>` : ''; }
      const dentro = [...n.childNodes].map(inline).join('');
      if (!dentro.trim()) return dentro;
      if (tag === 'br') return '<br>';
      if (tag === 'b' || tag === 'strong') return `<b>${dentro}</b>`;
      if (tag === 'i' || tag === 'em' || tag === 'small') return `<i>${dentro}</i>`;
      if (n.classList.contains('ac')) return `<span class="g-azione">${dentro.trim()}</span>`;
      return dentro;
    };
    const testo = (el) => [...el.childNodes].map(inline).join('').trim();
    const BLOCCHI = 'h1,h2,h3,h4,h5,p,ul,ol,table,dl,div,section,article,nav,header,footer,figure,main,aside';
    const blocchi = [];
    const visita = (el) => {
      for (const c of el.children) {
        const tag = c.tagName.toLowerCase();
        if (['script', 'style', 'nav', 'input', 'label', 'svg', 'button'].includes(tag) || c.hidden) continue;
        // the scenarios themselves are drawn by the game from the same page (scenari.json and mappe.json)
        if (tag === 'section' && /^s\d+$/.test(c.id)) continue;
        if (c.classList.contains('rmap') || c.classList.contains('cd')) continue;   // the sample map and the sample card: pictures, their legends follow
        if (c.classList.contains('key')) { blocchi.push({ t: 'dl', x: [...c.children].map((d) => { const b = d.querySelector('b:not(i b)'); const p = d.querySelector('p'); return b && p ? [testo(b), [testo(p)]] : null; }).filter(Boolean) }); continue; }
        if (/^h[1-5]$/.test(tag)) blocchi.push({ t: 'h', n: Number(tag[1]), x: testo(c), id: el.closest('section')?.id || undefined });
        else if (tag === 'p') { const x = testo(c); if (x) blocchi.push({ t: 'p', x }); }
        else if (tag === 'ul' || tag === 'ol') blocchi.push({ t: 'ul', n: tag === 'ol' ? 1 : 0, x: [...c.children].map(testo) });
        else if (tag === 'table') blocchi.push({ t: 'table', x: [...c.querySelectorAll('tr')].map((r) => [...r.children].map((td) => ({ h: td.tagName === 'TH' || undefined, x: testo(td), c: td.colSpan > 1 ? td.colSpan : undefined }))) });
        else if (tag === 'dl') blocchi.push({ t: 'dl', x: [...c.querySelectorAll('dt, dd')].reduce((a, d) => { if (d.tagName === 'DT') a.push([testo(d), []]); else if (a.length) a[a.length - 1][1].push(testo(d)); return a; }, []) });
        else if (c.querySelector(BLOCCHI)) visita(c);
        else { const x = testo(c); if (x) blocchi.push({ t: 'p', x }); }
      }
    };
    visita(document.body);
    return blocchi;
  });
  await pagina.close();
  console.log(nome, out[nome].length, 'blocchi,', out[nome].filter((b) => b.t === 'h').length, 'titoli');
}
await browser.close();
writeFileSync(new URL('pagina/documenti.json', radice), JSON.stringify(out));
