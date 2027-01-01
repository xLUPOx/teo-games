// Faction actions, faction cards (WAAAGH!, Pain, Dark Gods) and where recruits enter (rulebook «Faction actions», «Factions»).
#pragma once
#include "comune.hpp"

/** The tiles where a card can bring in a unit that is off the board. */
static std::set<int> entra(Campo& c, int i, const char* carta_) { return posti(c.opz(i, carta_)); }
/** Every tile is scouted by both sides: moves and entries are limited only by the faction. */
static void esplora_tutto(Campo& c) { for (int i = 0; i < 2; i++) for (int t = 0; t < c.g.N(); t++) c.g.s[i].mk[t] = 1; }

// ---------------------------------------------------------------- Orks
REGOLA(waaagh_guadagno, "Orks", "WAAAGH!: 1 punto per ogni attacco tirato contro una pedina nemica, a segno o no; un Grenade su tre pedine ne dà 3", "") {
  Campo c(2, ORK, SM); c.presidio(); c.metti(0, "Weirdboy", "A1"); c.metti(0, "Shoota Boyz A", "B2"); for (const char* n : {"Tactical Marines", "Scouts A", "Devastators"}) c.metti(1, n, "B2");
  OK(c.g.s[0].res == 1); c.fai(0, cerca(c.opz(0, "Shoota Boyz A (Grenade)"), GRENADE)); OK(c.g.s[0].res == 4);
}
REGOLA(waaagh_limite, "Orks", "Il limite è 8, o 4 senza un Weirdboy sul tavolo", "") {
  for (int w = 0; w < 2; w++) { Campo c(2, ORK, SM); c.presidio(); if (w) c.metti(0, "Weirdboy", "A1"); c.metti(0, "Shoota Boyz A", "B2"); for (const char* n : {"Tactical Marines", "Scouts A", "Devastators"}) c.metti(1, n, "B2"); c.g.s[0].res = w ? 7 : 3;
    c.fai(0, cerca(c.opz(0, "Shoota Boyz A (Grenade)"), GRENADE)); OK(c.g.s[0].res == (w ? 8 : 4)); }
}
REGOLA(waaagh_abilita, "Orks", "WAAAGH! card: si spende solo con un’azione WAAAGH!; Ready 1 (1), +1 o Command 1 (2), Teleport* o Guide 2 (3), due Charge 2 (4), Support 2* (6), Bomb 4* (8); * solo con un Weirdboy sul tavolo", "") {
  for (int w = 0; w < 2; w++) { Campo c(2, ORK, SM); c.presidio(); if (w) c.metti(0, "Weirdboy", "A1"); const int sb = c.metti(0, "Shoota Boyz A", "B2"); c.metti(0, "Shoota Boyz B", "B1"); c.g.s[0].u[c.U(0, "Shoota Boyz B")].sup = 1; c.metti(1, "Tactical Marines", "B2"); c.scoperta(0, "B3"); c.carta(0, "riserva", "Shoota Boyz A", 2);
    for (int r : {1, 2, 3, 4, 6, 8}) { c.g.s[0].res = r; auto v = c.opz(0, "Big Boss"); std::set<int> k; for (auto& o : v) if (o.cost > 0) k.insert(o.k);
        OK(k.count(READY) == (r >= 1)); OK(k.count(PLUS1) == (r >= 2)); OK(k.count(COMMAND) == (r >= 2)); OK(k.count(GUIDE) == (r >= 3)); OK(k.count(TELEPORT) == (r >= 3 && w)); OK(k.count(CHARGE) == (r >= 4)); OK(k.count(SUPPORT) == (r >= 6 && w)); OK(k.count(BOMB) == (r >= 8 && w)); for (auto& o : v) if (o.cost > 0) OK(o.cost <= r); } (void)sb; }
}
REGOLA(waaagh_usi, "Orks", "WAAAGH! X: fino a X abilità, anche la stessa, ognuna pagata", "") {
  Campo c(2, ORK, SM); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.g.s[0].res = 4;
  auto v = c.opz(0, "Big Boss"); const Opt o = cerca(v, PLUS1, [](const Opt& q) { return q.up && q.cost == 2; }); OK(o.rem == 1); c.fai(0, o); OK(c.g.s[0].res == 2); auto w = c.attesa(0); OK(ha(w, PLUS1) && ha(w, SKIP)); c.fai(0, cerca(w, PLUS1)); OK(c.g.s[0].res == 0); OK(c.attesa(0).empty()); OK(c.g.s[0].plus1 == 2);
}
REGOLA(waaagh_piu_uno, "Orks", "+1 (WAAAGH!): vale per un Attack o Melee Attack successivo nel turno, uno solo per attacco", "") {
  Campo c(2, ORK, SM); c.presidio(); c.metti(0, "Shoota Boyz A", "B2"); const int tm = c.metti(1, "Tactical Marines", "B3"); auto tn = [&]() { return c.colpo(0, cerca(c.opz(0, "Shoota Boyz A"), ATTACK, [&](const Opt& o) { return o.tu == tm; }), tm).tn; };
  const int senza = tn(); c.g.s[0].plus1 = 2; OK(tn() == senza - 1); c.fai(0, cerca(c.opz(0, "Shoota Boyz A"), ATTACK, [&](const Opt& o) { return o.tu == tm; })); OK(c.g.s[0].plus1 == 1);
}
REGOLA(waaagh_senza_punti, "Orks", "Gli attacchi fatti con la carta WAAAGH! non danno punti", "") {
  Campo c(2, ORK, SM); c.presidio(); c.metti(0, "Weirdboy", "A1"); c.metti(1, "Tactical Marines", "B2"); c.g.s[0].res = 8; const Opt o = cerca(c.opz(0, "Big Boss"), BOMB, [](const Opt& q) { return q.cost == 8; }); c.fai(0, o); OK(c.g.s[0].res == 0);
}
REGOLA(waaagh_overload, "Orks", "Overload: a fine turno con 6 o 7 punti il Weirdboy perde 1 carta, con 8 ne perde 2; poi si perde 1 punto, restandone almeno 1", "") {
  for (int r : {1, 3, 6, 8}) { Campo c(2, ORK, SM); c.presidio(); c.metti(0, "Weirdboy", "B2"); c.carta(0, "scarti", "Weirdboy", 4); c.g.s[0].res = r; c.g.endTurn(0); OK(c.quante(0, "rimosse", "Weirdboy") == (r >= 8 ? 2 : r >= 6 ? 1 : 0)); OK(c.g.s[0].res == std::max(1, r - 1)); }
}
REGOLA(waaagh_weirdboy_esce, "Orks", "Quando il Weirdboy lascia il tavolo, il WAAAGH! torna a 1", "") {
  Campo c(2, ORK, SM); c.presidio(); const int wb = c.metti(0, "Weirdboy", "B2"); c.g.s[0].res = 7; c.g.casualty(0, wb); OK(!c.g.on(0, wb)); OK(c.g.s[0].res == 1);
}
REGOLA(fighting_juice, "Orks", "Fighting Juice X: fino a X unità Ork, senza averne le carte, non perdono carte fino al tuo prossimo turno; poi ognuna ne perde 1, anche se non colpita", "") {
  Campo c(2, ORK, SM); c.presidio(); const int sb = c.metti(0, "Shoota Boyz A", "B2"); c.carta(0, "scarti", "Shoota Boyz A", 2);
  c.fai(0, cerca(c.opz(0, "Painboy"), JUICE, [&](const Opt& o) { return o.tu == sb; })); c.g.casualty(0, sb); c.g.casualty(0, sb); OK(c.quante(0, "rimosse", "Shoota Boyz A") == 0); c.g.startTurn(0); OK(c.quante(0, "rimosse", "Shoota Boyz A") == 1);
}

