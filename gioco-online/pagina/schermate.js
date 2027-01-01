// The screens before and after the table: home, new game, waiting room, preparation, saved games, the end.
import { carta, primaCarta, colori, nomeFazione, SIGLE } from './carte.js';
import * as S from './segnalini.js';
import { creaMappa } from './mappa.js';
import { d10 } from './dadi.js';
import { interruttori } from './modi.js';
import { da, testo, finestra } from './finestre.js';

const titolo = (nome, sotto = '') => `<header class="g-testata"><h1 class="g-titolo">${testo(nome)}</h1>${sotto ? `<p>${sotto}</p>` : ''}</header>`;
const piede = () => da(`<footer class="g-piede">Unofficial pitch prototype. Warhammer 40,000 and all faction and unit names are trademarks of Games Workshop Ltd. Undaunted is a trademark of Osprey Games. No affiliation or endorsement is implied.</footer>`);
function pagina(classe, ...parti) {
  const main = da(`<main class="g-schermata ${classe}"></main>`);
  main.append(...parti.filter(Boolean), piede());
  return main;
}
const bottone = (t, fai, classe = '') => { const b = da(`<button class="g-bottone ${classe}">${t}</button>`); b.onclick = fai; return b; };
const barraModi = () => { const d = da('<div class="g-barra-modi"></div>'); d.append(interruttori()); return d; };
// a downloaded game (JSON) opened again, to go through it
const daFile = (ctx) => {
  const e = da('<label class="g-bottone g-bottone-2 g-file">Rivedi una partita da un file<input type="file" accept=".json,application/json"></label>');
  e.querySelector('input').onchange = (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) ctx.daFile(f); };
  return e;
};

export function home(ctx) {
  const { ospite, nome } = ctx;
  const menu = da('<nav class="g-menu"></nav>');
  if (ospite) {
    menu.append(bottone('Nuova partita', () => ctx.vai('crea'), 'g-acceso'), bottone('Partite salvate', () => ctx.vai('salvate'), 'g-bottone-3'));
  } else {
    menu.append(da('<p class="g-riquadro">Per giocare apri il link che ti hanno mandato. Chi avvia il gioco sul proprio computer crea le partite dal link con la chiave.</p>'), daFile(ctx));
  }
  // the version that runs inside the browser has no program behind it: nobody else can connect
  if (ctx.soloBot) menu.append(da('<p class="g-tenue">Qui si gioca contro il bot e le partite restano in questo browser. Per giocare con un amico serve il programma da scaricare.</p>'));
  if (ctx.ultima) menu.append(bottone('Riprendi l’ultima partita', () => ctx.entra(ctx.ultima), 'g-bottone-2'));
  menu.append(bottone('Regolamento e carte', () => ctx.documenti('rulebook'), 'g-bottone-2'));
  return pagina('g-home', barraModi(), da(titolo(ctx.nomeGioco, 'Due mazzi, una mappa di caselle quadrate, i dadi da dieci. Prototipo non ufficiale.')), menu, ventaglio());
}

// a hand of five heroes under the menu, each time from five different factions: only to be looked at
function ventaglio() {
  const box = da('<div class="g-ventaglio" aria-hidden="true"></div>');
  const sigle = [...SIGLE].sort(() => Math.random() - .5).slice(0, 5);
  box.append(...sigle.map((s) => primaCarta(s)));
  return box;
}

/** The first thing a friend sees with their link: just their name and one button. */
export function invito(ctx) {
  const box = da(`<form class="g-riquadro g-invito"><label class="g-etichetta" for="g-nome">Come ti chiami?</label><input id="g-nome" class="g-campo" maxlength="24" autocomplete="nickname"><button class="g-bottone g-acceso" type="submit">Entra</button></form>`);
  box.querySelector('input').value = ctx.nome;
  box.onsubmit = (e) => { e.preventDefault(); ctx.entra(ctx.codice, box.querySelector('input').value.trim()); };
  setTimeout(() => box.querySelector('input').focus(), 50);
  return pagina('g-home', barraModi(), da(titolo(ctx.nomeGioco, 'Ti hanno invitato a una partita.')), box);
}

