// How each action is clicked, and the words of the instruction line. The action names stay as printed on the cards.

export const MOVIMENTO = ['Move', 'Scout', 'Stalk', 'Guide', 'Lead', 'Jump', 'Group Move', 'Teleport', 'Ride Through'];
export const ATTACCO_PEDINA = ['Attack', 'Suppress', 'Pierce', 'Demo', 'Melee Attack', 'Flame', 'Push Attack', 'Pull Attack'];
export const ATTACCO_CASELLA = ['Grenade', 'Blast', 'Bomb', 'Area Suppress', 'Tile Suppress'];
export const CARICA = ['Charge', 'Breach', 'Push Charge'];

// actions whose acting counter makes no difference to what happens: nobody is asked for it
export const SENZA_ATTORE = ['Inspire', 'Force', 'Ready', 'Bolster', 'Support', 'Command', 'Relay', 'Synaptic Surge', 'Shadow in the Warp', 'Recon', 'Conceal', 'Poison Recon', 'Oath', 'Markerlight', 'Dark Pact', 'Fighting Juice', 'Rebirth', '+1', '+2 Pain', 'Foresight', 'Put back'];

/**
 * What must be clicked for an option, in order. Each key: { tipo: 'pezzo'|'casella'|'carta', id, lato?, u?, t?, k?, chi, libera? }
 * lato: the side of the player; stato: the engine's picture; x: one option. libera: clicks that may come in any order.
 */
export function chiavi(x, lato, stato) {
  const nemico = 1 - lato;
  const nome = x.nome;
  const mio = (u, chi, libera) => ({ tipo: 'pezzo', id: `p${lato}:${u}`, lato, u, chi, libera });
  const suo = (u, chi = 'bersaglio', libera) => ({ tipo: 'pezzo', id: `p${nemico}:${u}`, lato: nemico, u, chi, libera });
  const casella = (t, chi = 'arrivo', libera) => ({ tipo: 'casella', id: 't' + t, t, chi, libera });
  const out = [];
  const attore = SENZA_ATTORE.includes(nome) ? -1 : nome === 'Guide' || nome === 'Teleport' ? x.tu : x.u;
  if (attore >= 0) out.push(mio(attore, 'attore'));
  // a unit that is not on the board yet enters first: by which tile is a choice when there are two
  if (x.posto >= 0) out.push(casella(x.posto, 'ingresso'));
  const arrivo = x.via.length ? x.via[x.via.length - 1] : -1;
  const qui = x.posto >= 0 ? x.posto : stato.lati[lato].pedine.find((p) => p.u === attore)?.t ?? -1;
  if (nome === 'Inspire' || nome === 'Force') {
    for (const k of [x.tu, x.tt]) if (k >= 0) out.push({ tipo: 'carta', id: `c${k}`, k, chi: 'ripeti' });
  } else if (nome === 'Ready') {
    const chi = x.maschera ? [...Array(32).keys()].filter((u) => (x.maschera >> u) & 1) : [x.tu];
    for (const u of chi) out.push(mio(u, 'rialza', true));
  } else if (nome === 'Oath') out.push(suo(x.tu, 'oath'));
  else if (nome === 'Poison Recon') out.push(suo(x.tu, 'veleno'));
  else if (nome === 'Markerlight') { for (const u of [x.tu, x.tt]) if (u >= 0) out.push(suo(u, 'marca', true)); }
  else if (nome === 'Dark Pact') { if (x.tu >= 0) out.push(mio(x.tu, 'marchio')); }
  else if (nome === 'Fighting Juice') out.push(mio(x.tu, 'bevi'));
  else if (nome === 'Mine' || nome === 'Spawn') { for (const t of [x.tt, x.ct]) if (t >= 0) out.push(casella(t, nome === 'Mine' ? 'mina' : 'nascita', true)); }
  else if (nome === 'Portal') {
    if (x.tt >= 0) out.push(casella(x.tt, 'portale'));
    if (x.ct >= 0) out.push(casella(x.ct, x.tt >= 0 ? 'sposta' : 'chiudi'));
  } else if (nome === 'Put back') return out;
  else if (nome === 'Teleport') out.push(casella(x.tt));
  else if (nome === 'Group Move') { if (x.tt >= 0) out.push(casella(x.tt, 'gruppo')); else if (arrivo >= 0) out.push(casella(arrivo)); }
  else if (nome === 'Assault' || nome === 'Backstep') {
    out.push(casella(arrivo >= 0 ? arrivo : qui, 'arrivo'));
    if (x.tu >= 0) out.push(suo(x.tu)); else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
  } else if (nome === 'Reposition') {
    if (x.tu >= 0) out.push(suo(x.tu)); else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
    out.push(casella(arrivo >= 0 ? arrivo : qui, 'arrivo'));
  } else if (CARICA.includes(nome)) {
    if (x.tu >= 0) out.push(suo(x.tu)); else if (x.ct >= 0) out.push(casella(x.ct, 'arrivo'));
  } else if (ATTACCO_CASELLA.includes(nome)) out.push(casella(x.tt >= 0 ? x.tt : qui, 'bersaglio'));
  else if (ATTACCO_PEDINA.includes(nome)) {
    if (x.tu >= 0) out.push(suo(x.tu)); else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
  } else if (arrivo >= 0) out.push(casella(arrivo));
  else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
  return out;
}

