// Casualties, rout, return, Fallen, suppression and the traits of the units (rulebook «Traits and conditions», «Casualties», «Heroes»).
#pragma once
#include "comune.hpp"

/** A hit on this counter: a new turn each time, so that two hits are not «the same turn». */
static void colpito(Campo& c, int j, int u) { c.g.s[j].u[u].hit = 0; c.g.casualty(j, u); }

REGOLA(ordine_perdite, "Perdite", "La carta persa esce dal gioco cercandola in mano, poi negli scarti, poi nel mazzo, e per ultima la carta puntata", "") {
  Campo c(2, SM, NEC); const int tm = c.metti(0, "Tactical Marines", "B2"); c.carta(0, "mano", "Tactical (Demo)"); c.carta(0, "scarti", "Tactical (Pierce)"); c.carta(0, "mazzo", "Tactical (Grenade)"); c.g.s[0].bid = c.K_(0, "Tactical (Inspire)");
  colpito(c, 0, tm); OK(c.quante(0, "rimosse", "Tactical (Demo)") == 1 && c.totale(0, "rimosse") == 1);
  colpito(c, 0, tm); OK(c.quante(0, "rimosse", "Tactical (Pierce)") == 1 && c.totale(0, "rimosse") == 2);
  colpito(c, 0, tm); OK(c.quante(0, "rimosse", "Tactical (Grenade)") == 1 && c.totale(0, "rimosse") == 3);
  colpito(c, 0, tm); OK(c.g.s[0].bid < 0 && c.quante(0, "rimosse", "Tactical (Inspire)") == 1 && c.totale(0, "rimosse") == 4);
}
REGOLA(mazzo_rimescolato, "Perdite", "Se la carta si toglie dal mazzo, il mazzo si rimescola", "Il motore non tiene l’ordine del mazzo: pesca a caso, quindi il rimescolo è automatico. Perde solo ciò che si sa della cima (Foresight).") {
  Campo c(2, SM, NEC); const int tm = c.metti(0, "Tactical Marines", "B2"); c.carta(0, "mazzo", "Tactical (Grenade)"); c.g.s[0].top = c.K_(0, "Tactical (Grenade)"); colpito(c, 0, tm); OK(c.g.s[0].top == -1);
}
REGOLA(ultima_carta, "Perdite", "Perdere l’ultima carta non cambia niente: l’unità resta in gioco finché un colpo non trova carte", "") {
  Campo c(2, SM, NEC); const int tm = c.metti(0, "Tactical Marines", "B2"); c.carta(0, "scarti", "Tactical (Demo)"); colpito(c, 0, tm); OK(c.g.on(0, tm) && !c.g.s[0].u[tm].rout); c.carta(0, "riserva", "Tactical (Pierce)"); colpito(c, 0, tm); OK(c.g.s[0].u[tm].rout);
}
REGOLA(riserva_non_conta, "Perdite", "Le carte in riserva non contano come perdite possibili", "") {
  Campo c(2, SM, NEC); const int tm = c.metti(0, "Tactical Marines", "B2"); c.carta(0, "riserva", "Tactical (Assault)", 2); colpito(c, 0, tm); OK(c.g.s[0].u[tm].rout); OK(c.quante(0, "riserva", "Tactical (Assault)") == 2); OK(c.totale(0, "rimosse") == 0);
}
REGOLA(rotta, "Perdite", "Rout: chi colpisce muove l’unità di 1 tessera indietro o di lato (mai avanti) rispetto al suo schieramento; colpita ancora, si muove ancora", "") {
  Campo c(2, NEC, SM); const int tm = c.metti(1, "Tactical Marines", "C2"); c.carta(1, "riserva", "Tactical (Assault)"); Persona p(1); p.r.risposta = c.T("D2");
  colpito(c, 1, tm); OK(c.g.s[1].u[tm].rout); OK(c.dove(1, "Tactical Marines") == c.T("D2")); OK(p.r.ha(CH_TILE));
  for (auto& q : p.r.chieste) if (q.first == CH_TILE) for (int t : q.second) { OK(c.g.dist(c.T("C2"), t) == 1); OK(c.g.dist(c.g.dep(0, 0), t) >= c.g.dist(c.g.dep(0, 0), c.T("C2"))); OK(t != c.T("B2")); }
  p.r.risposta = c.T("D1"); colpito(c, 1, tm); OK(c.dove(1, "Tactical Marines") == c.T("D1"));
}
REGOLA(rotta_ancora, "Perdite", "Un’unità già in rotta, colpita di nuovo, si sposta e basta: non esce dal gioco nemmeno se non ha più carte da nessuna parte", "Decisione del 1 gennaio. Vale per chi va in rotta; un Necron Fallen senza più carte esce.") {
  Campo c(2, NEC, SM); const int tm = c.metti(1, "Tactical Marines", "C2"); c.carta(1, "riserva", "Tactical (Assault)"); Persona p(1); p.r.risposta = c.T("D2");
  colpito(c, 1, tm); OK(c.g.s[1].u[tm].rout);
  c.g.s[1].supply[c.K_(1, "Tactical (Assault)")] = 0; p.r.risposta = c.T("D1"); colpito(c, 1, tm);
  OK(c.g.on(1, tm) && c.g.s[1].u[tm].rout); OK(c.dove(1, "Tactical Marines") == c.T("D1"));
  Campo d(2, SM, NEC); const int de = d.metti(0 + 1, "Deathmarks", "B2"); d.g.s[1].u[de].rout = 1; colpito(d, 1, de); OK(!d.g.on(1, de));
}
REGOLA(rotta_non_agisce, "Perdite", "Un’unità in rotta non agisce finché non recluti una sua carta", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "B2"); c.g.s[0].u[tm].rout = 1; c.scoperta(0, "B3"); auto v = c.opz(0, "Tactical (Assault)"); for (auto& o : v) OK(o.k == HUNKER || o.k == SKIP);
}
REGOLA(rotta_piena, "Tessere", "Un’unità in rotta, spinta o tirata verso tessere piene resta dov’è", "") {
  Campo c(2, NEC, SM); c.presidio(); const int sc = c.metti(1, "Scouts A", "E4"); c.carta(1, "riserva", "Scouts A");
  int piene = 0; for (const char* t : {"D3", "D4", "E3", "F3"}) { const int k = c.g.dist(c.g.dep(0, 0), c.T(t)) >= c.g.dist(c.g.dep(0, 0), c.T("E4")); if (!k) continue; piene++; int n = 0; for (int u = 0; u < c.g.nu(1) && n < 5; u++) if (u != sc && !c.g.on(1, u)) { c.g.s[1].u[u] = Unit(); c.g.s[1].u[u].t = c.T(t); n++; } if (n < 5) break; }
  OK(piene > 0); int back[8]; const int nb = c.g.back(1, c.T("E4"), back); bool libere = false; for (int z = 0; z < nb; z++) libere |= c.g.room(1, back[z]);
  colpito(c, 1, sc); if (!libere) OK(c.dove(1, "Scouts A") == c.T("E4")); else OK(c.g.room(1, c.dove(1, "Scouts A")) || c.dove(1, "Scouts A") == c.T("E4"));
}
REGOLA(return_, "Perdite", "Return (Orks, Drukhari, Necron lontani dal Ruler): la pedina esce dal campo e torna quando giochi una sua carta", "") {
  for (int f : {ORK, DRU}) { Campo c(2, f, SM); const char* n = f == ORK ? "Shoota Boyz A" : "Kabalites"; const int u = c.metti(0, n, "B2"); c.carta(0, "riserva", f == ORK ? "Shoota Boyz A" : "Kabalites (Assault)"); colpito(c, 0, u); OK(!c.g.on(0, u)); OK(!c.g.s[0].u[u].rout);
    c.g.s[0].supply[c.K_(0, f == ORK ? "Shoota Boyz A" : "Kabalites (Assault)")] = 0; c.carta(0, "mano", f == ORK ? "Shoota Boyz A" : "Kabalites (Assault)"); c.scoperta(0, "B2"); auto v = c.opz(0, f == ORK ? "Shoota Boyz A" : "Kabalites (Assault)"); bool entra = false; for (auto& o : v) entra |= o.place == c.g.dep(0, 0); OK(entra); }
}
REGOLA(fallen, "Perdite", "Necron: entro 2 tessere dal Ruler l’unità senza carte resta dov’è con il segnalino di rotta (Fallen); più lontano o senza Ruler fa Return", "") {
  for (int caso = 0; caso < 3; caso++) { Campo c(2, NEC, SM); const int de = c.metti(0, "Deathmarks", "B2"); c.carta(0, "riserva", "Deathmarks"); if (caso == 0) c.metti(0, "Ruler", "D2"); if (caso == 1) c.metti(0, "Ruler", "E2");
    colpito(c, 0, de); if (caso == 0) { OK(c.g.s[0].u[de].rout); OK(c.dove(0, "Deathmarks") == c.T("B2")); } else OK(!c.g.on(0, de) && !c.g.s[0].u[de].rout); }
}
REGOLA(fallen_fermo, "Tratti", "Un’unità Fallen non agisce e non si può bersagliare; reclutare una sua carta la rimette in piedi; se il Ruler esce, le Fallen escono con lui", "") {
  Campo c(2, NEC, SM); c.presidio(); const int de = c.metti(0, "Deathmarks", "B2"), ru = c.metti(0, "Ruler", "B3"); c.g.s[0].u[de].rout = 1; OK(!c.g.targetable(0, de));
  for (auto& o : c.opz(0, "Deathmarks")) OK(o.k == HUNKER || o.k == SKIP);
  c.carta(0, "riserva", "Deathmarks"); int8_t pk[1] = {(int8_t)c.K_(0, "Deathmarks")}; Mask m = 0; c.g.apply(0, cerca(c.opz(0, "Overlord"), BOLSTER), &m, pk, 1); c.g.force = nullptr; OK(!c.g.s[0].u[de].rout && c.g.on(0, de));
  c.g.s[0].u[de].rout = 1; c.carta(0, "scarti", "Ruler"); c.g.casualty(0, ru); OK(!c.g.on(0, ru)); OK(!c.g.on(0, de));
}
REGOLA(eliminata, "Perdite", "Un’unità colpita senza più carte da nessuna parte, riserva compresa, lascia la partita per sempre", "") {
  Campo c(2, SM, NEC); const int tm = c.metti(0, "Tactical Marines", "B2"); colpito(c, 0, tm); OK(!c.g.on(0, tm)); OK(!c.g.s[0].u[tm].rout);
}
REGOLA(reanimazione, "Azioni di fazione", "Reanimation Protocols: entro 2 tessere dal Ruler le carte perse tornano in riserva invece di uscire dal gioco", "") {
  Campo c(2, NEC, SM); const int de = c.metti(0, "Deathmarks", "B2"); c.metti(0, "Ruler", "D2"); c.carta(0, "scarti", "Deathmarks", 2); colpito(c, 0, de); OK(c.quante(0, "riserva", "Deathmarks") == 1 && c.totale(0, "rimosse") == 0);
  c.g.s[0].u[c.U(0, "Ruler")].t = c.T("E2"); colpito(c, 0, de); OK(c.quante(0, "rimosse", "Deathmarks") == 1);
}
REGOLA(undying, "Eroi", "Un eroe Undying muore al primo colpo: la pedina esce e la sua carta torna in riserva; per rimetterlo lo si recluta e gioca di nuovo", "") {
  Campo c(2, SM, NEC); const int ca = c.metti(0, "Captain", "B2"); c.carta(0, "mazzo", "Captain"); colpito(c, 0, ca); OK(!c.g.on(0, ca)); OK(c.quante(0, "riserva", "Captain") == 1 && c.quante(0, "mazzo", "Captain") == 0); OK(c.totale(0, "rimosse") == 0);
}
REGOLA(eroe_come_gli_altri, "Eroi", "Gli eroi che non sono Undying prendono i colpi come ogni unità", "") {
  Campo c(2, ORK, SM); const int wb = c.metti(0, "Warboss", "B2"); c.carta(0, "scarti", "Warboss", 2); colpito(c, 0, wb); OK(c.g.on(0, wb)); OK(c.quante(0, "rimosse", "Warboss") == 1);
}

