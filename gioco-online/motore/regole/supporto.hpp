// Support actions, control of the tiles and the markers left on the board (rulebook «Support actions», «Control and objectives», «Marker actions»).
#pragma once
#include "comune.hpp"

/** Plays a Bolster, a Support or a Rebirth, taking these cards. */
static void recluta(Campo& c, int i, const Opt& o, std::initializer_list<const char*> carte) { int8_t pk[8]; int n = 0; for (const char* x : carte) pk[n++] = c.K_(i, x); Mask m = 0; c.g.apply(i, o, &m, pk, n); c.g.force = nullptr; }
/** A card already played this turn: in play. */
static void giocata(Campo& c, int i, const char* nome) { c.carta(i, "gioco", nome); }

REGOLA(bolster, "Azioni di supporto", "Bolster X: fino a X carte dalla riserva agli scarti; la lettera limita la squadra, senza lettera qualunque carta, eroe compreso", "") {
  Campo c(2, SM, NEC); c.presidio(); for (const char* k : {"Captain", "Devastators", "Scouts B"}) c.carta(0, "riserva", k);
  auto v = c.opz(0, "Lieutenant"); const Opt o = cerca(v, BOLSTER); OK(o.x == 3 && !o.sq); for (const char* k : {"Captain", "Devastators", "Scouts B"}) OK(c.g.recruitable(0, c.K_(0, k), BOLSTER, o.sq));
  recluta(c, 0, o, {"Captain", "Devastators", "Scouts B"}); OK(c.quante(0, "scarti", "Captain") == 1 && c.quante(0, "scarti", "Devastators") == 1 && c.quante(0, "scarti", "Scouts B") == 1); OK(c.totale(0, "riserva") == 0); OK(c.totale(0, "mano") == 0); OK(!c.g.on(0, c.U(0, "Captain")));
}
REGOLA(bolster_rotta, "Azioni di supporto", "Reclutare una carta di un’unità in rotta le toglie il segnalino di rotta", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "B2"); c.g.s[0].u[tm].rout = 1; c.carta(0, "riserva", "Tactical (Assault)");
  recluta(c, 0, cerca(c.opz(0, "Lieutenant"), BOLSTER), {"Tactical (Assault)"}); OK(!c.g.s[0].u[tm].rout); OK(c.g.s[0].u[tm].t == c.T("B2"));
}
REGOLA(command, "Azioni di supporto", "Command X: fino a X carte dal mazzo in mano, giocabili nello stesso turno; non recluta", "") {
  Campo c(2, SM, NEC); c.carta(0, "mazzo", "Scouts A"); c.carta(0, "mazzo", "Devastators"); c.carta(0, "riserva", "Captain");      // only these two cards in the deck
  c.tira(0, cerca(c.opz(0, "Lieutenant"), COMMAND)); OK(c.quante(0, "mano", "Scouts A") == 1 && c.quante(0, "mano", "Devastators") == 1); OK(c.totale(0, "mazzo") == 0); OK(c.quante(0, "riserva", "Captain") == 1);
  c.metti(0, "Scouts A", "A2"); OK(!c.opz(0, "Scouts A").empty());
}
REGOLA(conceal_vuoto, "Azioni di supporto", "Conceal senza Fog of War nella riserva nemica non fa niente", "Il gioco non la propone nemmeno.") {
  Campo c(2, CHA, SM); c.presidio(); c.metti(0, "Cultists A", "A2"); OK(!ha(c.opz(0, "Cultists A (Conceal)"), CONCEAL)); c.fog(1, "riserva"); OK(ha(c.opz(0, "Cultists A (Conceal)"), CONCEAL));
}
REGOLA(conceal_x, "Azioni di supporto", "Conceal X: il nemico prende X Fog of War invece di 1 (tutte quelle che ha, se sono meno)", "") {
  for (int in = 1; in <= 3; in += 2) { Campo c(2, AEL, SM); c.presidio(); c.g.s[0].upused = 0; c.fog(1, "riserva", in);
    const Opt o = cerca(c.opz(0, "Warlock A"), CONCEAL, [](const Opt& q) { return q.up; }); OK(o.x == 2); c.fai(0, o); OK(c.quanteFog(1, "scarti") == std::min(2, in)); OK(c.quanteFog(1, "riserva") == in - std::min(2, in)); }
}
REGOLA(support, "Azioni di supporto", "Support X: fino a X carte dalla riserva in mano, giocabili subito; toglie la rotta", "") {
  Campo c(2, TAU, NEC); c.presidio(); const int fa = c.metti(0, "Fire Warriors A", "B2"); c.g.s[0].u[fa].rout = 1; c.carta(0, "riserva", "Fire Warriors A (Assault)");
  recluta(c, 0, cerca(c.opz(0, "Ethereal"), SUPPORT), {"Fire Warriors A (Assault)"}); OK(c.quante(0, "mano", "Fire Warriors A (Assault)") == 1); OK(!c.g.s[0].u[fa].rout); OK(!c.opz(0, "Fire Warriors A (Assault)").empty());
}
REGOLA(eroe_reclutato, "Eroi", "Gli eroi partono dalla riserva e li recluta solo un Bolster senza lettera di squadra", "Con due mazzi (Tyranids, Astra Militarum) l’eroe è una carta Leader: la recluta il Bolster del generale.") {
  for (int f = 0; f < NFAC; f++) for (int s = 1; s <= 3; s++) { Rng r(s); Game g; BOOK = true; g.setup(MAPPA(2), f, SM, r); for (int k = 0; k < g.nk(0); k++) if (g.cd(0, k).cat == HERO) { OK(g.s[0].deck[k] == 0); OK(g.s[0].supply[k] == g.cd(0, k).n); const int sq = g.fa(0).two ? CMD_ : 0; OK(g.recruitable(0, k, BOLSTER, sq)); if (g.fa(0).two) OK(!g.recruitable(0, k, BOLSTER, 0)); OK(!g.recruitable(0, k, BOLSTER, A_)); OK(!g.recruitable(0, k, BOLSTER, B_)); OK(!g.recruitable(0, k, BOLSTER, C_)); OK(!g.recruitable(0, k, SUPPORT, 0)); } }
}
REGOLA(eroe_scenario, "Eroi", "Negli scenari con l’eroe, la sua carta parte nel mazzo e la pedina con la fanteria", "") {
  int quanti = 0; for (int n = 1; n <= 15; n++) { Rng r(3); Game g; BOOK = true; g.setup(MAPPA(n), SM, NEC, r); for (int i = 0; i < 2; i++) for (int k = 0; k < g.nk(i); k++) if (g.cd(i, k).cat == HERO && g.s[i].deck[k]) { quanti++; OK(SC[g.sc].force[i] & 16); OK(g.s[i].u[g.cd(i, k).u].t == g.dep(i, 0)); } } OK(quanti > 0);
}