// ---------------------------------------------------------------- Drukhari
REGOLA(pain_guadagno, "Drukhari", "Pain: 1 punto per ogni azione di attacco che colpisce, qualunque il numero di unità colpite; le Suppress non contano; il limite è 6", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Wyches", "B2"); const int tm = c.metti(1, "Tactical Marines", "B2"), sc = c.metti(1, "Scouts A", "B2"); c.carta(1, "scarti", "Tactical (Assault)", 2); c.carta(1, "scarti", "Scouts A", 2);
  c.fai(0, cerca(c.opz(0, "Wyches (Grenade)"), GRENADE), bit(1, tm) | bit(1, sc)); OK(c.g.s[0].res == 1); c.fai(0, cerca(c.opz(0, "Wyches (Grenade)"), GRENADE)); OK(c.g.s[0].res == 1);      // a miss gives nothing
  c.g.s[0].res = 6; c.carta(1, "scarti", "Tactical (Assault)"); c.fai(0, cerca(c.opz(0, "Wyches (Pull)"), MELEE, [&](const Opt& o) { return o.tu == tm; }), bit(1, tm)); OK(c.g.s[0].res == 6);
  Campo d(2, DRU, SM); d.presidio(); d.metti(0, "Scourges", "B2"); const int t2 = d.metti(1, "Tactical Marines", "B3"); d.fai(0, cerca(d.opz(0, "Scourges"), SUPPRESS, [&](const Opt& o) { return o.tu == t2; }), bit(1, t2)); OK(d.g.s[1].u[t2].sup); OK(d.g.s[0].res == 0);
}
REGOLA(pain_resta, "Drukhari", "I punti Pain restano da un round all’altro", "") {
  Campo c(2, DRU, SM); c.presidio(); c.g.s[0].res = 4; c.g.endTurn(0); c.g.roundEnd(); c.g.startTurn(0); OK(c.g.s[0].res == 4);
}
REGOLA(torment, "Drukhari", "Torment: un’abilità della carta Pain di livello pari o inferiore, poi si torna a 0: 1 (+1 o Command 1), 2 Area Suppress 3, 3 Inspire 2, 4 Support 1, 5 Blast 4, 6 Rebirth 2", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Kabalites", "B1"); c.metti(1, "Tactical Marines", "B2"); c.carta(0, "gioco", "Kabalites (Assault)"); c.carta(0, "gioco", "Kabalites (Poison)"); c.carta(0, "riserva", "Wyches (Pull)"); c.carta(0, "rimosse", "Kabalites (Inspire)");
  for (int r = 1; r <= 6; r++) { c.g.s[0].res = r; std::set<int> k; for (auto& o : c.opz(0, "Dracon")) if (o.tor) k.insert(o.k);
      OK(k.count(PLUS1) && k.count(COMMAND)); OK(k.count(AREAS) == (r >= 2)); OK(k.count(INSPIRE) == (r >= 3)); OK(k.count(SUPPORT) == (r >= 4)); OK(k.count(BOMB) == (r >= 5)); OK(k.count(REBIRTH) == (r >= 6)); }
  c.g.s[0].res = 5; c.fai(0, cerca(c.opz(0, "Dracon"), AREAS, [](const Opt& o) { return o.tor; })); OK(c.g.s[0].res == 0);
}
REGOLA(rebirth, "Drukhari", "Rebirth X: fino a X carte unità uscite dal gioco tornano in mano (non quelle dell’Archon), giocabili subito", "") {
  Campo c(2, DRU, SM); c.presidio(); c.carta(0, "rimosse", "Kabalites (Assault)"); c.carta(0, "rimosse", "Wyches (Pull)"); c.carta(0, "rimosse", "Archon"); c.g.s[0].res = 6;
  const Opt o = cerca(c.opz(0, "Dracon"), REBIRTH); OK(o.x == 2); OK(!c.g.recruitable(0, c.K_(0, "Archon"), REBIRTH, 0)); int8_t pk[2] = {(int8_t)c.K_(0, "Kabalites (Assault)"), (int8_t)c.K_(0, "Wyches (Pull)")}; Mask m = 0; c.g.apply(0, o, &m, pk, 2); c.g.force = nullptr;
  OK(c.quante(0, "mano", "Kabalites (Assault)") == 1 && c.quante(0, "mano", "Wyches (Pull)") == 1); OK(c.quante(0, "rimosse", "Archon") == 1); OK(c.g.s[0].res == 0);
}
REGOLA(despoil, "Drukhari", "Despoil: se l’obiettivo è del nemico, il suo segnalino va sul lato esplorato e un secondo Despoil lo toglie; altrove si toglie subito; non prendi il controllo; un’unità nemica lì ti ferma (salvo rotta); togliendo il segnalino il nemico rimette 1 Fog dal mazzo in riserva", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Reavers", "C3"); c.scoperta(1, "C3", 2); c.fog(1, "mazzo", 3);
  c.fai(0, cerca(c.opz(0, "Reavers"), DESPOIL)); OK(c.segno(1, "C3") == 1); OK(c.segno(0, "C3") == 0); OK(c.quanteFog(1, "mazzo") == 3);
  c.fai(0, cerca(c.opz(0, "Reavers"), DESPOIL)); OK(c.segno(1, "C3") == 0); OK(c.quanteFog(1, "mazzo") == 2 && c.quanteFog(1, "riserva") == 1);
  c.scoperta(1, "C3", 2); const int tm = c.metti(1, "Tactical Marines", "C3"); OK(!ha(c.opz(0, "Reavers"), DESPOIL)); c.g.s[1].u[tm].rout = 1; OK(ha(c.opz(0, "Reavers"), DESPOIL));
}
REGOLA(poison, "Drukhari", "Poison Recon: un Recon; se lo fai, un’unità nemica ha 1 Defense in meno per il turno", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Kabalites", "B1"); const int tm = c.metti(1, "Tactical Marines", "B2"); c.carta(0, "mazzo", "Wyches (Pull)"); auto tn = [&]() { return c.colpo(0, cerca(c.opz(0, "Kabalites (Poison)"), ATTACK, [&](const Opt& o) { return o.tu == tm; }), tm).tn; };
  OK(!ha(c.opz(0, "Kabalites (Poison)"), PRECON)); c.fog(0, "mano"); const int prima = tn(); c.tira(0, cerca(c.opz(0, "Kabalites (Poison)"), PRECON, [&](const Opt& o) { return o.tu == tm; })); OK(c.quanteFog(0, "rimosse") == 1); OK(tn() == prima - 1); c.g.endTurn(0); OK(c.g.s[1].u[tm].poison == 0);
}
REGOLA(portale_drukhari, "Drukhari", "Portal (Mandrakes, Haemonculus): apre un Portal nella tessera dell’unità, o chiude quello; al massimo 3, altrimenti se ne sposta uno; l’Haemonculus usa una tessera con una tua unità Control", "") {
  Campo c(2, DRU, SM); c.presidio(); c.g.s[0].die = WARP; c.g.s[0].upused = 0; c.metti(0, "Mandrakes A", "B2"); Persona p(1);
  c.fai(0, cerca(c.opz(0, "Mandrakes A (Portal)"), PORTAL, [&](const Opt& o) { return o.tt == c.T("B2"); })); OK(c.g.gateAt(0, c.T("B2")));
  c.g.s[0].upused = 0; c.fai(0, cerca(c.opz(0, "Mandrakes A (Portal)"), PORTAL, [&](const Opt& o) { return o.tt < 0 && o.ct == c.T("B2"); })); OK(!c.g.gateAt(0, c.T("B2")));      // or close it
  for (const char* t : {"A1", "C1", "D1"}) c.g.s[0].portals |= 1u << c.T(t); c.g.s[0].upused = 0;
  const Opt o = cerca(c.opz(0, "Mandrakes A (Portal)"), PORTAL, [&](const Opt& q) { return q.tt == c.T("B2") && q.ct == c.T("C1"); }); c.fai(0, o); OK(__builtin_popcount(c.g.s[0].portals) == 3); OK(c.g.gateAt(0, c.T("B2")) && !c.g.gateAt(0, c.T("C1")));
  Campo d(2, DRU, SM); d.presidio(); d.g.s[0].die = WARP; d.g.s[0].upused = 0; d.metti(0, "Kabalites", "C2"); Persona q(1); std::set<int> dove; for (auto& x : d.opz(0, "Haemonculus")) if (x.k == PORTAL && x.tt >= 0) dove.insert(x.tt); OK(dove == std::set<int>{d.T("C2")});      // only the tiles with a Control unit, not the deployment tile as such
}
REGOLA(portale_drukhari_bonus, "Drukhari", "Un’unità che entra in campo da un Portal ha +1 ai dadi di Attack e Melee Attack per il turno", "") {
  Campo c(2, DRU, SM); c.presidio(); c.g.s[0].portals |= 1u << c.T("B2"); const int tm = c.metti(1, "Tactical Marines", "B3"); c.carta(0, "mano", "Wyches (Pull)"); c.scoperta(0, "B3");
  auto v = c.opz(0, "Wyches (Pull)"); OK(esiste(v, MOVE, [&](const Opt& o) { return o.place == c.T("B2"); })); const Opt a = cerca(v, PULLA, [&](const Opt& o) { return o.tu == tm && o.place == c.T("B2"); }); (void)a;
  c.fai(0, cerca(v, MOVE, [&](const Opt& o) { return o.place == c.T("B2") && arrivo(o) == c.T("B3"); })); OK(c.g.s[0].u[c.U(0, "Wyches")].pb == 1);
  Campo d(2, DRU, SM); d.presidio(); d.metti(0, "Wyches", "B3"); d.metti(1, "Tactical Marines", "B3"); const int w = d.U(0, "Wyches"), t = d.U(1, "Tactical Marines"); auto tn = [&]() { return d.colpo(0, cerca(d.opz(0, "Wyches (Pull)"), MELEE, [&](const Opt& o) { return o.tu == t; }), t).tn; }; const int senza = tn(); d.g.s[0].u[w].pb = 1; OK(tn() == senza - 1); d.g.endTurn(0); OK(d.g.s[0].u[w].pb == 0);
}