// ---------------------------------------------------------------- suppression
REGOLA(soppresso, "Tratti", "Un’unità soppressa non agisce: la sua carta può solo rialzarla (o Hunker Down)", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "B2"); c.g.s[0].u[tm].sup = 1; c.scoperta(0, "B3");
  auto v = c.opz(0, "Tactical (Assault)"); OK(ha(v, READYSELF)); for (auto& o : v) OK(o.k == READYSELF || o.k == HUNKER || o.k == SKIP); c.fai(0, cerca(v, READYSELF)); OK(!c.g.s[0].u[tm].sup);
}
REGOLA(soppresso_non_si_muove, "Tratti", "Nessuna tua azione muove un’unità soppressa", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Captain", "B2"); const int tm = c.metti(0, "Tactical Marines", "B2"); c.g.s[0].u[tm].sup = 1; c.scoperta(0, "B3");
  for (auto& o : c.opz(0, "Captain")) if (o.k == LEAD) OK(!(o.mask & (1 << tm))); for (auto& o : c.opz(0, "Sergeant A")) if (o.k == GUIDE) OK(o.tu != tm);
}
REGOLA(mai_soppressi, "Tratti", "Mai soppressi: gli eroi, Dreadnought, Terminators, Helbrute, Berzerkers, Eightbound, Obliterators, Commissari, Sentinels, Wraiths, Flayed Ones e Carnifex", "") {
  const struct { int f; const char* u; } no[] = {{SM, "Captain"}, {ORK, "Warboss"}, {NEC, "Ruler"}, {DRU, "Archon"}, {TAU, "Commander"}, {CHA, "Exalted"}, {AEL, "Farseer"}, {TYR, "Hive Tyrant"}, {AM, "Vindicare Assassin"}, {SM, "Dreadnought"}, {SM, "Terminators"}, {CHA, "Helbrute"}, {CHA, "Berzerkers"}, {AM, "Commissar A"}, {AM, "Commissar B"}, {AM, "Sentinels"}, {NEC, "Wraiths"}, {NEC, "Flayed Ones"}, {TYR, "Carnifex"}};
  for (auto& x : no) { Campo c(2, x.f, x.f == SM ? NEC : SM); c.presidio(); const int u = c.metti(0, x.u, "B2"); OK(!c.g.suppress(0, u)); OK(!c.g.s[0].u[u].sup); }
  Campo c(2, CHA, SM); for (int u : {c.U(0, "Berzerkers"), c.U(0, "Havocs")}) OK(c.g.fa(0).altu[u].nosupp);      // Eightbound and Obliterators, after Ascension
  Campo d(2, SM, NEC); d.presidio(); const int tm = d.metti(0, "Tactical Marines", "B2"); OK(d.g.suppress(0, tm));
}