/** The instruction for the next click. n: cards already picked; si: a button can stop before this click. */
export function chiedi(k, nome, n = 0, si = false) {
  if (k.tipo === 'carta') return n ? `${nome}: tocca la seconda carta da ripetere${si ? ', o «Ripeti solo questa»' : ''}.` : `${nome}: tocca la carta di cui ripetere un’azione (la prima toccata si gioca per prima).`;
  const testi = {
    attore: `${nome}: chi agisce? Tocca una pedina accesa.`,
    ingresso: 'La pedina entra in gioco: da quale casella? Tocca una di quelle accese.',
    rialza: `${nome}: tocca la pedina da rialzare.`,
    oath: 'Oath of Moment: tocca il nemico da marcare.',
    veleno: 'Poison Recon: tocca il nemico da avvelenare.',
    marca: `Markerlight: tocca il nemico da marcare${si ? ', o «Basta così»' : ''}.`,
    marchio: 'Dark Pact: tocca la tua pedina che riceve il Mark.',
    bevi: 'Fighting Juice: tocca la tua pedina che lo beve.',
    mina: `Mine: tocca la casella verso cui mettere la mina${si ? ', o «Una mina sola»' : ''}.`,
    nascita: `Spawn: tocca la casella dove nasce il segnalino${si ? ', o «Un segnalino solo»' : ''}.`,
    portale: `${nome}: tocca la casella dove aprire il Portal.`,
    sposta: si ? 'Per spostare lì un tuo Portal, toccalo. Per aprirne uno nuovo: «Portal nuovo».' : 'Tocca il tuo Portal da spostare lì.',
    chiudi: 'Portal: tocca il tuo Portal da chiudere.',
    gruppo: `${nome}: tocca la casella verso cui muove la squadra.`,
    bersaglio: k.tipo === 'pezzo' ? `${nome}: tocca il nemico da colpire.` : `${nome}: tocca la casella bersaglio.`,
  };
  return testi[k.chi] ?? `${nome}: tocca la casella di arrivo.`;
}

/** The button that stops before the optional click. */
export const basta = (k) => ({ mina: 'Una mina sola', nascita: 'Un segnalino solo', ripeti: 'Ripeti solo questa', sposta: 'Portal nuovo' }[k?.chi] ?? 'Basta così');

const COL_NUMERO = ['Bolster', 'Support', 'Command', 'Guide', 'Charge', 'Bomb', 'Area Suppress', 'Rebirth', 'Inspire', 'Ready'];
/** The words of a button that picks one among the effects that no click on the board can tell apart. */
export function etichetta(o, tipi, sigla) {
  const costo = o.costo > 0 ? ` · ${o.costo} ${{ ORK: 'Waaagh!', DRU: 'Pain' }[sigla] ?? 'segnalini'}` : '';
  if (o.k2 >= 0) return `${o.nome} con ${tipi[o.k2]} ${o.x2}${costo}`;
  let t = o.nome === '+1' ? '+1 all’attacco' : o.nome === 'Skip' ? 'Salta' : o.nome === 'Move' && o.posto >= 0 ? 'Entra in campo' : o.nome;
  if (o.x > 1 && COL_NUMERO.includes(o.nome)) t += ' ' + o.x;
  else if (o.x === 1 && ['Bolster', 'Support', 'Command'].includes(o.nome)) t += ' 1';
  // the general of a two-deck faction: the second Bolster takes cards for the command deck
  if ((o.nome === 'Bolster' || o.nome === 'Support') && o.sq & 8) t += ' (mazzo Comando)';
  return t + costo;
}