export function crea(ctx) {
  const scelte = { scenario: ctx.scenari[0].n, lato: 0, contro: 'bot', fazione: 'SM', fazioneBot: 'NEC', livello: 1 };
  const main = pagina('g-crea', barraModi(), da(titolo('Nuova partita')));
  const form = da('<div class="g-crea-corpo"></div>');
  main.insertBefore(form, main.lastElementChild);

  const elenco = da('<section class="g-scenari"><h2 class="g-banda">Scenario</h2><div class="g-scenari-lista"></div></section>');
  const anteprima = da('<section class="g-anteprima"></section>');
  const opzioni = da('<section class="g-opzioni"></section>');
  form.append(elenco, anteprima, opzioni);

  const disegnaElenco = () => {
    const lista = elenco.querySelector('.g-scenari-lista');
    lista.replaceChildren(...ctx.scenari.map((s) => {
      const pronto = ctx.pronti.scenari.includes(s.n);
      const b = da(`<button class="g-voce-scenario${s.n === scelte.scenario ? ' g-scelto' : ''}" ${pronto ? '' : 'disabled'}><span class="g-numero">${s.n}</span><span><b>${testo(s.nome)}</b><small>${testo(s.etichette.filter((e) => !/tiles|Mirrored|,/.test(e)).join(' · '))}${pronto ? '' : ' · presto'}</small></span></button>`);
      b.onclick = () => { scelte.scenario = s.n; disegnaElenco(); disegnaAnteprima(); };
      return b;
    }));
    const caso = bottone('A caso', () => { const p = ctx.pronti.scenari; scelte.scenario = p[Math.floor(Math.random() * p.length)]; disegnaElenco(); disegnaAnteprima(); }, 'g-bottone-2 g-bottone-piccolo');
    lista.append(caso);
  };
  const disegnaAnteprima = () => {
    const s = ctx.scenari.find((x) => x.n === scelte.scenario);
    anteprima.replaceChildren(da(`<h2 class="g-banda g-banda-3">${testo(s.nome)}</h2>`), da(`<p class="g-tags">${s.etichette.map((e) => `<span>${testo(e)}</span>`).join('')}</p>`), da('<div class="g-anteprima-mappa"></div>'), da(`<p class="g-racconto">${testo(s.racconto)}</p>`), da(`<div class="g-obiettivi-anteprima">${s.obiettivi.map((o) => `<p class="g-riquadro"><b>${testo(o.titolo)}</b><br>${o.testo}</p>`).join('')}</div>`));
    const m = ctx.mappe[s.mappa];
    const vuoto = { faroStelle: 0, lati: [0, 1].map(() => ({ pedine: [], segni: [], portali: [], fumo: [], mine: [], oath: -1 })) };
    const mm = creaMappa(anteprima.querySelector('.g-anteprima-mappa'), m, { carte: null, sigle: [scelte.lato === 0 ? scelte.fazione : scelte.fazioneBot, scelte.lato === 0 ? scelte.fazioneBot : scelte.fazione], seme: s.n, anteprima: true });
    mm.aggiorna(vuoto);
  };
  const gruppo = (etichetta, voci, chiave, dopo) => {
    const g = da(`<fieldset class="g-gruppo"><legend class="g-etichetta">${etichetta}</legend><div></div></fieldset>`);
    const disegna = () => g.lastElementChild.replaceChildren(...voci().map(([v, t, ok = true, stile = '']) => {
      const b = da(`<button type="button" class="g-scelta-b${scelte[chiave] === v ? ' g-scelto' : ''}" ${ok ? '' : 'disabled'} style="${stile}">${t}</button>`);
      b.onclick = () => { scelte[chiave] = v; dopo?.(); tutto(); };
      return b;
    }));
    g.ridisegna = disegna;
    return g;
  };
  const fazioni = (chiave) => () => ctx.fazioni.map((f) => [f.sigla, `<span class="g-emblema-b">${emblemaDi(f.sigla)}</span><span>${testo(f.nome)}${ctx.pronti.fazioni.includes(f.sigla) ? '' : '<small>presto</small>'}</span>`, ctx.pronti.fazioni.includes(f.sigla), colori(f.sigla)]);
  const gruppi = [
    gruppo('Contro chi', () => [['bot', 'Il bot'], ['amico', 'Un amico']].filter(([v]) => !ctx.soloBot || v === 'bot'), 'contro'),
    gruppo('Il tuo posto', () => [[0, 'Player 1'], [1, 'Player 2']], 'lato', disegnaAnteprima),
    gruppo('La tua fazione', fazioni('fazione'), 'fazione', disegnaAnteprima),
    gruppo('La fazione del bot', fazioni('fazioneBot'), 'fazioneBot', disegnaAnteprima),
    gruppo('Quanto è bravo il bot', () => [[0, '<span>Facile<small>per imparare</small></span>'], [1, '<span>Normale<small>gioca bene</small></span>'], [2, '<span>Difficile<small>guarda avanti</small></span>']], 'livello'),
  ];
  const nome = da(`<label class="g-etichetta">Il tuo nome<input class="g-campo" maxlength="24" autocomplete="nickname"></label>`);
  nome.querySelector('input').value = ctx.nome;
  const altro = da(`<details class="g-altro"><summary>Regole cambiate e obiettivo della sessione</summary>
    <label class="g-etichetta">Regole cambiate per questa partita<textarea class="g-campo" maxlength="2000"></textarea></label>
    <label class="g-etichetta">Obiettivo della sessione (cosa si vuole provare)<textarea class="g-campo" maxlength="500"></textarea></label></details>`);
  const via = bottone('Crea la partita', () => {
    // the click is answered at once: the program then takes a moment to set the game up
    via.disabled = true;
    via.textContent = 'Preparo la partita…';
    setTimeout(() => { via.disabled = false; via.textContent = 'Crea la partita'; }, 6000);
    const t = altro.querySelectorAll('textarea');
    ctx.ricordaNome(nome.querySelector('input').value.trim());
    ctx.crea({ scenario: scelte.scenario, lato: scelte.lato, contro: scelte.contro, fazione: scelte.fazione, fazioneBot: scelte.fazioneBot, livello: scelte.livello, nome: nome.querySelector('input').value.trim(), regole: t[0].value, obiettivo: t[1].value });
  }, 'g-acceso g-grande g-crea-via');
  const piedeVia = da('<div class="g-crea-piede"></div>');
  piedeVia.append(via);
  // «contro chi» and the seat share a line: on a laptop every choice and the button are in view at once
  const affianco = da('<div class="g-affianco"></div>');
  affianco.append(gruppi[0], gruppi[1]);
  opzioni.append(da('<h2 class="g-banda g-banda-2">La partita</h2>'), nome, affianco, gruppi[2], gruppi[3], gruppi[4], altro, piedeVia, bottone('Indietro', () => ctx.vai('home'), 'g-bottone-2 g-bottone-piccolo'));
  const tutto = () => { for (const g of gruppi) g.ridisegna(); gruppi[3].hidden = gruppi[4].hidden = scelte.contro !== 'bot'; };
  disegnaElenco(); disegnaAnteprima(); tutto();
  return main;
}

