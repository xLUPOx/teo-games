// Rulebook, scenario book, cards and quick reference inside the game, in the game's look, with a search box.
// The texts are the user's own pages (documenti.json, scenari.json); the quick reference is shown corrected where the
// rulebook or the scenario book say otherwise, with the list of the corrections on top.
import { raccolta, scheda, nomeFazione, colori, carta, SIGLE } from './carte.js';
import { creaMappa } from './mappa.js';
import { da, testo, finestra } from './finestre.js';

const SCHEDE = [['rulebook', 'Regolamento'], ['scenario', 'Scenario book'], ['carte', 'Carte'], ['quick', 'Quick reference']];
export const CORREZIONI = [
  ['Scenario goals', 'La tabella degli obiettivi era di quando gli scenari erano quattro. Ora sono quindici, in sei tipi di missione: per esempio in The beacon al Player 2 bastano 4 punti (non 5). La tabella qui sotto è presa dallo Scenario book.'],
  ['Full Rout', 'In Capture the flag e in The beacon una Full Rout fa vincere chi la ottiene, anche con meno punti (non chi ha più punti). Negli scenari 5 e 8 non chiude la partita; nello scenario 9 non la chiude quella del difensore.'],
  ['Fallen', 'L’unità Necron resta in campo con il segnalino solo se è entro 2 caselle dal suo Ruler; più lontano, o senza Ruler, fa Return.'],
  ['Setup and the round', 'Negli scenari con due segnalini di entrata la squad A entra da uno e la squad B dall’altro; per le altre unità scegli tu.'],
];