/** Why a printed action cannot be used now (the engine offers no move for it). */
export function perche(nome, azione, { pedina, fuori }) {
  if (pedina?.rotta) return 'La pedina è in rotta: torna solo quando recluti una sua carta.';
  if (pedina?.soppressa) return 'La pedina è soppressa: questa carta può solo rialzarla, o fare Hunker down.';
  const portata = azione && azione.lo !== undefined && (ATTACCO_PEDINA.includes(nome) || ATTACCO_CASELLA.includes(nome)) && azione.hi < 9 ? ` Portata ${azione.lo}–${azione.hi}.` : '';
  if (nome === 'Move' || nome === 'Lead') return 'Nessuna casella raggiungibile: con Move si entra solo in caselle scoperte o controllate, e al massimo 5 pedine per casella.';
  if (nome === 'Scout' || nome === 'Stalk' || nome === 'Guide' || nome === 'Jump') return 'Nessuna casella di arrivo possibile.';
  if (ATTACCO_PEDINA.includes(nome)) return (nome === 'Melee Attack' ? 'Nessun nemico nella stessa casella.' : 'Nessun nemico a tiro: troppo lontano, non in vista, o in rotta.') + portata;
  if (ATTACCO_CASELLA.includes(nome)) return 'Nessuna casella con un nemico da colpire.' + portata;
  if (CARICA.includes(nome) || nome === 'Assault') return 'Nessun nemico raggiungibile con un passo.';
  if (nome === 'Control') return fuori ? 'La pedina non è sul tabellone.' : 'La casella è già tua o non l’hai scoperta, c’è un nemico, oppure quell’obiettivo non si riprende più.';
  if (nome === 'Bolster' || nome === 'Support') return 'Nella riserva non ci sono carte da prendere.';
  if (nome === 'Command') return 'Non ci sono carte da pescare.';
  if (nome === 'Inspire' || nome === 'Force') return 'Non hai ancora giocato in questo turno una carta che si possa ripetere.';
  if (nome === 'Ready') return 'Non ci sono pedine soppresse da rialzare.';
  if (nome === 'Recon') return 'Serve una carta Fog of War in mano.';
  if (nome === 'Conceal') return 'Il nemico non ha più carte Fog of War da prendere.';
  if (nome === 'Oath' || nome === 'Oath of Moment') return 'Nessun nemico da marcare.';
  if (nome === 'Smoke' || nome === 'Overwatch') return 'Ora non si può.';
  if (nome === 'Mine') return 'Non ti restano mine, o non c’è un bordo libero.';
  if (nome === 'Portal') return 'Il Portal si apre solo dove hai una pedina che controlla.';
  if (nome === 'Markerlight') return 'Nessun nemico da marcare in una casella che hai scoperto.';
  if (nome === 'Dark Pact') return 'Il Dark Pact vale una volta a turno.';
  if (nome === 'Fighting Juice') return 'Nessuna tua pedina può berlo.';
  if (nome === 'WAAAGH!' || nome === 'Torment') return 'Non hai abbastanza segnalini.';
  if (nome === 'Trench') return 'Qui non si può scavare una trincea.';
  if (nome === 'Order') return 'Nessuna unità in Vox può agire.';
  if (nome === 'Despoil') return 'C’è ancora un nemico, non c’è un suo segnalino, oppure quell’obiettivo non si riprende più.';
  return 'Ora questa azione non è possibile.';
}

export const ZONA = ['dalla mano', 'dagli scarti', 'dal mazzo'];
export const DADO = ['Wrath', 'Stratagem', 'Warp'];
export const ordinale = (n) => n + 'º';
export const percento = (p) => Math.round(p * 100) + '%';
export const nDadi = (n) => (n === 1 ? 'un dado' : n === 2 ? 'due dadi' : n === 3 ? 'tre dadi' : n + ' dadi');
// a die hits at the needed value or more, and a 10 always hits: above 10 only a 10 will do
export const serve = (t) => (t > 10 ? 'un 10' : t <= 1 ? 'qualsiasi numero' : `${t} o più`);
export const dadoColpisce = (v, t) => v >= t || v === 10;
export const fino = (n) => (n === 1 ? 'una carta' : `fino a ${n} carte`);
// the name printed on the card (the engine's own names also tell the variants apart, which no card does)
export const nomeCarta = (c) => (c.nome === 'FOG' ? 'Fog of War' : c.unita || c.nome.replace(/ \([^)]*\)$/, ''));