export function emblemaDi(sigla) {
  return `<svg viewBox="-32 -32 64 64" aria-hidden="true" style="${S.tema(sigla)}"><circle r="31" style="fill:var(--f)"/>${S.emblema(sigla, '#f8f6f1', 'var(--f)', 0, 0, 44)}</svg>`;
}

/** The same links in a window, from the table or the list of saved games. */
export const finestraLink = (ctx, codici) => finestra('Link della partita', inviti(ctx, codici));

/** The links to send, with the best address first. */
function inviti(ctx, codici) {
  const basi = ctx.indirizzi.length ? ctx.indirizzi : [location.origin];
  const box = da('<section class="g-riquadro g-inviti"></section>');
  const riga = (etichetta, codice, base) => {
    const url = `${base}/?c=${codice}`;
    const r = da(`<div class="g-invito-riga"><b>${etichetta}</b><input class="g-campo" readonly value="${testo(url)}"><button class="g-bottone g-bottone-piccolo g-bottone-3">Copia</button></div>`);
    const b = r.querySelector('button'), i = r.querySelector('input');
    i.onfocus = () => i.select();
    b.onclick = async () => { try { await navigator.clipboard.writeText(url); b.textContent = 'Copiato ✓'; } catch { i.select(); b.textContent = 'Selezionato'; } };
    return r;
  };
  const base = basi[0];
  if (codici.amico) box.append(riga('Per il tuo amico', codici.amico, base));
  box.append(riga('Per chi guarda', codici.guarda, base));
  if (basi.length > 1) box.append(da(`<p class="g-tenue">Altri indirizzi di questo computer: ${basi.slice(1).map((x) => testo(x)).join(', ')}.</p>`));
  if (/localhost|127\.0\.0\.1/.test(base)) box.append(da('<p class="g-tenue">Questo indirizzo funziona solo su questo computer. Per un amico lontano serve il link pubblico (vedi le istruzioni del programma di avvio).</p>'));
  else if (/^http:\/\/(192\.168|10\.|172\.)/.test(base)) box.append(da('<p class="g-tenue">Funziona per chi è sulla stessa rete Wi‑Fi. Per chi è lontano serve il link pubblico.</p>'));
  return box;
}