// ---------------------------------------------------------------- Chaos
REGOLA(favor_guadagno, "Chaos", "Favor: 1 per ogni azione (anche Dark Pact e quelle di Inspire; Assault vale una); rialzarsi e Hunker Down no; alcune carte danno 2 con Wrath; oltre 5 resta 5", "") {
  Campo c(2, CHA, SM); c.presidio(); const int lg = c.metti(0, "Legionaries", "B2"); c.scoperta(0, "B3"); c.scoperta(0, "B2"); c.metti(1, "Tactical Marines", "B3");
  c.fai(0, cerca(c.opz(0, "Legionaries (Assault)"), MOVE)); OK(c.g.s[0].res == 1); c.fai(0, cerca(c.opz(0, "Legionaries (Assault)"), ASSAULT)); OK(c.g.s[0].res == 2);
  c.fai(0, cerca(c.opz(0, "Dark Apostle"), INSPIRE)); c.fai(0, cerca(c.attesa(0), ATTACK)); OK(c.g.s[0].res == 4);
  c.g.s[0].u[lg].sup = 1; c.fai(0, cerca(c.opz(0, "Legionaries (Pierce)"), READYSELF)); OK(c.g.s[0].res == 4); c.fai(0, cerca(c.opz(0, "Legionaries (Pierce)"), HUNKER)); OK(c.g.s[0].res == 4);
  c.g.s[0].res = 4; c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.carta(0, "mano", "Chaos Lord"); auto v = c.opz(0, "Chaos Lord"); c.fai(0, cerca(v, BOLSTER)); OK(c.g.s[0].res == 5);
}
REGOLA(favor_fine_turno, "Chaos", "Il Favor torna a 0 alla fine del turno", "") { Campo c(2, CHA, SM); c.presidio(); c.g.s[0].res = 4; c.g.s[0].pact = 1; c.g.endTurn(0); OK(c.g.s[0].res == 0 && !c.g.s[0].pact); }
REGOLA(dark_pact, "Chaos", "Dark Pact, una volta per turno: prima il suo Favor, poi i Mark su una tua unità: 1 con 3 o 4, 2 con 5 o più; mai divisi", "") {
  for (int r : {1, 2, 3, 4}) { Campo c(2, CHA, SM); c.presidio(); const int cu = c.metti(0, "Cultists A", "B2"); c.g.s[0].res = r; auto v = c.opz(0, "Cultists A (Dark Pact)"); const int attesi = r + 1 >= 5 ? 2 : r + 1 >= 3 ? 1 : 0; OK(ha(v, PACT) == (attesi > 0));
    if (attesi) { const Opt o = cerca(v, PACT, [&](const Opt& q) { return q.tu == cu; }); OK(o.x == attesi); c.fai(0, o); OK(c.g.s[0].u[cu].marks == attesi); OK(c.g.s[0].res == std::min(5, r + 1)); OK(!ha(c.opz(0, "Cultists A (Dark Pact)"), PACT)); } }
}
REGOLA(marks_bersagli, "Chaos", "I Mark vanno solo su un’unità che può salire al passo successivo e non è in rotta; ne può avere più del necessario", "") {
  Campo c(2, CHA, SM); c.presidio(); const int cu = c.metti(0, "Cultists A", "B2"), lg = c.metti(0, "Legionaries", "B2"), bz = c.metti(0, "Berzerkers", "B2"); (void)lg; (void)bz; c.g.s[0].res = 4; Persona p(1);
  std::set<int> s; for (auto& o : c.opz(0, "Chaos Lord")) if (o.k == PACT) s.insert(o.tu); OK(s == std::set<int>{cu});      // at the first step only the Cultists
  c.g.s[0].u[cu].marks = 2; OK(ha(c.opz(0, "Chaos Lord"), PACT)); c.g.s[0].u[cu].rout = 1; OK(!ha(c.opz(0, "Chaos Lord"), PACT));
}
REGOLA(marks_persi, "Chaos", "Ogni colpo che costa una carta toglie anche 1 Mark; in rotta o fuori dal tavolo li perde tutti", "") {
  Campo c(2, CHA, SM); c.presidio(); const int cu = c.metti(0, "Cultists A", "B2"); c.carta(0, "scarti", "Cultists A (Conceal)", 1); c.carta(0, "riserva", "Cultists A (Conceal)", 1); c.g.s[0].u[cu].marks = 2; c.g.casualty(0, cu); OK(c.g.s[0].u[cu].marks == 1); c.g.s[0].u[cu].hit = 0; c.g.casualty(0, cu); OK(c.g.s[0].u[cu].rout); OK(c.g.s[0].u[cu].marks == 0);
}
REGOLA(ascensione, "Chaos", "Ascensione a fine round: un’unità con tutti i Mark richiesti toglie ogni Mark, le sue carte diventano quelle nere, ovunque siano, e se è soppressa si rialza; i Cultists salgono con tutte e due le squadre", "") {
  Campo c(2, CHA, SM); c.presidio(); const int a = c.metti(0, "Cultists A", "B2"), b = c.metti(0, "Cultists B", "B3"), lg = c.metti(0, "Legionaries", "B2"); c.carta(0, "mazzo", "Cultists A (Conceal)"); c.g.s[0].u[a].marks = 2; c.g.s[0].u[a].sup = 1; c.g.s[0].u[lg].marks = 1;
  c.g.ascend(0); OK(c.g.s[0].stage == 1); OK(c.g.s[0].u[a].marks == 0 && c.g.s[0].u[lg].marks == 0); OK(!c.g.s[0].u[a].sup); OK(((c.g.s[0].asc >> a) & 1) && ((c.g.s[0].asc >> b) & 1)); OK(c.g.cd(0, c.K_(0, "Cultists A (Conceal)")).name == "Accursed Cultists A (Conceal)");
}
REGOLA(ascensione_tre, "Chaos", "Al massimo 3 Ascensioni a partita, nell’ordine della carta; alla seconda e alla terza si sceglie una sola unità", "") {
  Campo c(2, CHA, SM); c.presidio(); const int bz = c.metti(0, "Berzerkers", "B2"), lg = c.metti(0, "Legionaries", "B2"); c.g.s[0].stage = 1; c.g.s[0].u[bz].marks = 2; c.g.s[0].u[lg].marks = 3; Persona p(1); p.r.risposta = lg;
  c.g.ascend(0); OK(p.r.ha(CH_ASCEND)); OK(c.g.s[0].stage == 2); OK((c.g.s[0].asc >> lg) & 1); OK(!((c.g.s[0].asc >> bz) & 1)); OK(!c.g.ascends(0, bz));      // the other can no longer ascend
  c.g.s[0].stage = 3; const int hv = c.metti(0, "Havocs", "B2"); c.g.s[0].u[hv].marks = 4; c.g.ascend(0); OK(c.g.s[0].stage == 3);
}