// ---------------------------------------------------------------- bodyguards and stealth
REGOLA(bodyguards_elenco, "Tratti", "Bodyguards: possono fare da guardia solo le unità dell’elenco di ogni eroe (e dei Commissari)", "") {
  const struct { int f; const char* h; std::set<string> g; } l[] = {{SM, "Captain", {"Assault Marines", "Tactical Marines", "Terminators"}}, {DRU, "Archon", {"Kabalites", "Wyches"}}, {TAU, "Commander", {"Crisis Battlesuits", "Fire Warriors A", "Fire Warriors B", "Pathfinders A", "Pathfinders B"}}, {AEL, "Farseer", {"Guardians A", "Guardians B"}}, {NEC, "Ruler", {"Lychguard"}}, {AM, "Commissar A", {"Guardsmen A", "Guardsmen B", "Kasrkin", "Ogryns"}}, {AM, "Commissar B", {"Guardsmen A", "Guardsmen B", "Kasrkin", "Ogryns"}}};
  for (auto& x : l) { Campo c(2, x.f, SM); const UnitInfo& q = c.g.ui(0, c.U(0, x.h)); OK(q.guards); std::set<string> g; for (int u = 0; u < c.g.nu(0); u++) if ((q.gm >> u) & 1) { string n = c.g.ui(0, u).name; const size_t a = n.find(" #"); if (a != string::npos) n.resize(a); g.insert(n); } OK(g == x.g); }
  int altri = 0; for (int f = 0; f < NFAC; f++) { Campo c(2, f, SM); for (int u = 0; u < c.g.nu(0); u++) altri += c.g.ui(0, u).guards; } OK(altri == 7);      // no other hero has Bodyguards
}
REGOLA(bodyguards_guardia, "Tratti", "Prima di ogni attacco all’eroe il proprietario sceglie una guardia nella tessera: si tira contro la sua Defense e, a segno, perde lei la carta; un colpo mancato non la consuma; dopo, per il resto del turno, l’eroe si difende da solo", "") {
  Campo c(2, SM, NEC); c.presidio(); const int ca = c.metti(0, "Captain", "B2"), tm = c.metti(0, "Tactical Marines", "B2"), am = c.metti(0, "Assault Marines", "B2"), de = c.metti(1, "Deathmarks", "B3"); (void)de; c.carta(0, "scarti", "Tactical (Assault)", 2); c.carta(0, "scarti", "Assault M. (Assault)", 2);
  auto att = [&]() { return cerca(c.opz(1, "Deathmarks"), ATTACK, [&](const Opt& o) { return o.tu == ca; }); };
  Persona p(1); p.r.risposta = tm; { const Opt o = att(); Hit h[24]; const int n = c.g.attacks(1, o, h); OK(n == 1 && h[0].u == tm && h[0].g); OK(h[0].tn == 5 + 0 + 1); }
  OK(p.r.ha(CH_GUARD)); c.fai(1, att()); OK(c.quante(0, "rimosse", "Tactical (Assault)") == 0 && !c.g.s[0].bg);      // a miss keeps the guard
  c.fai(1, att(), bit(0, tm)); OK(c.quante(0, "rimosse", "Tactical (Assault)") == 1); OK(c.g.s[0].bg);
  { const Opt o = att(); Hit h[24]; c.g.attacks(1, o, h); OK(h[0].u == ca && !h[0].g); OK(h[0].tn == 8 + 1); }      // the rest of the turn
  c.g.startTurn(1); OK(!c.g.s[0].bg);
}
REGOLA(bodyguards_senza_guardia, "Tratti", "Senza una guardia valida nella sua tessera (o se è in rotta) l’eroe si difende da solo", "") {
  Campo c(2, SM, NEC); c.presidio(); const int ca = c.metti(0, "Captain", "B2"), tm = c.metti(0, "Tactical Marines", "B2"), sc = c.metti(0, "Scouts A", "B2"), am = c.metti(0, "Assault Marines", "B3"); c.metti(1, "Deathmarks", "B3"); (void)sc; (void)am; c.g.s[0].u[tm].rout = 1;
  const Opt o = cerca(c.opz(1, "Deathmarks"), ATTACK, [&](const Opt& q) { return q.tu == ca; }); Hit h[24]; c.g.attacks(1, o, h); OK(h[0].u == ca && !h[0].g);
}
REGOLA(bodyguards_tessera, "Tratti", "Contro Grenade, Blast e Bomb non c’è guardia: un attacco a parte contro l’eroe e contro ogni unità", "") {
  Campo c(2, SM, NEC); c.presidio(); const int ca = c.metti(0, "Captain", "B2"), tm = c.metti(0, "Tactical Marines", "B2"); c.metti(1, "Ruler", "A1"); c.g.s[1].die = WRATH; c.g.s[1].upused = 0;
  Campo d(2, ORK, SM); d.presidio(); d.metti(0, "Warboss", "B2"); const int ca2 = d.metti(1, "Captain", "B2"), tm2 = d.metti(1, "Tactical Marines", "B2");
  const Opt g = cerca(d.opz(0, "Warboss"), GRENADE); OK(d.quanti(0, g) == 2); OK(d.colpo(0, g, ca2).tn == 8 + 0); OK(d.colpo(0, g, tm2).tn == 5 + 0); (void)ca; (void)tm;
}
REGOLA(stealth, "Tratti", "Stealth (Stealth Team, Lictor, Leapers, Vindicare): si può bersagliare solo dalla sua tessera", "") {
  const struct { int f; const char* u; } s[] = {{TAU, "Stealth Team"}, {TYR, "Lictor"}, {TYR, "Von Ryan's Leapers"}, {AM, "Vindicare Assassin"}};
  for (auto& x : s) { Campo c(2, SM, x.f); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int u = c.metti(1, x.u, "B3"); if (x.f == TYR) c.metti(1, "Warriors", "B3"), c.metti(1, "Lictor", "B3"); OK(!bersagli(c.opz(0, "Tactical (Assault)"), ATTACK).count(u)); c.g.s[0].u[c.U(0, "Tactical Marines")].t = c.T("B3"); OK(bersagli(c.opz(0, "Tactical (Assault)"), ATTACK).count(u)); }
}

