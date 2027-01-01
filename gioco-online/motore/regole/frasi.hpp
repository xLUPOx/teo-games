// Sentences of the rulebook that the other files do not prove on their own: lists of units with a trait, the second half of a rule.
#pragma once
#include "comune.hpp"
#include "perdite.hpp"
#include "fazioni.hpp"
#include <algorithm>

/** The names of every unit (black cards included) that has a trait. */
static std::set<string> conIlTratto(std::function<bool(const UnitInfo&)> ha_) { std::set<string> v; for (int f = 0; f < NFAC; f++) for (const auto* z : {&F[f].u, &F[f].altu}) for (auto& q : *z) if (ha_(q)) v.insert(q.name.substr(0, q.name.find(" #"))); return v; }

REGOLA(elenco_volo, "Tratti", "Flying lo hanno: Assault Marines, Commander, Crisis Battlesuits, Daemon Prince, Reavers, Scourges, Stormboyz, Wraiths, Zoanthrope, e nessun altro", "") {
  OK((conIlTratto([](const UnitInfo& q) { return q.flying; }) == std::set<string>{"Assault Marines", "Commander", "Crisis Battlesuits", "Daemon Prince", "Reavers", "Scourges", "Stormboyz A", "Stormboyz B", "Wraiths", "Zoanthrope"}));
}
REGOLA(elenco_mai_soppressi, "Tratti", "La lista di chi non si sopprime mai è chiusa: eroi e le unità nominate dal rulebook, nessun altro", "") {
  OK((conIlTratto([](const UnitInfo& q) { return q.nosupp; }) == std::set<string>{"Captain", "Warboss", "Ruler", "Archon", "Commander", "Exalted", "Daemon Prince", "Farseer", "Hive Tyrant", "Vindicare Assassin", "Commissar A", "Commissar B", "Dreadnought", "Terminators", "Helbrute", "Berzerkers", "Eightbound", "Obliterators", "Sentinels", "Wraiths", "Flayed Ones", "Carnifex"}));
}
REGOLA(elenco_eroi_undying, "Eroi", "Undying sono Captain, Ruler, Farseer, Hive Tyrant e Vindicare Assassin: muoiono al primo colpo e la carta torna in riserva", "") {
  OK((conIlTratto([](const UnitInfo& q) { return q.undying; }) == std::set<string>{"Captain", "Ruler", "Farseer", "Hive Tyrant", "Vindicare Assassin"}));
  const struct { int f; const char* u; } e[] = {{SM, "Captain"}, {NEC, "Ruler"}, {AEL, "Farseer"}, {TYR, "Hive Tyrant"}, {AM, "Vindicare Assassin"}};
  for (auto& x : e) { Campo c(2, x.f, x.f == SM ? NEC : SM); c.presidio(); const int u = c.metti(0, x.u, "B2"); c.carta(0, "mazzo", x.u, 2); colpito(c, 0, u); OK(!c.g.on(0, u)); OK(c.quante(0, "riserva", x.u) == 2 && c.totale(0, "rimosse") == 0); }
}
REGOLA(elenco_stealth, "Tratti", "Stealth lo hanno solo Stealth Team, Lictor, Von Ryan’s Leapers e Vindicare Assassin; gli attacchi su una tessera li colpiscono lo stesso", "") {
  OK((conIlTratto([](const UnitInfo& q) { return q.stealth; }) == std::set<string>{"Stealth Team", "Lictor", "Von Ryan's Leapers", "Vindicare Assassin"}));
  Campo c(2, SM, TAU); c.presidio(); c.metti(0, "Tactical Marines", "B2"); c.metti(0, "Captain", "B2"); const int u = c.metti(1, "Stealth Team", "D2"); c.g.s[0].die = WRATH; c.g.s[0].upused = 0;
  OK(!esiste(c.opz(0, "Tactical (Assault)"), ATTACK, [&](const Opt& o) { return o.tu == u; })); const Opt g = cerca(c.opz(0, "Captain"), BOMB, [&](const Opt& o) { return o.tt == c.T("D2"); }); OK(c.colpo(0, g, u).u == u);
}
REGOLA(elenco_return_rotta, "Perdite", "Senza più carte: rotta per Space Marines, T’au, Chaos, Aeldari, Tyranids e Astra Militarum; Return per Orks e Drukhari; Fallen o Return per i Necrons", "") {
  for (int f : {SM, TAU, CHA, AEL, TYR, AM}) OK(F[f].rout); for (int f : {ORK, NEC, DRU}) OK(!F[f].rout);
}
REGOLA(fog_finite, "Carte e unità", "Le Fog of War di partenza sono tutte quelle che hai: con la riserva vuota non ne prendi altre", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Scouts A", "A2"); c.scoperta(0, "A2"); auto v = c.opz(0, "Scouts A");
  c.fai(0, cerca(v, SCOUT, [&](const Opt& q) { return q.np == 1 && q.path[0] == c.T("B3"); })); OK(c.segno(0, "B3") == 1); OK(c.quanteFog(0, "scarti") == 0 && c.quanteFog(0, "mano") == 0 && c.quanteFog(0, "mazzo") == 0);
}
REGOLA(dado_potenzia, "Fate Die", "La riga del dado vale solo con quel simbolo e prende il posto di quella stampata (3 dadi invece di 2); quella stampata resta usabile", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "B2"); c.g.s[0].upused = 0;
  for (int d : {STRAT, WARP, WRATH}) { c.g.s[0].die = d; std::set<std::pair<bool, int>> viste; for (auto& o : c.opz(0, "Tactical (Assault)")) if (o.k == ATTACK && o.tu == de) viste.insert({o.up, c.colpo(0, o, de).dice});
    if (d == WRATH) OK((viste == std::set<std::pair<bool, int>>{{false, 2}, {true, 3}})); else OK((viste == std::set<std::pair<bool, int>>{{false, 2}})); }
}
REGOLA(dado_eroe, "Fate Die", "L’abilità del dado di un eroe è il potenziamento del turno: dopo, nessun’altra carta è potenziata", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); c.metti(0, "Captain", "B2"); c.metti(1, "Deathmarks", "D2"); c.g.s[0].upused = 0; c.g.s[0].die = WRATH;
  OK(esiste(c.opz(0, "Tactical (Assault)"), ATTACK, [](const Opt& o) { return o.up; }));
  c.fai(0, cerca(c.opz(0, "Captain"), BOMB, [](const Opt& o) { return o.up; })); OK(c.g.s[0].upused == 1);
  auto w = c.opz(0, "Tactical (Assault)"); OK(ha(w, ATTACK)); for (auto& o : w) OK(!o.up);
}
REGOLA(bonus_attaccante, "Combattimento", "Ogni +1 dell’attaccante abbassa di 1 il numero da fare", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "B2"), de = c.metti(1, "Deathmarks", "B3"); const Opt a = cerca(c.opz(0, "Tactical (Assault)"), ATTACK, [&](const Opt& o) { return o.tu == de; });
  const int senza = c.colpo(0, a, de).tn; c.g.s[0].u[tm].pb = 1; OK(c.colpo(0, a, de).tn == senza - 1); c.g.s[0].plus1 = 1; OK(c.colpo(0, a, de).tn == senza - 2);
}
REGOLA(gettoni_iniziali, "Azioni di fazione", "All’inizio il WAAAGH! è a 1 e il Pain a 0", "") {
  Rng r(1); Game g; BOOK = true; g.setup(MAPPA(2), ORK, DRU, r); OK(g.s[0].res == 1 && g.s[1].res == 0);
}
REGOLA(favor_due, "Chaos", "Le carte nere con la riga «Its action gains 2 Favor» (Wrath) danno 2 Favor; oltre 5 il segnalino resta su 5+", "") {
  // Persona after Campo: a new Campo puts the bot back
  for (int partenza : {0, 5}) { Campo c(2, CHA, SM); Persona p(1); c.presidio(); c.g.s[0].asc |= 1u << c.metti(0, "Legionaries", "B2"); c.scoperta(0, "B2"); c.scoperta(0, "B3"); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.g.s[0].res = partenza;
    auto v = c.opz(0, "Legionaries (Assault)"); if (partenza) { c.fai(0, cerca(v, MOVE)); OK(c.g.s[0].res == 5); } else { c.fai(0, cerca(v, MOVE, [](const Opt& o) { return o.up; })); OK(c.g.s[0].res == 2); } }
}
REGOLA(torment_senza_punti, "Drukhari", "Gli attacchi fatti con un’abilità del Torment non danno Pain", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Kabalites", "B1"); const int tm = c.metti(1, "Tactical Marines", "B2"); c.carta(1, "scarti", "Tactical (Assault)", 2); c.g.s[0].res = 5;
  c.fai(0, cerca(c.opz(0, "Dracon"), BOMB, [&](const Opt& o) { return o.tor && o.tt == c.T("B2"); }), bit(1, tm)); OK(c.g.s[0].res == 0); OK(c.totale(1, "rimosse") == 1);
}
REGOLA(juice_non_colpito, "Orks", "Fighting Juice: all’inizio del tuo turno successivo ogni unità scelta perde 1 carta, anche se nessuno l’ha colpita", "") {
  Campo c(2, ORK, SM); c.presidio(); const int sb = c.metti(0, "Shoota Boyz A", "B2"); c.carta(0, "scarti", "Shoota Boyz A", 2);
  c.fai(0, cerca(c.opz(0, "Painboy"), JUICE, [&](const Opt& o) { return o.tu == sb; })); OK(c.totale(0, "rimosse") == 0); c.g.startTurn(0); OK(c.quante(0, "rimosse", "Shoota Boyz A") == 1);
}
REGOLA(fallen_per_controllo, "Necron", "Un’unità Fallen conta come in rotta: il nemico può prendere il controllo della sua tessera", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "B2"); c.scoperta(0, "B2"); c.g.s[1].mk[c.T("B2")] = 2;
  OK(!ha(c.opz(0, "Tactical (Assault)"), CONTROL)); c.g.s[1].u[de].rout = 1; OK(ha(c.opz(0, "Tactical (Assault)"), CONTROL));
}
REGOLA(low_morale_puntata, "Due mazzi", "La Low Morale puntata va negli scarti come ogni puntata, ed esce la volta dopo che la peschi", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); c.carta(0, "scarti", "Lord Commander"); c.g.s[0].bid = c.K_(0, "Low Morale"); endRound(c.g); OK(c.quante(0, "scarti", "Low Morale") == 1);
  c.g.draw(0, 1, 1); if (c.quante(0, "mano", "Lord Commander") == 0) c.g.draw(0, 1, 1); OK(c.quante(0, "riserva", "Low Morale") == 1 && c.quante(0, "mano", "Low Morale") == 0);
}
REGOLA(spawn_tre, "Tyranids", "Una brood non ha mai più di 3 pedine", "") {
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "B3"); for (int z = 0; z < 3; z++) c.metti(0, "Termagants", "B2", z); c.carta(0, "riserva", "Termagants (Assault)"); esplora_tutto(c);
  for (auto& o : c.opz(0, "Termagants (Spawn)")) if (o.k == SPAWN) { OK(o.tt < 0 && o.ct < 0); c.fai(0, o); break; } int n = 0; for (int u = 0; u < c.g.nu(0); u++) n += c.g.on(0, u) && c.g.G(0, u) == c.U(0, "Termagants"); OK(n == 3);
}
REGOLA(portale_reposition, "Drukhari", "Per la mossa di una Reposition, e solo per quella, le tessere con un Portal sono adiacenti tra loro", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Kabalites", "B2"); c.metti(1, "Tactical Marines", "B3"); c.g.s[0].portals |= (1u << c.T("B2")) | (1u << c.T("E3")); c.scoperta(0, "E3");
  auto v = c.opz(0, "Kabalites (Reposition)"); OK(esiste(v, REPO, [&](const Opt& o) { return arrivo(o) == c.T("E3"); })); OK(!arrivi(v, MOVE).count(c.T("E3")));
}
REGOLA(portale_su_nemico, "Aeldari", "Attraversando un Portal si può uscire in una tessera con un nemico, anche dentro Assault e Backstep", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Guardians A", "A2"); c.metti(1, "Tactical Marines", "E3"); const int sc = c.metti(1, "Scouts A", "E4"); c.g.s[0].portals |= (1u << c.T("A2")) | (1u << c.T("E3")); c.scoperta(0, "E3");
  int dietro = -1; for (int t = 0; t < c.g.N() && dietro < 0; t++) if (t != c.T("A2") && t != c.T("E3") && c.g.dist(c.T("A2"), t) <= c.g.dist(c.T("E3"), t) && c.g.dist(c.T("E3"), t) <= 2) dietro = t; OK(dietro >= 0);      // a Backstep may not come closer to its target
  const int ds = c.metti(1, "Devastators", SC[c.g.sc].nm[dietro].c_str());
  OK(arrivi(c.opz(0, "Guardians A (Assault)"), MOVE).count(c.T("E3")));
  OK(esiste(c.opz(0, "Guardians A (Assault)"), ASSAULT, [&](const Opt& o) { return arrivo(o) == c.T("E3") && o.tu == sc; }));
  OK(esiste(c.opz(0, "Guardians A (Backstep)"), BACKSTEP, [&](const Opt& o) { return arrivo(o) == c.T("E3") && o.tu == ds; }));
}
REGOLA(portale_nessun_altro, "Aeldari", "Nessun’altra azione passa da un Portal: né Guide, né Scout, né Charge", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Guardians A", "A2"); c.metti(0, "Howling Banshees", "A2"); c.metti(0, "Rangers A", "A2"); const int tm = c.metti(1, "Tactical Marines", "E3"); c.g.s[0].portals |= (1u << c.T("A2")) | (1u << c.T("E3")); esplora_tutto(c);
  auto g = c.opz(0, "Wayseer"); OK(ha(g, GUIDE)); OK(!arrivi(g, GUIDE).count(c.T("E3"))); auto s = c.opz(0, "Rangers A (Recon)"); OK(ha(s, SCOUT)); OK(!arrivi(s, SCOUT).count(c.T("E3")));
  OK(!esiste(c.opz(0, "Banshees (Charge)"), CHARGE, [&](const Opt& o) { return o.tu == tm; }));
}
REGOLA(portale_dalla_recluta, "Aeldari", "Chi entra in campo da un Portal è l’unità che passa in quel turno: nessun’altra può passare", "") {
  Campo c(2, AEL, SM); c.presidio(); esplora_tutto(c); c.metti(0, "Guardians A", "A2"); c.g.s[0].portals |= (1u << c.T("A2")) | (1u << c.T("E3"));
  c.fai(0, cerca(c.opz(0, "Rangers A (Recon)"), SCOUT, [&](const Opt& o) { return o.place == c.T("E3"); })); OK(c.g.s[0].gate == 1); OK(!arrivi(c.opz(0, "Guardians A (Assault)"), MOVE).count(c.T("E3")));
}
REGOLA(portale_lead, "Aeldari", "Con Lead l’unità e tutte quelle che la seguono passano insieme dal Portal", "") {
  Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Farseer", "A2"); const int g = c.metti(0, "Guardians A", "A2"); c.metti(0, "Guardians B", "A2"); c.g.s[0].portals |= (1u << c.T("A2")) | (1u << c.T("E3")); c.scoperta(0, "E3");
  c.fai(0, cerca(c.opz(0, "Farseer"), LEAD, [&](const Opt& o) { return arrivo(o) == c.T("E3") && o.mask == (1 << g); })); OK(c.dove(0, "Farseer") == c.T("E3") && c.dove(0, "Guardians A") == c.T("E3")); OK(c.g.s[0].gate == 1); OK(!arrivi(c.opz(0, "Guardians B (Assault)"), MOVE).count(c.T("E3")));
}
REGOLA(portale_farseer, "Aeldari", "Il Farseer apre e sposta Portal solo con Warp sul dado", "") {
  for (int d : {WRATH, STRAT, WARP}) { Campo c(2, AEL, SM); c.presidio(); c.metti(0, "Farseer", "B2"); c.g.s[0].die = d; c.g.s[0].upused = 0; OK(ha(c.opz(0, "Farseer"), PORTAL) == (d == WARP)); }
}
REGOLA(portale_wayseer_rotta, "Aeldari", "Il Wayseer usa la tessera di una tua unità Control: una in rotta non conta", "Un’unità in rotta conta come fuori dal tabellone: non dà nessuna abilità.") {
  Campo c(2, AEL, SM); c.presidio(); const int a = c.metti(0, "Guardians A", "B2"); c.metti(0, "Guardians B", "A2"); c.g.s[0].u[a].rout = 1; Persona p(1); std::set<int> dove; for (auto& o : c.opz(0, "Wayseer")) if (o.k == PORTAL) dove.insert(o.tt); OK((dove == std::set<int>{c.T("A2")}));
}
REGOLA(portale_area, "Tratti", "Un attacco su una tessera, e Ride Through, tirano a parte anche contro il Portal", "") {
  Campo c(2, SM, AEL); c.presidio(); c.metti(0, "Captain", "B2"); c.g.s[1].portals |= 1u << c.T("D2"); c.g.s[0].die = WRATH; c.g.s[0].upused = 0;
  const Opt b = cerca(c.opz(0, "Captain"), BOMB, [&](const Opt& o) { return o.tt == c.T("D2"); }); OK(c.colpo(0, b, GATE).u == GATE); c.fai(0, b, bit(1, GATE)); OK(!c.g.gateAt(1, c.T("D2")));
  Campo d(2, DRU, AEL); d.presidio(); d.g.s[0].die = WRATH; d.g.s[0].upused = 0; d.metti(0, "Reavers", "B2"); d.g.s[1].portals |= 1u << d.T("C4"); for (const char* t : {"B3", "C4"}) d.scoperta(0, t);
  const Opt r = cerca(d.opz(0, "Reavers"), CUT, [&](const Opt& q) { return q.np == 2 && q.path[0] == d.T("B3") && q.path[1] == d.T("C4"); }); OK(d.colpo(0, r, GATE + 1).u == GATE + 1);      // the Portal is in the second tile of the ride
}
REGOLA(order_together, "Astra Militarum", "Order: anche un attacco ordinato ha il dado di Together", "") {
  int dadi[2]; const char* dove[2] = {"B2", "F2"};      // the second counter next to the attacking one, then far from it
  for (int z = 0; z < 2; z++) { Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); const int a = c.metti(0, "Guardsmen A", "B3"); c.metti(0, "Guardsmen A", dove[z], 1); const int tm = c.metti(1, "Tactical Marines", "B4"); esplora_tutto(c);
    c.carta(0, "mano", "Guardsmen A (Assault)"); c.fai(0, cerca(c.opz(0, "Commissar A (Muster)"), ORDER)); dadi[z] = c.colpo(0, cerca(c.attesa(0), ATTACK, [&](const Opt& o) { return o.u == a && o.tu == tm; }), tm).dice; }
  OK(dadi[0] == dadi[1] + 1);
}
REGOLA(piu_uno_reposition, "Drukhari", "Il +1 del Torment vale anche per l’attacco dentro una Reposition", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Kabalites", "B1"); const int tm = c.metti(1, "Tactical Marines", "B3"); esplora_tutto(c);
  auto tn = [&]() { return c.colpo(0, cerca(c.opz(0, "Kabalites (Reposition)"), REPO, [&](const Opt& o) { return o.tu == tm; }), tm).tn; };
  const int senza = tn(); c.g.s[0].plus1 = 1; OK(tn() == senza - 1);
}
REGOLA(ascensione_uscite, "Chaos", "Ascensione: una carta già uscita dal gioco resta fuori anche come carta nera", "") {
  Campo c(2, CHA, SM); c.presidio(); const int a = c.metti(0, "Cultists A", "B2"); c.carta(0, "rimosse", "Cultists A (Conceal)"); c.g.s[0].u[a].marks = 2; const int k = c.K_(0, "Cultists A (Conceal)"); c.g.ascend(0);
  OK(c.g.cd(0, k).name == "Accursed Cultists A (Conceal)"); OK(c.quante(0, "rimosse", "Cultists A (Conceal)") == 1); for (const char* z : {"mano", "scarti", "mazzo", "riserva", "gioco"}) OK(c.quante(0, z, "Cultists A (Conceal)") == 0);
}