// ---------------------------------------------------------------- Aeldari
REGOLA(portale_aeldari, "Aeldari", "Portal (Rangers, Wayseer, Farseer): apre un Portal nella tessera dell’unità (il Wayseer in una con una tua unità Control) o ce ne sposta uno; mai su un obiettivo, uno per tessera, al massimo 5", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Guardians A", "C3"); c.metti(0, "Guardians B", "B2"); Persona p(1); std::set<int> dove; for (auto& o : c.opz(0, "Wayseer")) if (o.k == PORTAL) dove.insert(o.tt); OK(dove.count(c.T("B2"))); OK(!dove.count(c.T("C3")));      // C3 is an objective
  for (const char* t : {"A1", "A3", "B1", "B4", "E2"}) c.g.s[0].portals |= 1u << c.T(t); for (auto& o : c.opz(0, "Wayseer")) if (o.k == PORTAL) OK(o.ct >= 0);      // five open: only move one
  c.fai(0, cerca(c.opz(0, "Wayseer"), PORTAL, [&](const Opt& o) { return o.tt == c.T("B2") && o.ct == c.T("A1"); })); OK(__builtin_popcount(c.g.s[0].portals) == 5); OK(c.g.gateAt(0, c.T("B2")) && !c.g.gateAt(0, c.T("A1")));
}
REGOLA(portale_passare, "Aeldari", "Le tessere con un Portal sono adiacenti per Move, Stalk e Lead: attraversare costa 1, poi si può continuare; il nemico non può usarli", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Guardians A", "A2"); c.g.s[0].portals |= (1u << c.T("A2")) | (1u << c.T("E3")); for (const char* t : {"E3", "E4"}) c.scoperta(0, t);
  auto v = c.opz(0, "Guardians A (Assault)"); OK(arrivi(v, MOVE).count(c.T("E3"))); OK(arrivi(v, MOVE).count(c.T("E4")));      // through, then on
  Campo d(2, AEL, SM); d.presidio(); d.metti(1, "Tactical Marines", "A2"); d.g.s[0].portals |= (1u << d.T("A2")) | (1u << d.T("E3")); d.scoperta(1, "E3"); OK(!arrivi(d.opz(1, "Tactical (Assault)"), MOVE).count(d.T("E3")));
}
REGOLA(portale_una_al_turno, "Aeldari", "Solo un’unità può passare da un Portal ogni turno, e una sola volta", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Guardians A", "A2"); c.metti(0, "Guardians B", "A2"); c.g.s[0].portals |= (1u << c.T("A2")) | (1u << c.T("E3")); c.scoperta(0, "E3"); c.scoperta(0, "A3");
  c.fai(0, cerca(c.opz(0, "Guardians A (Assault)"), MOVE, [&](const Opt& o) { return arrivo(o) == c.T("E3"); })); OK(c.g.s[0].gate == 1); OK(!arrivi(c.opz(0, "Guardians B (Assault)"), MOVE).count(c.T("E3"))); c.g.startTurn(0); OK(c.g.s[0].gate == 0);
}
REGOLA(foresight, "Aeldari", "Foresight (Farseer, con Stratagem): pesca 2 carte, poi rimettine 1 dalla mano in cima al mazzo", "") {
  Campo c(2, AEL, SM); c.presidio(); c.g.s[0].die = STRAT; c.g.s[0].upused = 0; c.g.s[0].deck[c.K_(0, "Guardians A (Assault)")] = 0; for (int k = 0; k < c.g.nk(0); k++) c.g.s[0].deck[k] = 0; c.carta(0, "mazzo", "Guardians A (Grenade)"); c.carta(0, "mazzo", "Guardians B (Pierce)");
  c.tira(0, cerca(c.opz(0, "Farseer"), FORESEE)); OK(c.totale(0, "mano") == 2); auto w = c.attesa(0); OK(!w.empty() && !ha(w, SKIP)); c.tira(0, cerca(w, PUTBACK)); OK(c.totale(0, "mano") == 1); OK(c.totale(0, "mazzo") == 1); OK(c.g.s[0].top >= 0);
}