export function attesa(ctx, v) {
  const io = v.ruolo;
  const posti = da('<div class="g-posti"></div>');
  for (const i of [0, 1]) {
    const p = v.posti[i];
    const r = da(`<section class="g-riquadro g-posto"${p.fazione ? ` style="${colori(p.fazione)}"` : ''}><h3><span class="g-pallino${p.connesso ? ' g-acceso-si' : ''}"></span>Player ${i + 1}: ${p.nome ? testo(p.nome) : '<i>in attesa</i>'}${i === io ? ' (tu)' : ''}</h3>${p.fazione ? `<div class="g-posto-fazione">${emblemaDi(p.fazione)}<b>${testo(nomeFazione(p.fazione))}</b></div>` : '<p class="g-tenue">non ha ancora scelto la fazione</p>'}<p>${p.pronto ? '✓ pronto' : i === io ? 'stai scegliendo' : p.connesso ? 'sta scegliendo' : 'non collegato'}</p></section>`);
    if (i === io) {
      const scelta = da('<div class="g-gruppo"><div></div></div>');
      scelta.firstElementChild.append(...ctx.fazioni.filter((f) => ctx.pronti.fazioni.includes(f.sigla)).map((f) => {
        const b = da(`<button class="g-scelta-b${p.fazione === f.sigla ? ' g-scelto' : ''}" style="${colori(f.sigla)}"><span class="g-emblema-b">${emblemaDi(f.sigla)}</span><span>${testo(f.nome)}</span></button>`);
        b.onclick = () => ctx.manda({ t: 'fazione', fazione: f.sigla });
        return b;
      }));
      r.append(scelta, bottone(p.pronto ? 'Non ancora' : 'Sono pronto', () => ctx.manda({ t: 'pronto', v: !p.pronto }), p.pronto ? 'g-bottone-2' : p.fazione ? 'g-acceso' : ''));
    }
    posti.append(r);
  }
  const s = ctx.scenari.find((x) => x.n === v.scenario);
  return pagina('g-attesa', barraModi(), da(titolo(`Scenario ${s.n}: ${s.nome}`, 'Si comincia quando tutti e due sono pronti.')), posti,
    ctx.codici ? inviti(ctx, ctx.codici) : null,
    v.spettatori.length ? da(`<p class="g-tenue">Guardano: ${v.spettatori.map(testo).join(', ')}</p>`) : null,
    ruoloUscita(ctx));
}
const ruoloUscita = (ctx) => bottone('Esci', () => ctx.esci(), 'g-bottone-2 g-bottone-piccolo');