const blocco = (b) => {
  const classe = b.corretto ? ' class="g-corretto"' : '';
  if (b.t === 'h') { const n = Math.min(5, b.n + 1); return `<h${n}${classe}>${b.x}</h${n}>`; }
  if (b.t === 'p') return `<p${classe}>${b.x}</p>`;
  if (b.t === 'ul') return `<${b.n ? 'ol' : 'ul'}${classe}>${b.x.map((x) => `<li>${x}</li>`).join('')}</${b.n ? 'ol' : 'ul'}>`;
  if (b.t === 'dl') return `<dl${classe}>${b.x.map(([t, d]) => `<dt>${t}</dt>${d.map((x) => `<dd>${x}</dd>`).join('')}`).join('')}</dl>`;
  if (b.t === 'table') return `<div class="g-tab-scorri${b.corretto ? ' g-corretto' : ''}"><table>${b.x.map((r) => `<tr>${r.map((c) => { const t = c.h ? 'th' : 'td'; return `<${t}${c.c ? ` colspan="${c.c}"` : ''}>${c.x}</${t}>`; }).join('')}</tr>`).join('')}</table></div>`;
  return '';
};
const soloTesto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<');
const evidenzia = (html, q) => (q ? html.replace(new RegExp(`(<[^>]*>)|(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), (m, tag, hit) => tag ?? `<mark>${hit}</mark>`) : html);
// a document as sections: each heading with what follows it up to the next heading
function sezioni(blocchi) {
  const out = [{ capo: null, corpo: [] }];
  for (const b of blocchi) {
    if (b.t === 'h') out.push({ capo: b, corpo: [] });
    else out[out.length - 1].corpo.push(b);
  }
  return out;
}
const htmlSezione = (s) => (s.capo ? blocco(s.capo) : '') + s.corpo.map(blocco).join('');
const testoSezione = (s) => soloTesto(htmlSezione(s)).toLowerCase();
const azioneDi = (capo) => capo?.x.match(/class="g-azione">([^<]+)</)?.[1].replace(/\s+(X\b.*|new)$/, '').replace(/\s+X$/, '').trim();

/** The rulebook sections of some actions, by their names as printed on the cards. */
function sezioniAzioni(blocchi, azioni) {
  const nomi = new Set(azioni.map((a) => (a === 'Oath' ? 'Oath of Moment' : a)));
  return sezioni(blocchi).filter((s) => s.capo?.n === 4 && nomi.has(azioneDi(s.capo)));
}

function quickCorretta(dati) {
  const b = dati.documenti.quick.map((x) => ({ ...x }));
  const trova = (titolo, n = 3) => b.findIndex((x) => x.t === 'h' && x.n === n && soloTesto(x.x).trim() === titolo);
  const dopo = (i, tipo) => { for (let k = i + 1; k < b.length && b[k].t !== 'h'; k++) if (b[k].t === tipo) return k; return -1; };
  const full = dopo(trova('Full Rout'), 'p');
  if (full > 0) b[full] = { t: 'p', corretto: true, x: 'The enemy has no Control unit on the board able to act: each one is routed, Fallen or off the board. A Full Rout wins the game, even with fewer objective points. It does not end the game in scenarios 5 and 8; in scenario 9 the Full Rout of the defender does not end it.' };
  const obiettivi = dopo(trova('Scenario goals'), 'table');
  if (obiettivi > 0) b[obiettivi] = {
    t: 'table', corretto: true,
    x: [[{ h: 1, x: 'Scenario' }, { h: 1, x: 'Player 1' }, { h: 1, x: 'Player 2' }], ...dati.scenari.map((s) => [{ h: 1, x: `${s.n}. ${testo(s.nome)}<br><i>${testo(s.etichette[0])}</i>` }, { x: s.obiettivi[0]?.testo ?? '' }, { x: s.obiettivi[1]?.testo ?? '' }])],
  };
  const fallen = dopo(trova('Fallen'), 'p');
  if (fallen > 0) b[fallen] = { t: 'p', corretto: true, x: 'Necrons only. A unit hit with no card left, within 2 tiles of its Ruler, takes a rout marker and stays where it is: it cannot act or be targeted, and counts as routed. Farther away, or without the Ruler, it Returns.' };
  const setup = trova('Setup and the round', 2);
  if (setup >= 0) {
    let k = setup + 1;
    while (k < b.length && b[k].t !== 'h') k++;
    b.splice(k, 0, { t: 'p', corretto: true, x: 'With two entry markers, squad A enters at one and squad B at the other. For a unit of another squad, or of none, you choose.' });
  }
  return b;
}

export function apriDocumenti(dati, { scheda: inizio = 'rulebook', azioni = null, sigle = ['SM', 'NEC'], cerca = '' } = {}) {
  const box = da(`<div class="g-documenti">
    <nav class="g-schede">${SCHEDE.map(([k, t]) => `<button class="g-scheda" data-k="${k}">${t}</button>`).join('')}</nav>
    <input class="g-campo g-cerca" type="search" placeholder="Cerca…" aria-label="Cerca nei documenti">
    <div class="g-doc-corpo" tabindex="0"></div>
  </div>`);
  const corpo = box.querySelector('.g-doc-corpo'), campo = box.querySelector('.g-cerca');
  let attiva = inizio, fazione = sigle[0], tempo = null;
  campo.value = cerca;

  function disegna() {
    for (const b of box.querySelectorAll('.g-scheda')) { b.classList.toggle('g-scelto', b.dataset.k === attiva); b.setAttribute('aria-current', b.dataset.k === attiva ? 'page' : 'false'); }
    const q = campo.value.trim().toLowerCase();
    corpo.scrollTop = 0;
    if (attiva === 'rulebook') testuale(dati.documenti.rulebook, q, azioni ? sezioniAzioni(dati.documenti.rulebook, azioni) : null);
    else if (attiva === 'quick') testuale(quickCorretta(dati), q, null, `<section class="g-riquadro g-correzioni"><h3>Correzioni</h3><p>Questo riassunto è più vecchio di regolamento e scenario book: dove non coincidevano valgono loro.</p><ul>${CORREZIONI.map(([t, x]) => `<li><b>${t}.</b> ${x}</li>`).join('')}</ul></section>`);
    else if (attiva === 'scenario') scenari(q);
    else carte(q);
  }
  function testuale(blocchi, q, dellaCarta, inTesta = '') {
    const parti = sezioni(blocchi);
    const visibili = q ? parti.filter((s) => testoSezione(s).includes(q)) : parti;
    let html = q ? `<p class="g-tenue">${visibili.length ? `${visibili.length} ${visibili.length === 1 ? 'parte trovata' : 'parti trovate'}` : 'Nessun risultato.'}</p>` : inTesta;
    if (dellaCarta?.length && !q) html += `<section class="g-riquadro g-azioni-carta"><h3 class="g-stencil">Le azioni di questa carta</h3>${dellaCarta.map(htmlSezione).join('')}</section><h3 class="g-stencil">Tutto il regolamento</h3>`;
    html += visibili.map((s) => evidenzia(htmlSezione(s), q)).join('');
    corpo.innerHTML = html;
  }
  function scenari(q) {
    corpo.replaceChildren();
    const generali = da(`<details class="g-generali"${q ? ' open' : ''}><summary class="g-stencil">Come si legge uno scenario, tipi di missione, mazzi</summary>${dati.documenti.scenario.filter((b) => !(b.t === 'p' && /trademarks/i.test(b.x))).map((b) => evidenzia(blocco(b), q)).join('')}</details>`);
    if (!q || soloTesto(generali.innerHTML).toLowerCase().includes(q)) corpo.append(generali);
    const osserva = new IntersectionObserver((voci) => {
      for (const v of voci) if (v.isIntersecting) { osserva.unobserve(v.target); disegnaMappa(v.target); }
    }, { root: corpo, rootMargin: '300px' });
    let trovati = 0;
    for (const s of dati.scenari) {
      const contenuto = `<h3><span class="g-numero">${s.n}</span> ${testo(s.nome)}</h3><p class="g-tags">${s.etichette.map((e) => `<span>${testo(e)}</span>`).join('')}</p><p class="g-racconto">${testo(s.racconto)}</p><div class="g-doc-mappa" data-m="${s.mappa}" data-n="${s.n}"></div><div class="g-obiettivi-anteprima">${s.obiettivi.map((o, i) => `<p class="g-riquadro"><b>${testo(o.titolo)}${o.iniziativa ? ' · Initiative' : ''}</b><br>${o.testo}<br><span class="g-tenue">${testo(s.lati[i].mazzo)}${s.lati[i].note ? ' · ' + testo(s.lati[i].note) : ''} · ${s.lati[i].entrata.replace(/<br>/g, ', ')}</span></p>`).join('')}</div>${s.speciali ? `<div class="g-speciali">${s.speciali}</div>` : ''}`;
      if (q && !soloTesto(contenuto).toLowerCase().includes(q)) continue;
      trovati++;
      const sez = da(`<section class="g-doc-scenario">${evidenzia(contenuto, q)}</section>`);
      corpo.append(sez);
      osserva.observe(sez.querySelector('.g-doc-mappa'));
    }
    if (q) corpo.prepend(da(`<p class="g-tenue">${trovati ? `${trovati} scenari trovati` : 'Nessuno scenario trovato.'}</p>`));
  }
  function disegnaMappa(el) {
    const m = dati.mappe[Number(el.dataset.m)];
    const mm = creaMappa(el, m, { carte: null, sigle, seme: Number(el.dataset.n), anteprima: true });
    mm.aggiorna({ faroStelle: 0, lati: [0, 1].map(() => ({ pedine: [], segni: [], portali: [], fumo: [], mine: [], oath: -1 })) });
  }
  function carte(q) {
    corpo.replaceChildren();
    const scegli = da('<div class="g-fazioni-doc"></div>');
    for (const f of SIGLE) {
      const b = da(`<button class="g-bottone g-bottone-piccolo${f === fazione && !q ? ' g-premuto' : ''}" style="${colori(f)}">${testo(nomeFazione(f))}</button>`);
      b.onclick = () => { fazione = f; campo.value = ''; disegna(); };
      scegli.append(b);
    }
    corpo.append(scegli);
    const griglia = da('<div class="g-griglia-carte"></div>');
    let trovate = 0;
    for (const f of q ? SIGLE : [fazione]) {
      for (const el of raccolta(f)) {
        if (q && !el.textContent.toLowerCase().includes(q)) continue;
        trovate++;
        const fig = da('<figure class="g-in-elenco"></figure>');
        fig.append(el);
        const art = el.querySelector('article');
        fig.tabIndex = 0;
        fig.setAttribute('role', 'button');
        fig.setAttribute('aria-label', `Ingrandisci ${art?.getAttribute('aria-label') ?? 'la carta'}`);
        fig.onclick = () => { const grande = da('<div class="g-carta-grande"></div>'); grande.append(el.cloneNode(true)); finestra(nomeFazione(f), grande); };
        griglia.append(fig);
      }
      const aiuto = scheda(f);
      if (aiuto && (!q || aiuto.textContent.toLowerCase().includes(q))) { const fig = da('<figure class="g-in-elenco g-scheda-fazione"></figure>'); fig.append(aiuto); griglia.append(fig); trovate++; }
    }
    if (q) corpo.append(da(`<p class="g-tenue">${trovate ? `${trovate} ${trovate === 1 ? 'carta trovata' : 'carte trovate'}` : 'Nessuna carta trovata.'}</p>`));
    corpo.append(griglia);
  }

  for (const b of box.querySelectorAll('.g-scheda')) b.onclick = () => { attiva = b.dataset.k; azioni = null; disegna(); };
  campo.oninput = () => { clearTimeout(tempo); tempo = setTimeout(disegna, 150); };
  const w = finestra('Regolamento e carte', box, { classe: 'g-finestra-documenti' });
  disegna();
  return w;
}