// ---------------------------------------------------------------- T'au, Space Marines, Astra Militarum
REGOLA(markerlight, "T'au", "Markerlight X: segna fino a X unità nemiche in tessere esplorate, al massimo un segnalino ciascuna", "") {
  Campo c(2, TAU, SM); c.presidio(); c.metti(0, "Pathfinders A", "B2"); const int tm = c.metti(1, "Tactical Marines", "B3"), sc = c.metti(1, "Scouts A", "C3"), dv = c.metti(1, "Devastators", "E2"); c.scoperta(0, "B3"); c.scoperta(0, "C3"); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.metti(0, "Commander", "B2");
  auto v = c.opz(0, "Commander"); std::set<int> s; for (auto& o : v) if (o.k == MARKL) { s.insert(o.tu); if (o.tt >= 0) s.insert(o.tt); } OK(s == std::set<int>{tm, sc}); OK(!s.count(dv));
  c.fai(0, cerca(v, MARKL, [&](const Opt& o) { return (o.tu == tm && o.tt == sc) || (o.tu == sc && o.tt == tm); })); OK(c.g.s[1].u[tm].ml && c.g.s[1].u[sc].ml); c.g.s[0].upused = 0; OK(!ha(c.opz(0, "Commander"), MARKL));
}
REGOLA(markerlight_distanza, "T'au", "Il prossimo Attack, Push Attack o Suppress T’au contro l’unità segnata ignora la Distance (la gittata resta), poi il segnalino si toglie, a segno o no", "") {
  Campo c(2, TAU, SM); c.presidio(); c.metti(0, "Fire Warriors A", "A2"); const int tm = c.metti(1, "Tactical Marines", "C3"); auto v = c.opz(0, "Fire Warriors A (Assault)"); const Opt a = cerca(v, ATTACK, [&](const Opt& o) { return o.tu == tm; }); const int lontano = c.colpo(0, a, tm).tn; c.g.s[1].u[tm].ml = 1; OK(c.colpo(0, a, tm).tn == lontano - 2); c.fai(0, a); OK(!c.g.s[1].u[tm].ml);
}
REGOLA(markerlight_si_toglie, "T'au", "Il segnalino si toglie anche quando l’unità segnata si sposta con una sua azione", "") {
  Campo c(2, TAU, SM); c.presidio(); const int tm = c.metti(1, "Tactical Marines", "C3"); c.g.s[1].u[tm].ml = 1; c.scoperta(1, "C2"); c.fai(1, cerca(c.opz(1, "Tactical (Assault)"), MOVE)); OK(!c.g.s[1].u[tm].ml);
}
REGOLA(drop_pod, "Space Marines", "Drop Pod (Captain, con Stratagem): un Support 2; le pedine nuove possono entrare in qualunque tessera esplorata che non sia un obiettivo", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].die = STRAT; c.g.s[0].upused = 0; c.metti(0, "Captain", "A2"); c.carta(0, "riserva", "Devastators", 2); c.scoperta(0, "C2"); c.scoperta(0, "C3"); c.scoperta(0, "E2");
  const Opt o = cerca(c.opz(0, "Captain"), SUPPORT, [](const Opt& q) { return q.up; }); OK(o.x == 2); int8_t pk[1] = {(int8_t)c.K_(0, "Devastators")}; Mask m = 0; c.g.apply(0, o, &m, pk, 1); c.g.force = nullptr;
  const std::set<int> s = entra(c, 0, "Devastators"); OK(s.count(c.T("C2")) && s.count(c.T("E2"))); OK(!s.count(c.T("C3")));      // C3 is an objective
  Campo d(2, SM, NEC); d.presidio(); d.g.s[0].die = STRAT; d.g.s[0].upused = 0; d.scoperta(0, "C3"); d.metti(0, "Captain", "C3"); d.carta(0, "riserva", "Devastators", 2); d.scoperta(0, "C2");
  const Opt p = cerca(d.opz(0, "Captain"), SUPPORT, [](const Opt& q) { return q.up; }); Mask n = 0; d.g.apply(0, p, &n, pk, 1); d.g.force = nullptr;
  const std::set<int> s2 = entra(d, 0, "Devastators"); OK(s2.count(d.T("C2")) && !s2.count(d.T("C3")));      // an objective, even with his Captain on it
}
REGOLA(trench, "Astra Militarum", "Trench: un segnalino sulla pedina che agisce e, se è lì, sull’altra della sua unità: +1 Defense, non si sommano; lo perde chi si muove o è mosso", "") {
  Campo c(2, AM, SM); c.presidio(); const int g0 = c.metti(0, "Guardsmen A", "B2"), g1 = c.metti(0, "Guardsmen A", "B2", 1); c.metti(0, "Commissar A", "A1"); const int tm = c.metti(1, "Tactical Marines", "B3");
  auto tn = [&](int u) { return c.colpo(1, cerca(c.opz(1, "Tactical (Assault)"), ATTACK, [&](const Opt& o) { return o.tu == u; }), u, 0).tn; }; const int senza = tn(g0);
  c.fai(0, cerca(c.opz(0, "Guardsmen A (Trench)"), TRENCH, [&](const Opt& o) { return o.u == g0; })); OK(c.g.s[0].u[g0].trench && c.g.s[0].u[g1].trench); OK(tn(g0) == senza + 1); OK(!ha(c.opz(0, "Guardsmen A (Trench)"), TRENCH));
  c.scoperta(0, "C3"); c.g.s[0].u[g0].t = c.T("B2"); c.fai(0, cerca(c.opz(0, "Guardsmen A (Trench)"), MOVE, [&](const Opt& o) { return o.u == g0 && arrivo(o) == c.T("C3"); })); OK(!c.g.s[0].u[g0].trench && c.g.s[0].u[g1].trench);
}