export function preparazione(ctx, v, statici) {
  const q = v.domanda;
  const s = ctx.scenari.find((x) => x.n === v.scenario);
  const main = pagina('g-preparazione', barraModi(), da(titolo('Preparazione', `Scenario ${s.n}: ${testo(s.nome)}`)));
  const corpo = da('<section class="g-prep-corpo"></section>');
  main.insertBefore(corpo, main.lastElementChild);
  if (!q || !q.opzioni || v.ruolo === 's') {
    corpo.append(da(`<p class="g-riquadro">${q ? `${testo(v.posti[q.chi].nome)} sta scegliendo le carte di partenza…` : 'Preparazione in corso…'}</p>`));
    return main;
  }
  const lato = v.ruolo, sigla = v.posti[lato].fazione, faz = statici.carte.fazioni[lato];
  // one answer for each question: a second click before the next one arrives would be sent as well
  let scelto = false;
  const scegli = (k) => { if (scelto) return; scelto = true; main.classList.add('g-in-attesa'); ctx.manda({ t: 'prep', valore: k, passo: v.passo }); };
  if (q.tipo === 'variante') {
    const c = faz.carte[q.opzioni[0]];
    // a squad with two such cards in its starting deck is asked twice: say so, or it looks like the click was lost
    const gia = q.ctx % 16;
    corpo.append(da(`<h2 class="g-banda">${testo(c.unita)}: ${gia ? `scegli anche la ${['seconda', 'terza', 'quarta'][gia - 1]} carta del mazzo` : 'quale carta parte nel mazzo?'}</h2>`));
    const griglia = da('<div class="g-scelta-carte"></div>');
    for (const k of q.opzioni) {
      const b = da(`<button class="g-carta-scelta" aria-label="${testo(faz.carte[k].nome)}"></button>`);
      b.append(carta(sigla, k));
      b.onclick = () => scegli(k);
      griglia.append(b);
    }
    corpo.append(griglia, da('<p class="g-tenue">Tocca la carta che vuoi. Le altre restano nella riserva: potrai reclutarle durante la partita.</p>'));
  } else if (q.tipo === 'entrata') {
    const u = faz.unita[q.ctx];
    corpo.append(da(`<h2 class="g-banda">${testo(u.nome)}: da dove entra?</h2>`), da('<div class="g-anteprima-mappa g-prep-mappa"></div>'));
    const box = corpo.querySelector('.g-prep-mappa');
    const sigle = [0, 1].map((i) => v.posti[i].fazione);
    const mm = creaMappa(box, statici.mappa, { carte: statici.carte, sigle, seme: s.n, anteprima: true });
    mm.aggiorna({ faroStelle: 0, lati: [0, 1].map(() => ({ pedine: [], segni: [], portali: [], fumo: [], mine: [], oath: -1 })) });
    mm.segnala({ caselle: new Map(q.opzioni.map((t) => [t, 'valida'])), attiva: true });
    mm.suClick((h) => { if (h.t !== undefined && q.opzioni.includes(h.t)) scegli(h.t); });
    const bb = da('<p class="g-scelta-caselle"></p>');
    for (const t of q.opzioni) bb.append(bottone(statici.mappa.caselle[t].nome, () => scegli(t), 'g-bottone-3'));
    corpo.append(bb);
  }
  return main;
}