// ---------------------------------------------------------------- Inspire, Force, Ready
REGOLA(inspire, "Azioni di supporto", "Inspire X: si ripete un’azione di fino a X carte già giocate nel turno; non quelle in mano né la carta puntata", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "A2"); c.scoperta(0, "B2"); c.g.s[0].bid = c.K_(0, "Tactical (Pierce)"); c.carta(0, "mano", "Tactical (Demo)"); c.carta(0, "mano", "Sergeant A");
  OK(!ha(c.opz(0, "Sergeant A"), INSPIRE));      // nothing played yet
  c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), MOVE)); const Opt o = cerca(c.opz(0, "Sergeant A"), INSPIRE); OK(o.tu == c.K_(0, "Tactical (Assault)")); OK(conta(c.opz(0, "Sergeant A"), INSPIRE) == 1);
  c.fai(0, o); c.scoperta(0, "A2"); auto w = c.attesa(0); OK(ha(w, SKIP) && ha(w, MOVE) && ha(w, ATTACK) && !ha(w, INSPIRE)); c.fai(0, cerca(w, MOVE, [&](const Opt& q) { return arrivo(q) == c.T("A2"); })); OK(c.dove(0, "Tactical Marines") == c.T("A2")); OK(c.attesa(0).empty()); OK(c.quante(0, "gioco", "Tactical (Assault)") == 1);
}
REGOLA(inspire_squadra, "Azioni di supporto", "Inspire con lettera di squadra ripete solo carte di quella squadra; senza lettera qualunque carta, ovunque sia l’unità", "") {
  Campo c(2, SM, NEC); c.presidio(); giocata(c, 0, "Scouts B"); c.metti(0, "Scouts B", "E2"); c.metti(0, "Captain", "A2"); OK(!ha(c.opz(0, "Sergeant A"), INSPIRE)); OK(ha(c.opz(0, "Sergeant B"), INSPIRE)); OK(ha(c.opz(0, "Captain"), INSPIRE));
}
REGOLA(inspire_due, "Azioni di supporto", "Inspire 2: un’azione da ciascuna di due carte giocate (chi gioca sceglie l’ordine)", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Captain", "A2"); giocata(c, 0, "Scouts A"); giocata(c, 0, "Scouts B"); c.metti(0, "Scouts A", "B2"); c.metti(0, "Scouts B", "B3");
  Persona p(1); std::set<std::pair<int, int>> v; for (auto& o : c.opz(0, "Captain")) if (o.k == INSPIRE) v.insert({o.tu, o.tt});
  OK(v.count({c.K_(0, "Scouts A"), c.K_(0, "Scouts B")})); OK(v.count({c.K_(0, "Scouts B"), c.K_(0, "Scouts A")}));
}
REGOLA(inspire_senza_dado, "Fate Die", "Le azioni ripetute con Inspire o Force non sono potenziate dal Fate Die", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.metti(0, "Tactical Marines", "A2"); c.metti(1, "Deathmarks", "A2"); giocata(c, 0, "Tactical (Demo)"); c.scoperta(0, "A2");
  c.fai(0, cerca(c.opz(0, "Sergeant A"), INSPIRE)); auto w = c.attesa(0); OK(ha(w, ATTACK)); for (auto& o : w) OK(!o.up);
}
REGOLA(force, "Azioni di supporto", "Force X: come Inspire X, poi ogni unità che ha agito è soppressa", "") {
  Campo c(2, ORK, NEC); c.presidio(); const int sh = c.metti(0, "Shoota Boyz A", "A2"); giocata(c, 0, "Shoota Boyz A"); c.scoperta(0, "B2");
  c.fai(0, cerca(c.opz(0, "Big Boss"), FORCE)); c.fai(0, cerca(c.attesa(0), MOVE)); OK(c.g.s[0].u[sh].sup); OK(c.g.s[0].u[sh].t == c.T("B2"));
}
REGOLA(force_soppresso, "Azioni di supporto", "Un’unità già soppressa può agire con Force, e resta soppressa; una che non si può sopprimere non può", "") {
  Campo c(2, ORK, NEC); c.presidio(); const int sh = c.metti(0, "Shoota Boyz A", "A2"); c.g.s[0].u[sh].sup = 1; giocata(c, 0, "Shoota Boyz A"); c.scoperta(0, "B2");
  c.fai(0, cerca(c.opz(0, "Big Boss"), FORCE)); c.fai(0, cerca(c.attesa(0), MOVE)); OK(c.g.s[0].u[sh].sup); OK(c.g.s[0].u[sh].t == c.T("B2"));
  Campo d(2, AM, NEC); d.presidio(); d.metti(0, "Commissar A", "A2"); d.metti(0, "Guardsmen A", "A2"); giocata(d, 0, "Guardsmen A (Trench)"); OK(!ha(d.opz(0, "Primaris Psyker"), FORCE));      // Guardsmen in the Commissar's tile are never suppressed
  d.g.s[0].u[d.U(0, "Commissar A")].t = d.T("E2"); OK(ha(d.opz(0, "Primaris Psyker"), FORCE));
}
REGOLA(ready, "Azioni di supporto", "Ready X: rialza fino a X pedine soppresse; la lettera limita la squadra", "") {
  Campo c(2, SM, NEC); c.presidio(); const int sb = c.metti(0, "Scouts B", "B2"), sa = c.metti(0, "Scouts A", "B2"), am = c.metti(0, "Assault Marines", "B2"); for (int u : {sb, sa, am}) c.g.s[0].u[u].sup = 1;
  std::set<int> s; for (auto& o : c.opz(0, "Sergeant B")) if (o.k == READY) s.insert(o.tu); OK(s == std::set<int>{sb, am});
  c.fai(0, cerca(c.opz(0, "Sergeant B"), READY, [&](const Opt& o) { return o.tu == am; })); OK(!c.g.s[0].u[am].sup); OK(c.g.s[0].u[sb].sup && c.g.s[0].u[sa].sup);
}