// ---------------------------------------------------------------- where recruits enter
REGOLA(entrano_space_marines, "Dove entrano", "Space Marines: squadra A dove c’è una tua unità Control della squadra A, B con la B, senza squadra con una delle due; sempre anche lo schieramento", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].u[c.U(0, "Tactical Marines")] = Unit(); c.metti(0, "Tactical Marines", "C2"); c.metti(0, "Assault Marines", "C4"); esplora_tutto(c);
  c.carta(0, "mano", "Devastators"); c.carta(0, "mano", "Terminators (Demo)"); OK(entra(c, 0, "Devastators") == std::set<int>{c.g.dep(0, 0), c.T("C2")}); OK(entra(c, 0, "Terminators (Demo)") == std::set<int>{c.g.dep(0, 0), c.T("C2"), c.T("C4")});
}
REGOLA(entrano_necron, "Dove entrano", "Necrons: dove c’è una tua unità Control, o allo schieramento; i Flayed Ones su qualsiasi tessera, obiettivi compresi, finché il Ruler è in gioco", "") {
  Campo c(2, NEC, SM); c.presidio(); c.metti(0, "Lychguard", "C2"); esplora_tutto(c); OK(entra(c, 0, "Immortals") == std::set<int>{c.g.dep(0, 0), c.T("C2")});
  c.metti(0, "Ruler", "D4"); const std::set<int> s = entra(c, 0, "Flayed Ones"); OK(s.count(c.T("B1")) && s.count(c.T("F2"))); OK(s.count(c.T("C3")));      // «any tile»: the rule of the unit comes before the general one
}
REGOLA(entrano_orks, "Dove entrano", "Orks: allo schieramento; con Command 1 del WAAAGH! card si può scegliere una tessera con una tua unità Control", "") {
  Campo c(2, ORK, SM); c.presidio(); c.metti(0, "Stormboyz A", "C2"); esplora_tutto(c); OK(entra(c, 0, "Lootas A") == std::set<int>{c.g.dep(0, 0)});
  c.carta(0, "mazzo", "Lootas A"); c.g.s[0].res = 2; c.tira(0, cerca(c.opz(0, "Big Boss"), COMMAND, [](const Opt& o) { return o.cost == 2; })); OK(entra(c, 0, "Lootas A") == std::set<int>{c.g.dep(0, 0), c.T("C2")});
}
REGOLA(entrano_drukhari, "Dove entrano", "Drukhari: da un Assault Portal o allo schieramento", "") {
  Campo c(2, DRU, SM); c.presidio(); esplora_tutto(c); c.g.s[0].portals |= 1u << c.T("C2"); OK(entra(c, 0, "Scourges") == std::set<int>{c.g.dep(0, 0), c.T("C2")});
}
REGOLA(entrano_tau, "Dove entrano", "T’au: squadra A dove c’è una tua unità A, B con la B; Kroot e Commander dove c’è una tua unità Control; solo i Kroot entrano dove c’è un nemico; sempre anche lo schieramento", "") {
  Campo c(2, TAU, SM); c.presidio(); c.g.s[0].u[c.U(0, "Kroot")] = Unit(); c.metti(0, "Fire Warriors A", "C2"); c.metti(0, "Stealth Team", "C4"); esplora_tutto(c); c.metti(1, "Scouts A", "C4");
  OK(entra(c, 0, "Pathfinders A") == std::set<int>{c.g.dep(0, 0), c.T("C2")}); OK(entra(c, 0, "Kroot (Charge)") == std::set<int>{c.g.dep(0, 0), c.T("C2"), c.T("C4")});      // any Control unit of yours, and only the Kroot where the enemy is
}
REGOLA(entrano_chaos, "Dove entrano", "Chaos: squadra A dove c’è la tua unità Control della squadra A, B con la B, senza squadra con una delle due; sempre anche lo schieramento", "") {
  Campo c(2, CHA, SM); c.presidio(); c.g.s[0].u[c.U(0, "Legionaries")] = Unit(); c.metti(0, "Legionaries", "C2"); c.metti(0, "Berzerkers", "C4"); esplora_tutto(c);
  OK(entra(c, 0, "Cultists A (Conceal)") == std::set<int>{c.g.dep(0, 0), c.T("C2")}); OK(entra(c, 0, "Cultists B (Conceal)") == std::set<int>{c.g.dep(0, 0), c.T("C4")}); OK(entra(c, 0, "Helbrute") == std::set<int>{c.g.dep(0, 0), c.T("C2"), c.T("C4")});
}
REGOLA(entrano_aeldari, "Dove entrano", "Aeldari: dove c’è un tuo Portal o allo schieramento; chi entra da un Portal è l’unità che passa in quel turno", "") {
  Campo c(2, AEL, SM); c.presidio(); esplora_tutto(c); c.g.s[0].portals |= 1u << c.T("C2"); OK(entra(c, 0, "Warp Spiders (Suppress)") == std::set<int>{c.g.dep(0, 0), c.T("C2")}); c.g.s[0].gate = 1; OK(entra(c, 0, "Warp Spiders (Suppress)") == std::set<int>{c.g.dep(0, 0)});
}
REGOLA(entrano_obiettivo, "Dove entrano", "Fuori dallo schieramento non si entra su un obiettivo, salvo dove c’è già una tua pedina", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "C3"); c.metti(0, "Assault Marines", "D4"); esplora_tutto(c); OK(entra(c, 0, "Devastators") == std::set<int>{c.g.dep(0, 0), c.T("C3")});
}
REGOLA(entrano_rotta, "Dove entrano", "Un’unità in rotta o Fallen non fa entrare reclute nella sua tessera", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.U(0, "Tactical Marines"); c.g.s[0].u[tm] = Unit(); c.metti(0, "Tactical Marines", "C2"); esplora_tutto(c); OK(entra(c, 0, "Devastators") == std::set<int>{c.g.dep(0, 0), c.T("C2")}); c.g.s[0].u[tm].rout = 1; OK(entra(c, 0, "Devastators") == std::set<int>{c.g.dep(0, 0)});
}
REGOLA(mina_difesa_warp, "Azioni con segnalini", "La mina tira contro la Defense che l’unità ha in quel momento: i Wraiths con la Difesa di Warp (6 invece di 5) la schivano meglio", "") {
  for (int warp = 0; warp < 2; warp++) { Campo c(2, NEC, ORK); c.presidio(); const int w = c.metti(0, "Wraiths", "B2"); c.carta(0, "scarti", "Wraiths", 2); c.scoperta(0, "B3"); c.mina(1, "B2", "B3"); c.g.s[0].u[w].armor = warp ? 2 : 0; Mask m = 0; c.g.force = &m; const bool passa = c.g.step(0, w, c.T("B3")); c.g.force = nullptr; OK(passa == (warp == 1)); OK(c.minata(1, "B2", "B3") == (warp == 1)); OK(c.quante(0, "rimosse", "Wraiths") + c.quante(0, "riserva", "Wraiths") == (warp ? 0 : 1)); }      // forced dice take the likelier result: 60% hits, 50% does not
}
REGOLA(markerlight_group_move, "T'au", "Il segnalino si toglie a ogni pedina che si sposta con una Group Move: è un’azione dell’unità", "") {
  Campo c(2, TYR, TAU); c.presidio(); const int a = c.metti(0, "Termagants", "B2"), b = c.metti(0, "Termagants", "B2", 1); c.g.s[0].u[a].ml = 1; c.g.s[0].u[b].ml = 1; c.scoperta(0, "B3"); c.scoperta(0, "B1"); c.metti(0, "Warriors", "B2"); auto v = c.opz(0, "Termagants (Group Move)"); const Opt o = cerca(v, GMOVE); c.fai(0, o); int mosse = 0; for (int u : {a, b}) if (c.g.s[0].u[u].t != c.T("B2")) { mosse++; OK(!c.g.s[0].u[u].ml); } OK(mosse == 2);
}