export function salvate(ctx, partite) {
  const lista = da('<div class="g-salvate"></div>');
  if (!partite) lista.append(da('<p class="g-tenue">Cerco…</p>'));
  else if (!partite.length) lista.append(da('<p class="g-riquadro">Nessuna partita salvata.</p>'));
  else for (const p of partite) {
    const s = ctx.scenari.find((x) => x.n === p.scenario);
    const nomi = p.posti.map((x, i) => x.nome || 'Player ' + (i + 1));
    const vinta = p.riassunto?.vincitore >= 0 ? `vince ${testo(nomi[p.riassunto.vincitore])} al round ${p.riassunto.round}` : 'senza vincitore';
    const r = da(`<article class="g-riquadro g-salvata"><h3>Scenario ${p.scenario}: ${testo(s?.nome ?? '')}</h3><p>${p.posti.map((x, i) => `${testo(nomi[i])}${x.fazione ? ` (${testo(nomeFazione(x.fazione))})` : ''}`).join(' contro ')}</p><p class="g-tenue">${new Date(p.creata).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' })} · ${p.fase === 'fine' ? `finita: ${vinta}${p.riassunto?.minuti ? ` · ${p.riassunto.minuti} min` : ''}` : p.fase === 'gioco' ? `in corso, round ${p.round}` : 'da cominciare'}${p.moduli?.length ? ` · ${p.moduli.length} ${p.moduli.length === 1 ? 'modulo' : 'moduli'}` : ''}</p></article>`);
    const azioni = da('<p class="g-salvata-azioni"></p>');
    if (p.fase === 'fine') {
      azioni.append(bottone('Rivedi', () => ctx.rivedi(p.codice), 'g-bottone-3 g-bottone-piccolo'), bottone('Rapporto', () => ctx.rapporto(p.codice), 'g-bottone-3 g-bottone-piccolo'), bottone('Guarda la fine', () => ctx.entra(p.codice), 'g-bottone-2 g-bottone-piccolo'));
      azioni.append(da(`<a class="g-bottone g-bottone-2 g-bottone-piccolo" href="${ctx.scarica(p.codice)}">Partita (JSON)</a>`), da(`<a class="g-bottone g-bottone-2 g-bottone-piccolo" href="${ctx.scarica(p.codice, 'racconto')}">Racconto</a>`));
    } else {
      azioni.append(bottone('Riprendi', () => ctx.entra(p.codice), 'g-bottone-3 g-bottone-piccolo'));
      if (p.inviti) azioni.append(bottone('Link', () => finestraLink(ctx, p.inviti), 'g-bottone-2 g-bottone-piccolo'));
    }
    r.append(azioni);
    lista.append(r);
  }
  const insieme = da('<p class="g-salvate-insieme"></p>');
  if (partite?.length) insieme.append(bottone('Riepilogo di tutte', () => ctx.riepilogo(partite), 'g-bottone-3'));
  insieme.append(daFile(ctx));
  return pagina('g-salvate-schermata', barraModi(), da(titolo('Partite salvate')), insieme, lista, bottone('Indietro', () => ctx.vai('home'), 'g-bottone-2'));
}

/** The end of a game: who won and why, the downloads and the form. */
export function fine(ctx, v, modulo) {
  const s = v.stato;
  // the one without cards is named: 'the opponent' reads backwards to whoever lost
  const motivi = ['', 'ha raggiunto gli obiettivi', 'Full Rout', 'ha tenuto gli obiettivi', s.vincitore >= 0 ? `${testo(v.posti[1 - s.vincitore].nome)} ha finito le carte` : '', 'nessun vincitore'];
  const box = da('<div class="g-fine-corpo"></div>');
  box.append(da(`<p class="g-vincitore">${s.vincitore >= 0 ? `Vince <b>${testo(v.posti[s.vincitore].nome)}</b> (${testo(nomeFazione(v.posti[s.vincitore].fazione))}) — ${motivi[s.motivo] ?? ''}.` : 'La partita finisce senza vincitore.'}</p>`));
  box.append(da(`<table class="g-punteggi"><tr><th></th>${[0, 1].map((i) => `<th>${testo(v.posti[i].nome)}</th>`).join('')}</tr><tr><td>Punti obiettivo</td><td>${s.lati[0].punti}</td><td>${s.lati[1].punti}</td></tr><tr><td>Punti vittoria</td><td>${s.lati[0].stelle}</td><td>${s.lati[1].stelle}</td></tr><tr><td>Carte perse</td><td>${s.lati[0].rimosse.length}</td><td>${s.lati[1].rimosse.length}</td></tr><tr><td>Round</td><td colspan="2">${s.round}</td></tr></table>`));
  const rivedi = da('<p class="g-scarica"></p>');
  rivedi.append(bottone('Rivedi la partita', () => ctx.rivedi(ctx.codice), 'g-acceso'), bottone('Rapporto', () => ctx.rapporto(ctx.codice), 'g-bottone-3'));
  const scarica = da('<p class="g-scarica"></p>');
  scarica.append(da(`<a class="g-bottone g-bottone-2 g-bottone-piccolo" href="${ctx.scarica(ctx.codice)}" download>Scarica la partita (JSON)</a>`), da(`<a class="g-bottone g-bottone-2 g-bottone-piccolo" href="${ctx.scarica(ctx.codice, 'racconto')}" download>Scarica il racconto</a>`));
  box.append(rivedi, scarica, modulo);
  return finestra('Partita finita', box, { classe: 'g-finestra-fine' });
}