// ---------------------------------------------------------------- control
REGOLA(controllo_esplorata, "Controllo e obiettivi", "Control: si prende la tessera dell’unità, che deve essere già esplorata; dà i suoi punti obiettivo", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "C1"); OK(!ha(c.opz(0, "Tactical (Assault)"), CONTROL)); c.scoperta(0, "C1"); c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), CONTROL)); OK(c.segno(0, "C1") == 2); OK(c.g.op(0) == 2);
}
REGOLA(controllo_resta, "Controllo e obiettivi", "La tessera presa resta del giocatore finché il nemico non la prende, anche se l’unità se ne va; prendendola, il segnalino nemico torna sul lato esplorato", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "C1"); c.scoperta(0, "C1", 2); c.scoperta(0, "B1"); c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), MOVE, [&](const Opt& o) { return arrivo(o) == c.T("B1"); })); OK(c.g.op(0) == 2);
  c.metti(1, "Deathmarks", "C1"); c.scoperta(1, "C1"); c.fai(1, cerca(c.opz(1, "Deathmarks"), CONTROL)); OK(c.segno(1, "C1") == 2); OK(c.segno(0, "C1") == 1); OK(c.g.op(0) == 0 && c.g.op(1) == 2);
}
REGOLA(controllo_con_nemici, "Controllo e obiettivi", "Con un’unità nemica pronta o soppressa sulla tessera si prende il controllo solo se il nemico non la controlla; con una in rotta o Fallen sì", "") {
  for (int stato = 0; stato < 3; stato++) for (int sua = 1; sua <= 2; sua++) { Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "C1"); c.scoperta(0, "C1"); const int de = c.metti(1, "Deathmarks", "C1"); c.g.s[1].u[de].sup = stato == 1; c.g.s[1].u[de].rout = stato == 2; c.scoperta(1, "C1", sua);
      OK(ha(c.opz(0, "Tactical (Assault)"), CONTROL) == (sua != 2 || stato == 2)); }
}
REGOLA(punteggio_difesa, "Controllo e obiettivi", "Hold the position: a fine round il difensore segna 1 punto per ogni tessera obiettivo che controlla con almeno una sua unità non soppressa né in rotta (una tessera conta una volta)",
       "Contrasto: la tabella del rulebook («can the defender score there?») vieta di segnare con un nemico pronto o soppresso sulla tessera; lo scenario book (The bastion) non lo dice. Vale lo scenario book, come nel simulatore: vedi DOMANDE.md.") {
  Campo c(3, SM, NEC); c.presidio(); const int w = c.g.s[1].score;
  int obiettivi[3], n = 0; for (int t = 0; t < c.g.N() && n < 3; t++) if (c.g.pts(t)) obiettivi[n++] = t; OK(n == 3); for (int z = 0; z < 3; z++) c.g.s[1].mk[obiettivi[z]] = 2;
  const int d0 = c.metti(1, "Deathmarks", SC[c.g.sc].nm[obiettivi[0]].c_str()), l0 = c.metti(1, "Lychguard", SC[c.g.sc].nm[obiettivi[0]].c_str()), w1 = c.metti(1, "Wraiths", SC[c.g.sc].nm[obiettivi[1]].c_str()), i2 = c.metti(1, "Immortals", SC[c.g.sc].nm[obiettivi[2]].c_str());
  OK(c.g.holdTiles() == 3); c.g.s[1].u[w1].sup = 1; OK(c.g.holdTiles() == 2); c.g.s[1].u[i2].rout = 1; OK(c.g.holdTiles() == 1); c.g.s[1].u[d0].sup = 1; OK(c.g.holdTiles() == 1); c.g.s[1].u[l0].sup = 1; OK(c.g.holdTiles() == 0);
  c.g.s[1].u[d0].sup = 0; c.metti(0, "Tactical Marines", SC[c.g.sc].nm[obiettivi[0]].c_str()); c.g.end3(); OK(c.g.s[1].score == w + 1);      // an enemy on the tile does not stop the score (scenario book)
}