REGOLA(portale_x, "Aeldari", "Portal X (Wayseer, con Warp): l’azione Portal fino a X volte di fila, ogni volta in una tessera diversa con una tua unità Control", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Guardians A", "B2"); c.metti(0, "Guardians B", "B4"); c.g.s[0].upused = 0; Persona p(1);
  c.fai(0, cerca(c.opz(0, "Wayseer"), PORTAL, [&](const Opt& q) { return q.x == 2 && q.tt == c.T("B2") && q.ct < 0; })); OK(c.g.gateAt(0, c.T("B2")));
  auto w = c.attesa(0); OK(ha(w, SKIP) && ha(w, PORTAL)); for (auto& q : w) if (q.k == PORTAL) OK(q.tt != c.T("B2") && q.ct != c.T("B2"));
  c.fai(0, cerca(w, PORTAL, [&](const Opt& q) { return q.tt == c.T("B4") && q.ct < 0; })); OK(c.g.gateAt(0, c.T("B4")) && __builtin_popcount(c.g.s[0].portals) == 2); OK(c.attesa(0).empty());
}
REGOLA(exarch, "Aeldari", "Exarch con Wrath: delle unità che agiscono col suo Inspire ne scegli una, e solo quella ha +1 sul dado d’attacco", "") {
  for (int dopo = 0; dopo < 2; dopo++) { Campo c(2, AEL, SM); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; const int b = c.metti(0, "Howling Banshees", "B3"), r = c.metti(0, "Dark Reapers", "B2"); const int tm = c.metti(1, "Tactical Marines", "B3"); esplora_tutto(c);
    auto tira = [&](const std::vector<Opt>& v, int k) { return c.colpo(0, cerca(v, k, [&](const Opt& q) { return q.tu == tm && !q.up; }), tm).tn; };
    const int base_b = tira(c.opz(0, "Banshees (Charge)"), MELEE), base_r = tira(c.opz(0, "Dark Reapers (Pierce)"), ATTACK); c.g.s[0].hand[c.K_(0, "Banshees (Charge)")] = c.g.s[0].hand[c.K_(0, "Dark Reapers (Pierce)")] = 0;
    c.carta(0, "gioco", "Banshees (Charge)"); c.carta(0, "gioco", "Dark Reapers (Pierce)"); const Opt o = cerca(c.opz(0, "Exarch"), INSPIRE, [&](const Opt& q) { return q.up && q.tt >= 0 && c.g.cd(0, q.tu).u == b; });
    Persona p(1); p.r.risposta = dopo ? r : b; c.fai(0, o); OK(p.r.ha(CH_BONUS));
    OK(tira(c.attesa(0), MELEE) == base_b - (dopo ? 0 : 1)); c.fai(0, cerca(c.attesa(0), MELEE)); OK(tira(c.attesa(0), ATTACK) == base_r - (dopo ? 1 : 0)); }
}
REGOLA(difesa_warp, "Necron", "La Defense che Lychguard (7) e Wraiths (6) hanno con Warp dura fino al loro prossimo turno", "") {
  Campo c(2, NEC, SM); c.presidio(); const int l = c.metti(0, "Lychguard", "B2"), w = c.metti(0, "Wraiths", "B2"); esplora_tutto(c);
  auto df = [&](int u) { return c.g.tn(1, 0, u, 0, true); }; const int bl = df(l), bw = df(w);
  c.g.s[0].upused = 0; c.fai(0, cerca(c.opz(0, "Lychguard"), TELEPORT, [&](const Opt& o) { return o.up && o.tu == l; })); OK(df(l) == 7 && bl < 7);
  c.g.s[0].upused = 0; c.fai(0, cerca(c.opz(0, "Wraiths"), STALK, [&](const Opt& o) { return o.up; })); OK(df(w) == 6 && bw < 6);
  c.g.endTurn(0); c.g.startTurn(1); OK(df(l) == 7 && df(w) == 6); c.g.startTurn(0); OK(df(l) == bl && df(w) == bw);
}
REGOLA(broadsides_cover, "Unità", "Broadsides: nessuna Cover dal terreno", "") {
  Campo c(2, TAU, SM); c.presidio(); const int b = c.metti(0, "Broadsides", "C3"), s = c.metti(0, "Stealth Team", "C3"); OK(c.g.cover(c.T("C3")) > 0); OK(c.g.tn(1, 0, b, 0, false) == c.g.ui(0, b).df); OK(c.g.tn(1, 0, s, 0, false) == c.g.ui(0, s).df + c.g.cover(c.T("C3")));
}
REGOLA(stealth_team, "Unità", "Stealth Team: unità Control di tutte e due le squadre; valgono per lui le azioni limitate all’una o all’altra ed entra con l’una o con l’altra", "") {
  Campo c(2, TAU, SM); c.presidio(); const int s = c.U(0, "Stealth Team"); OK(c.g.ui(0, s).control && c.g.ui(0, s).sq == (A_ | B_)); c.carta(0, "riserva", "Stealth Team"); const int k = c.K_(0, "Stealth Team"); OK(c.g.recruitable(0, k, BOLSTER, A_) && c.g.recruitable(0, k, BOLSTER, B_));
  c.metti(0, "Fire Warriors A", "B1"); c.metti(0, "Fire Warriors B", "C4"); esplora_tutto(c); OK(entra(c, 0, "Stealth Team") == std::set<int>{c.g.dep(0, 0), c.g.dep(0, 1), c.T("B1"), c.T("C4")});
}

