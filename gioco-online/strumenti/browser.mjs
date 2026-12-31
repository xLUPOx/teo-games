// What the tools and the tests share: a headless Chrome, the game's files served without a server, and the two fonts
// of the cards page, taken from @fontsource (Google Fonts is not always reachable).
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'fs';

const radice = new URL('..', import.meta.url);
const FONT = new URL('node_modules/@fontsource/', radice);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];

export async function apriBrowser() {
  const eseguibile = process.env.CHROME || CHROME.find((p) => existsSync(p));
  return chromium.launch({ executablePath: eseguibile, args: ['--disable-background-networking', '--disable-component-update', '--font-render-hinting=none'] });
}

export function cssFont(base) {
  const range = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', 'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' };
  const facce = [['Saira Stencil One', 'saira-stencil-one', 400, 'normal'], ...[[400, 'normal'], [500, 'normal'], [600, 'normal'], [700, 'normal'], [500, 'italic']].map(([w, s]) => ['Zilla Slab', 'zilla-slab', w, s])];
  return facce.flatMap(([famiglia, cartella, peso, stile]) => Object.entries(range).map(([sub, u]) =>
    `@font-face{font-family:'${famiglia}';font-style:${stile};font-weight:${peso};font-display:block;src:url(${base}${cartella}/files/${cartella}-${sub}-${peso}-${stile}.woff2) format('woff2');unicode-range:${u}}`)).join('\n');
}

/** For the pages of the user, which ask Google Fonts: answer with the same families from @fontsource. */
export async function fontGoogle(pagina) {
  await pagina.route(/^https?:\/\//, (r) => {
    const u = new URL(r.request().url());
    if (u.host === 'fonts.googleapis.com') return r.fulfill({ contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: cssFont('https://fonts.locale/') });
    if (u.host === 'fonts.locale') return r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: readFileSync(new URL(u.pathname.slice(1), FONT)) });
    return r.abort();
  });
}

const TIPI = { js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', html: 'text/html; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', png: 'image/png' };

/** A page of the game read straight from disk at http://gioco.locale/ (no server needed). */
export async function paginaGioco(browser, opzioni = {}) {
  const pagina = await browser.newPage(opzioni);
  await pagina.route('http://gioco.locale/**', (r) => {
    let p = new URL(r.request().url()).pathname;
    if (p === '/prova-carte') return r.fulfill({ contentType: TIPI.html, body: `<!doctype html><html lang="it"><head><meta charset="utf-8"><link rel="stylesheet" href="/font.css"><link rel="stylesheet" href="/carte/carte.css"></head><body></body></html>` });
    if (p === '/font.css') return r.fulfill({ contentType: TIPI.css, body: cssFont('/font/') });
    const file = p.startsWith('/font/') ? new URL(p.slice(6), FONT) : p.startsWith('/motore/') ? new URL('.' + p, radice) : new URL('pagina' + p, radice);
    if (!existsSync(file)) return r.fulfill({ status: 404, body: 'non trovato ' + p });
    return r.fulfill({ contentType: TIPI[p.split('.').pop()] || 'application/octet-stream', body: readFileSync(file) });
  });
  return pagina;
}