// ---------------------------------------------------------------- markers on the board
REGOLA(mine_fino_a_x, "Azioni con segnalini", "Mine X: fino a X mine sui lati della tessera dell’unità, al massimo 4 a partita per squadra", "") {
  Campo c(2, ORK, SM); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.metti(0, "Kommandos A", "B2"); Persona p(1);
  int una = 0, due = 0; for (auto& o : c.opz(0, "Kommandos A (Mine)")) if (o.k == MINE) (o.ct < 0 ? una : due)++; OK(una == 6 && due == 15);      // B2 has six edges
  const Opt o = cerca(c.opz(0, "Kommandos A (Mine)"), MINE, [](const Opt& q) { return q.ct >= 0; }); c.fai(0, o); OK(__builtin_popcountll((unsigned long long)c.g.mines[0]) == 2); OK(c.g.s[0].mines == 2);
  c.g.s[0].mines = 3; c.g.s[0].upused = 0; for (auto& q : c.opz(0, "Kommandos A (Mine)")) if (q.k == MINE) OK(q.ct < 0);
  c.g.s[0].mines = 4; OK(!ha(c.opz(0, "Kommandos A (Mine)"), MINE));
}
REGOLA(mina_attacco, "Azioni con segnalini", "Chi attraversa un lato minato subisce Attack 1 contro la sola Defense; la mina che colpisce si toglie, quella che manca resta", "") {
  int colpite = 0, mancate = 0; for (int s = 1; s <= 60; s++) { Campo c(2, SM, ORK, s); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "A2"); c.carta(0, "scarti", "Tactical (Assault)"); c.carta(0, "scarti", "Tactical (Pierce)"); c.scoperta(0, "B1"); c.scoperta(0, "A1"); c.mina(1, "A2", "B2"); c.scoperta(0, "B2");
      c.tira(0, cerca(c.opz(0, "Tactical (Demo)"), MOVE, [&](const Opt& o) { return arrivo(o) == c.T("B2"); })); const bool colpito = c.quante(0, "rimosse", "Tactical (Assault)") + c.quante(0, "rimosse", "Tactical (Pierce)") == 1; OK(c.minata(1, "A2", "B2") == !colpito); (colpito ? colpite : mancate)++; OK(c.g.s[0].u[tm].t == c.T("B2")); }
  OK(colpite > 20 && mancate > 8);      // Defense 5: 60 % of the time
}
REGOLA(mina_solo_nemici, "Azioni con segnalini", "Le mine non scattano per le proprie pedine", "") {
  for (int s = 1; s <= 20; s++) { Campo c(2, ORK, SM, s); c.presidio(); c.metti(0, "Shoota Boyz A", "A2"); c.carta(0, "scarti", "Shoota Boyz A"); c.scoperta(0, "B2"); c.mina(0, "A2", "B2"); c.tira(0, cerca(c.opz(0, "Shoota Boyz A"), MOVE, [&](const Opt& o) { return arrivo(o) == c.T("B2"); })); OK(c.minata(0, "A2", "B2")); OK(c.quante(0, "rimosse", "Shoota Boyz A") == 0); }
}
REGOLA(overwatch, "Azioni con segnalini", "Overwatch: il nemico che entra nella tessera segnata, anche con Jump o Teleport, subisce Suppress 3", "") {
  Campo c(2, NEC, SM); c.presidio(); const int de = c.metti(0, "Deathmarks", "C2"); Persona p(1); c.fai(0, cerca(c.opz(0, "Deathmarks"), OVERWATCH, [&](const Opt& o) { return o.tt == c.T("B2"); })); OK(c.g.s[0].u[de].watch == c.T("B2"));
  const int tm = c.metti(1, "Tactical Marines", "A2"); c.scoperta(1, "B2"); c.scoperta(1, "B3"); c.scoperta(1, "C3");
  c.fai(1, cerca(c.opz(1, "Tactical (Assault)"), MOVE, [&](const Opt& o) { return arrivo(o) == c.T("B2"); })); OK(c.g.s[1].u[tm].sup);
  Campo d(2, NEC, SM); d.presidio(); d.metti(0, "Deathmarks", "C2"); d.g.s[0].u[d.U(0, "Deathmarks")].watch = d.T("B2"); const int am = d.metti(1, "Assault Marines", "A2"); d.g.s[1].upused = 0; d.g.s[1].die = WARP;
  d.fai(1, cerca(d.opz(1, "Assault M. (Charge)"), JUMP, [&](const Opt& o) { return o.tt == d.T("B2"); })); OK(d.g.s[1].u[am].t == d.T("B2")); OK(d.g.s[1].u[am].sup);
}
REGOLA(overwatch_si_perde, "Azioni con segnalini", "Il segnalino di Overwatch si perde se l’unità si muove, è colpita o è soppressa", "") {
  for (int caso = 0; caso < 3; caso++) { Campo c(2, NEC, SM); c.presidio(); const int de = c.metti(0, "Deathmarks", "C2"); c.carta(0, "scarti", "Deathmarks"); c.g.s[0].u[de].watch = c.T("B2"); c.scoperta(0, "C1");
    if (caso == 0) c.fai(0, cerca(c.opz(0, "Deathmarks"), MOVE)); else if (caso == 1) c.g.casualty(0, de); else c.g.suppress(0, de); OK(c.g.s[0].u[de].watch == -1); }
}
REGOLA(fumo, "Azioni con segnalini", "Smoke: un segnalino sulla tessera dell’unità dà +2 Defense a chi è lì, tranne contro Demo, Pierce e mine; al massimo 2 a partita per unità", "") {
  Campo c(2, SM, NEC); c.presidio(); const int dn = c.metti(0, "Dreadnought", "B2"), tm = c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "A1");
  c.fai(0, cerca(c.opz(0, "Dreadnought"), SMOKE)); auto v = c.opz(1, "Deathmarks"); const Opt a = cerca(v, ATTACK, [&](const Opt& o) { return o.tu == tm; }); OK(c.colpo(1, a, tm).tn == 5 + 0 + 1 + 2);      // Defense 5, Cover 0, Distance 1, smoke 2
  c.metti(1, "Immortals", "A1"); const Opt p = cerca(c.opz(1, "Immortals"), PIERCE, [&](const Opt& o) { return o.tu == dn; }); OK(c.colpo(1, p, dn).tn == 7 + 1);
  OK(!ha(c.opz(0, "Dreadnought"), SMOKE));      // one marker on a tile
  c.g.startTurn(0); c.g.s[0].u[dn].t = c.T("B3"); c.fai(0, cerca(c.opz(0, "Dreadnought"), SMOKE)); c.g.startTurn(0); c.g.s[0].u[dn].t = c.T("B4"); OK(!ha(c.opz(0, "Dreadnought"), SMOKE));      // two already used
}