// ---------------------------------------------------------------- portals
REGOLA(portale_controllo, "Tratti", "Un’azione Control nemica sulla sua tessera chiude sempre il Portal, anche con unità sopra", "") {
  for (int caso = 0; caso < 2; caso++) { Campo c(2, SM, AEL); c.presidio(); c.metti(0, "Tactical Marines", "C2"); c.scoperta(0, "C2"); c.g.s[1].portals |= 1u << c.T("C2"); c.fog(1, "riserva", 3); if (caso) c.metti(1, "Guardians A", "C2"), c.scoperta(1, "C2", 2);
    c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), CONTROL)); OK(!c.g.gateAt(1, c.T("C2"))); OK(c.quanteFog(1, "scarti") == 1); }
}
REGOLA(portale_colpo, "Tratti", "Un Portal si chiude anche con un colpo di un attacco, contro Defense 7 senza Cover; Pierce aggiunge la Distance; gli Aeldari prendono 1 Fog of War", "") {
  Campo c(2, SM, AEL); c.presidio(); c.metti(0, "Tactical Marines", "C2"); c.g.s[1].portals |= 1u << c.T("C3"); c.g.s[1].portals |= 1u << c.T("C2"); c.fog(1, "riserva", 3);
  const Opt d = cerca(c.opz(0, "Tactical (Demo)"), DEMO, [&](const Opt& o) { return o.port; }); OK(c.colpo(0, d, GATE).tn == 7); c.fai(0, d, bit(1, GATE)); OK(!c.g.gateAt(1, c.T("C2"))); OK(c.quanteFog(1, "scarti") == 1);
  const Opt p = cerca(c.opz(0, "Tactical (Pierce)"), PIERCE, [&](const Opt& o) { return o.port && o.tt == c.T("C3"); }); OK(c.colpo(0, p, GATE).tn == 8);
}
REGOLA(portale_non_chiudono, "Tratti", "Attack, Flame, Pull, Suppress e un Push Attack con gittata sopra 0 non chiudono un Portal", "") {
  Campo c(2, SM, AEL); c.presidio(); c.metti(0, "Dreadnought", "B2"); c.metti(0, "Devastators", "B2"); c.g.s[1].portals |= 1u << c.T("B2");
  for (auto& o : c.opz(0, "Dreadnought")) OK(!(o.port && o.k == FLAME)); for (auto& o : c.opz(0, "Devastators")) OK(!o.port && !(o.k == AREAS && o.tt == c.T("B2") && c.quanti(0, o)));
  OK(!Game::opens(ATTACK, 9) && !Game::opens(FLAME, 1) && !Game::opens(PULLA, 1) && !Game::opens(SUPPRESS, 9) && !Game::opens(AREAS, 9) && !Game::opens(TILES, 0) && !Game::opens(PUSHA, 2)); OK(Game::opens(PUSHA, 0) && Game::opens(GRENADE, 0) && Game::opens(BOMB, 9) && Game::opens(CHARGE, 0) && Game::opens(MELEE, 0));
}
REGOLA(portale_charge, "Tratti", "Un Charge può andare contro un Portal anche senza nemici accanto", "") {
  Campo c(2, SM, AEL); c.presidio(); c.metti(0, "Assault Marines", "B2"); c.scoperta(0, "B3"); c.g.s[1].portals |= 1u << c.T("B3"); OK(esiste(c.opz(0, "Assault M. (Charge)"), CHARGE, [&](const Opt& o) { return o.port && o.ct == c.T("B3"); }));
}
REGOLA(portale_drukhari_pain, "Tratti", "I Drukhari non guadagnano Pain attaccando un Portal, a segno o no", "") {
  Campo c(2, DRU, AEL); c.presidio(); c.metti(0, "Kabalites", "B2"); c.metti(0, "Wyches", "B2"); c.g.s[1].portals |= 1u << c.T("B2");
  const Opt o = cerca(c.opz(0, "Wyches (Grenade)"), GRENADE, [&](const Opt& q) { return q.tt == c.T("B2"); }); c.fai(0, o, bit(1, GATE)); OK(!c.g.gateAt(1, c.T("B2"))); OK(c.g.s[0].res == 0);
}
