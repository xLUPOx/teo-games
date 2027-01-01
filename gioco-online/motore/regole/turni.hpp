// Cards and units, setup, the round, playing a card (rulebook, in its order).
#pragma once
#include "comune.hpp"

// ---------------------------------------------------------------- what you need, cards and units
REGOLA(fog_carte, "Cosa serve", "10 carte Fog of War per giocatore (12 gli Orks, 8 i Necrons)", "") {
  for (int f = 0; f < NFAC; f++) { const Card& k = F[f].c.back(); OK(k.cat == FOGCAT); OK(k.n == (f == ORK ? 12 : f == NEC ? 8 : 10)); }
}
REGOLA(dado_d10, "Cosa serve", "Si usano dadi a dieci facce, lo 0 vale 10", "I dadi del motore danno da 1 a 10, tutti i valori con la stessa frequenza.") {
  Rng r(5); int n[11] = {0}; for (int q = 0; q < 20000; q++) { const int d = r.d10(); OK(d >= 1 && d <= 10); n[d]++; } for (int d = 1; d <= 10; d++) OK(n[d] > 1700 && n[d] < 2300);
}
REGOLA(dado_fato_facce, "Fate Die", "Il Fate Die ha tre simboli, due facce ciascuno, e si tira a inizio partita", "") {
  int n[3] = {0}; for (int s = 1; s <= 600; s++) { Rng r(s); Game g; BOOK = true; g.setup(MAPPA(2), SM, NEC, r); for (int i = 0; i < 2; i++) { OK(g.s[i].die >= 0 && g.s[i].die < 3); n[(int)g.s[i].die]++; } } for (int k = 0; k < 3; k++) OK(n[k] > 320 && n[k] < 480);
}
REGOLA(unita_una_pedina, "Carte e unità", "Un’unità è una pedina più tutte le carte con il suo nome: giocandone una, agisce quella pedina", "") {
  Campo c(2, SM, NEC); c.presidio(); const int u = c.metti(0, "Tactical Marines", "A2"); c.scoperta(0, "A2"); c.scoperta(0, "A1");
  for (const char* k : {"Tactical (Assault)", "Tactical (Pierce)", "Tactical (Inspire)"}) { auto v = c.opz(0, k); OK(cerca(v, MOVE).u == u); }
}
REGOLA(comando_senza_pedina, "Carte e unità", "Le carte comando (generali e sergenti) di norma non hanno pedina né Defense", "Hanno una pedina solo i sergenti di Tyranids e i Commissari.") {
  for (int f = 0; f < NFAC; f++) for (auto& k : F[f].c) if (k.cat == GENERAL || k.cat == SERGEANT) { const bool conPedina = (f == TYR && (k.unit == "Warriors" || k.unit == "Zoanthrope" || k.unit == "Lictor")) || (f == AM && k.unit.rfind("Commissar", 0) == 0); if (f == TYR && k.cat == GENERAL) OK(k.u < 0); else OK((k.u >= 0) == conPedina); }
}
REGOLA(squadra_lettera, "Carte e unità", "Una lettera di squadra accanto a un valore limita l’azione a quella squadra (Bolster 2A recluta solo carte della squadra A)", "") {
  Campo c(2, SM, NEC); for (const char* k : {"Tactical (Assault)", "Assault M. (Charge)", "Scouts A", "Scouts B"}) c.carta(0, "riserva", k);
  auto v = c.opz(0, "Sergeant A"); const Opt b = cerca(v, BOLSTER); OK(b.sq == A_); OK(c.g.recruitable(0, c.K_(0, "Tactical (Assault)"), BOLSTER, b.sq)); OK(c.g.recruitable(0, c.K_(0, "Scouts A"), BOLSTER, b.sq)); OK(!c.g.recruitable(0, c.K_(0, "Assault M. (Charge)"), BOLSTER, b.sq)); OK(!c.g.recruitable(0, c.K_(0, "Scouts B"), BOLSTER, b.sq));
}
REGOLA(eroe_uno, "Carte e unità", "Ogni fazione ha un eroe, che non appartiene a nessuna squadra", "") {
  for (int f = 0; f < NFAC; f++) { std::set<int> u; for (auto& k : F[f].c) if (k.cat == HERO) { OK(k.u >= 0); u.insert(k.u); OK(k.sq == 0); } OK(u.size() == 1); }
}
REGOLA(carta_una_cosa, "Carte e unità", "Una carta giocata fa una sola azione (anche l’eroe: l’abilità del dado prende il posto dell’azione stampata, non se ne aggiunge una)", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].upused = 0; c.g.s[0].die = WRATH; c.metti(0, "Captain", "A2"); for (const char* t : {"A1", "A2", "B2"}) c.scoperta(0, t); c.metti(1, "Deathmarks", "C2");
  auto v = c.opz(0, "Captain"); bool su = false, giu = false; for (auto& o : v) if (o.k != HUNKER) (o.up ? su : giu) = true; OK(su && giu);
  c.fai(0, cerca(v, LEAD)); OK(c.quante(0, "mano", "Captain") == 0); OK(c.quante(0, "gioco", "Captain") == 1);
  std::vector<Opt> w; for (int k = 0; k < c.g.nk(0); k++) if (c.g.s[0].hand[k]) c.g.options(0, k, w); OK(w.empty());
}
REGOLA(fog_nessuna_azione, "Carte e unità", "La carta Fog of War non ha azioni: si può solo puntare, con valore 1 (0 per Aeldari e Drukhari), e non si può fare Hunker down", "") {
  for (int f = 0; f < NFAC; f++) { const Card& k = F[f].c.back(); OK(k.a.empty()); OK(k.init == (f == AEL || f == DRU ? 0 : 1)); }
  Campo c(2, SM, NEC); auto v = c.opz(0, "FOG"); OK(v.empty());
}
REGOLA(fog_scout, "Carte e unità", "Si prende 1 Fog of War per ogni tessera nuova esplorata con Scout (nella pila degli scarti)", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Scouts A", "A2"); c.scoperta(0, "A2"); c.fog(0, "riserva", 5);
  auto v = c.opz(0, "Scouts A"); Opt o = cerca(v, SCOUT, [&](const Opt& q) { return q.np == 2 && q.path[0] == c.T("B3") && q.path[1] == c.T("B4"); });
  c.fai(0, o); OK(c.quanteFog(0, "scarti") == 2); OK(c.quanteFog(0, "riserva") == 3); OK(c.segno(0, "B3") == 1); OK(c.segno(0, "B4") == 1);
}
REGOLA(fog_conceal, "Carte e unità", "Si prende 1 Fog of War ogni volta che il nemico usa Conceal", "") {
  Campo c(2, SM, CHA); c.presidio(); c.metti(1, "Cultists A", "F2"); c.fog(0, "riserva", 4); c.g.init = 1;
  auto v = c.opz(1, "Cultists A (Conceal)"); c.fai(1, cerca(v, CONCEAL)); OK(c.quanteFog(0, "scarti") == 1); OK(c.quanteFog(0, "riserva") == 3);
}
REGOLA(fog_recon, "Carte e unità", "Recon toglie dal gioco 1 Fog of War della mano e pesca 1 carta", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Scouts A", "A2"); c.fog(0, "mano"); c.carta(0, "mazzo", "Lieutenant");
  auto v = c.opz(0, "Scouts A"); c.tira(0, cerca(v, RECON)); OK(c.quanteFog(0, "rimosse") == 1); OK(c.quanteFog(0, "mano") == 0); OK(c.quante(0, "mano", "Lieutenant") == 1);
  Campo d(2, SM, NEC); d.metti(0, "Scouts A", "A2"); OK(!ha(d.opz(0, "Scouts A"), RECON));
}
REGOLA(unita_di_controllo, "Carte e unità", "Le unità di controllo sono la fanteria e la fanteria d’assalto", "Lo Stealth Team e i Kroot dei T’au contano come fanteria e fanteria d’assalto.") {
  for (int f = 0; f < NFAC; f++) for (auto& u : F[f].u) OK(u.control == (u.cat == INF || u.cat == ASLT));
}
REGOLA(tiratori, "Carte e unità", "Le carte tiratore (marksman) sono della stessa unità, tirano più dadi, hanno una distanza minima e non sono mai nel mazzo iniziale", "") {
  int quanti = 0; for (int f = 0; f < NFAC; f++) for (auto& k : F[f].c) if (k.name.find("marksman") != string::npos) { quanti++; int lo = 0, x = 0; for (auto& a : k.a) if (a.k == ATTACK) lo = a.lo, x = a.x; OK(lo >= 2); OK(k.u >= 0);
      for (auto& altro : F[f].c) if (altro.u == k.u && altro.name.find("marksman") == string::npos) for (auto& a : altro.a) if (a.k == ATTACK) OK(x > a.x); for (auto& s : F[f].start) OK(s.first != k.name); }
  OK(quanti >= 4);
  for (int s = 1; s <= 40; s++) for (int f = 0; f < NFAC; f++) { Rng r(s); Game g; BOOK = true; g.setup(MAPPA(2), f, SM, r); for (int k = 0; k < g.nk(0); k++) if (g.cd(0, k).name.find("marksman") != string::npos) OK(g.s[0].deck[k] == 0); }
}
REGOLA(varianti_perdita, "Carte e unità", "Le carte con azioni diverse dividono la pedina; se la perdita può essere di più carte, sceglie il proprietario", "") {
  Campo c(2, SM, NEC); c.presidio(); const int u = c.metti(0, "Tactical Marines", "A2"); c.carta(0, "scarti", "Tactical (Assault)"); c.carta(0, "scarti", "Tactical (Grenade)");
  Persona p(1); p.r.risposta = c.K_(0, "Tactical (Grenade)"); c.g.casualty(0, u); OK(p.r.ha(CH_LOST)); OK(c.quante(0, "rimosse", "Tactical (Grenade)") == 1); OK(c.quante(0, "scarti", "Tactical (Assault)") == 1);
}
REGOLA(varianti_mazzo_iniziale, "Carte e unità", "Nel mazzo iniziale può andare qualunque variante (la sceglie il giocatore), salvo che la carta dica il contrario", "") {
  Persona p(1); Rng r(3); Game g; BOOK = true; g.setup(MAPPA(2), SM, NEC, r); OK(p.r.ha(CH_VARIANT)); for (auto& d : p.r.chieste) if (d.first == CH_VARIANT) for (int k : d.second) OK(F[SM].c[k].name.find("marksman") == string::npos);
}
REGOLA(gittata_simboli, "Carte e unità", "≤N: il bersaglio è a N tessere al massimo; ≥N: ad almeno N", "") {
  Campo c(2, SM, NEC); c.metti(0, "Scouts A", "B3"); c.metti(1, "Deathmarks", "B3"); c.metti(1, "Lychguard", "C3"); c.metti(1, "Immortals", "D3"); c.metti(1, "Wraiths", "E3");
  { auto v = c.opz(0, "Scouts A (marksman)"); std::set<int> d; for (auto& o : v) if (o.k == ATTACK) d.insert(c.g.dist(c.T("B3"), c.g.s[1].u[o.tu].t)); for (auto& a : F[SM].c[c.K_(0, "Scouts A (marksman)")].a) if (a.k == ATTACK) { OK(!d.empty()); for (int x : d) OK(x >= a.lo && x <= a.hi); OK(!d.count(0)); OK(!d.count(1)); } }
  Campo e(2, AM, SM); e.metti(0, "Kasrkin", "B3"); e.metti(1, "Tactical Marines", "B3"); e.metti(1, "Assault Marines", "E3");
  { auto v = e.opz(0, "Kasrkin (Pierce)"); for (auto& a : F[AM].c[e.K_(0, "Kasrkin (Pierce)")].a) if (a.k == PIERCE) { OK(a.hi < 9); for (auto& o : v) if (o.k == PIERCE) OK(e.g.dist(e.T("B3"), e.g.s[1].u[o.tu].t) <= a.hi); OK(esiste(v, PIERCE, [&](const Opt& o) { return o.tu == e.U(1, "Tactical Marines"); })); OK(!esiste(v, PIERCE, [&](const Opt& o) { return o.tu == e.U(1, "Assault Marines"); })); } }
}
REGOLA(dado_una_volta, "Fate Die", "Il Fate Die potenzia una sola delle carte giocate nel turno", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].upused = 0; c.g.s[0].die = WRATH; c.metti(0, "Tactical Marines", "A2"); c.metti(0, "Assault Marines", "A2"); c.metti(1, "Deathmarks", "A2"); c.scoperta(0, "A2");
  auto v = c.opz(0, "Sergeant B"); Opt o; bool trovata = false; for (auto& q : v) if (q.up) o = q, trovata = true;
  if (!trovata) { auto w = c.opz(0, "Tactical (Assault)"); o = cerca(w, ATTACK, [](const Opt& q) { return q.up; }); }
  c.fai(0, o); OK(c.g.s[0].upused == 1); for (int k = 0; k < c.g.nk(0); k++) { std::vector<Opt> w; if (c.g.s[0].hand[k] || F[SM].c[k].cat != FOGCAT) { c.g.s[0].hand[k] = 1; if (!c.g.s[0].np) c.g.options(0, k, w); c.g.s[0].hand[k] = 0; } for (auto& q : w) OK(!q.up); }
}

// ---------------------------------------------------------------- setup
REGOLA(preparazione_marcatori, "Preparazione", "I marcatori di controllo (lato esplorato) vanno sulle tessere date dallo scenario; quelle già controllate partono controllate", "Le tessere di ogni scenario sono confrontate con lo scenario book anche da strumenti/estrai_mappe.mjs.") {
  for (int m : V2) { Rng r(1); Game g; BOOK = true; g.setup(m, SM, NEC, r); for (int i = 0; i < 2; i++) for (int t = 0; t < g.N(); t++) { const bool ct = (SC[m].ct[i] >> t) & 1, sc = (SC[m].sc[i] >> t) & 1; OK(g.s[i].mk[t] == (ct ? 2 : sc ? 1 : 0)); } }
}
struct Riga { const char* nome; int d, s; };
static const std::vector<std::pair<int, std::vector<Riga>>>& tabelleDS() {      // the tables "Decks and supply" at the end of the scenario book
  static const std::vector<std::pair<int, std::vector<Riga>>> t = {
    {SM, {{"Captain",0,1},{"Lieutenant",1,0},{"Sergeant A",1,0},{"Sergeant B",1,0},{"Tactical Marines",1,5},{"Assault Marines",1,5},{"Scouts A",1,2},{"Scouts B",1,2},{"Devastators",0,3},{"Dreadnought",0,3},{"Terminators",0,3},{"FOG",2,8}}},
    {ORK, {{"Warboss",0,4},{"Big Boss",1,1},{"Nob A",1,0},{"Nob B",1,0},{"Painboy",0,2},{"Shoota Boyz A",1,5},{"Shoota Boyz B",0,6},{"Stormboyz A",0,6},{"Stormboyz B",1,5},{"Kommandos A",1,5},{"Kommandos B",1,5},{"Lootas A",0,4},{"Lootas B",0,4},{"Weirdboy",0,4},{"FOG",2,10}}},
    {TYR, {{"Hive Mind",1,0},{"Hive Tyrant",0,1},{"Warriors",1,2},{"Zoanthrope",1,2},{"Lictor",0,3},{"Termagants",3,9},{"Hormagaunts",3,9},{"Von Ryan's Leapers",2,6},{"Hive Guard",0,5},{"Carnifex",0,4},{"FOG",2,8}}},
    {AEL, {{"Farseer",0,1},{"Autarch",1,0},{"Wayseer",1,0},{"Warlock A",1,0},{"Warlock B",1,0},{"Exarch",0,1},{"Guardians A",1,6},{"Guardians B",1,6},{"Howling Banshees",0,6},{"Rangers A",1,2},{"Rangers B",1,2},{"Dark Reapers",0,5},{"Warp Spiders",0,5},{"War Walkers",0,5},{"FOG",2,8}}},
    {CHA, {{"Exalted",0,2},{"Chaos Lord",1,0},{"Dark Apostle",0,1},{"Champion A",1,0},{"Champion B",1,0},{"Legionaries",1,5},{"Berzerkers",1,4},{"Cultists A",1,4},{"Cultists B",1,4},{"Havocs",0,3},{"Helbrute",0,3},{"FOG",2,8}}},
    {NEC, {{"Ruler",0,1},{"Overlord",1,0},{"Cryptek",2,0},{"Deathmarks",2,2},{"Lychguard",0,4},{"Wraiths",2,3},{"Immortals",0,3},{"Flayed Ones",0,3},{"FOG",2,6}}},
    {AM, {{"Lord Commander",1,0},{"Vindicare Assassin",0,1},{"Commissar A",1,1},{"Commissar B",1,1},{"Kasrkin Sergeant",0,2},{"Primaris Psyker",0,1},{"Guardsmen A",2,6},{"Guardsmen B",2,6},{"Kasrkin",0,5},{"Ogryns",0,3},{"Sentinels",2,4},{"Heavy Weapons",0,4},{"FOG",2,8}}},
    {DRU, {{"Archon",0,2},{"Dracon",1,0},{"Sybarite",1,0},{"Hekatrix",1,0},{"Haemonculus",0,1},{"Succubus",0,1},{"Kabalites",1,5},{"Wyches",1,5},{"Mandrakes A",1,2},{"Mandrakes B",1,2},{"Scourges",0,4},{"Reavers",0,3},{"FOG",2,8}}},
    {TAU, {{"Commander",0,2},{"Ethereal",1,0},{"Fireblade A",1,0},{"Fireblade B",1,0},{"Kroot Shaper",0,1},{"Fire Warriors A",1,4},{"Fire Warriors B",1,4},{"Kroot",0,6},{"Stealth Team",0,3},{"Pathfinders A",1,2},{"Pathfinders B",1,2},{"Broadsides",0,3},{"Crisis Battlesuits",0,3},{"FOG",2,8}}},
  };
  return t;
}
static bool nellaRiga(int f, const Card& k, const char* riga) { const string r = riga; if (r == "FOG") return k.cat == FOGCAT; if (k.u >= 0) return F[f].u[k.u].name == r; return k.name == r || k.name.rfind(r + " (", 0) == 0; }
REGOLA(mazzo_e_riserva, "Preparazione", "Le carte D della tabella dello scenario formano il mazzo iniziale, le S la riserva (tabelle «Decks and supply»)", "Confrontate per tutte le 9 fazioni con uno scenario di sola baseline.") {
  for (auto& [f, righe] : tabelleDS()) for (int s = 1; s <= 8; s++) { Rng r(s); Game g; BOOK = true; g.setup(MAPPA(2), f, f, r); std::set<int> viste;
      for (auto& q : righe) { int d = 0, sup = 0; for (int k = 0; k < g.nk(0); k++) if (nellaRiga(f, F[f].c[k], q.nome)) d += g.s[0].deck[k], sup += g.s[0].supply[k], viste.insert(k); OK(d == q.d); OK(sup == q.s); if (d != q.d || sup != q.s) fprintf(stderr, "  %s %s: D%d S%d\n", FNAME[f], q.nome, d, sup); }
      for (int k = 0; k < g.nk(0); k++) if (!viste.count(k)) OK(F[f].c[k].cat == LOWM); }
}
REGOLA(pedine_iniziali, "Preparazione", "Ogni unità del mazzo iniziale ha la pedina sulla mappa (sulla tessera d’ingresso, o dove la segna lo scenario); le altre restano fuori", "Le posizioni di partenza di ogni scenario sono confrontate anche da strumenti/estrai_mappe.mjs.") {
  for (int f = 0; f < NFAC; f++) { Rng r(2); Game g; BOOK = true; g.setup(MAPPA(2), f, SM, r); for (int u = 0; u < g.nu(0); u++) { bool nelMazzo = false; for (int k = 0; k < g.nk(0); k++) nelMazzo |= g.cd(0, k).u == u && g.s[0].deck[k]; OK(g.on(0, u) == nelMazzo); if (g.on(0, u)) OK(g.s[0].u[u].t == g.dep(0, 0) || g.s[0].u[u].t == g.dep(0, 1)); } }
}
REGOLA(iniziativa_iniziale, "Preparazione", "Il segnalino iniziativa parte dal giocatore che lo scenario indica (a caso se dice Random)", "") {
  const int chi[16] = {0, -1, -1, 0, 1, 0, -1, 0, -1, 0, 1, -1, -1, -1, -1, 1};      // scenario number -> Player 1 (0), Player 2 (1), random (-1), as the book marks it
  for (int n = 1; n <= 15; n++) { int visti[2] = {0, 0}; for (int s = 1; s <= 60; s++) { Rng r(s); Game g; BOOK = true; g.setup(MAPPA(n), SM, NEC, r); visti[(int)g.init]++; } if (chi[n] < 0) OK(visti[0] > 10 && visti[1] > 10); else OK(visti[chi[n]] == 60); }
}
REGOLA(adiacenza, "Tessere", "Due tessere sono adiacenti solo se hanno un lato in comune", "Controllato su tutte le tessere dei 15 scenari con la loro posizione in colonne sfalsate.") {
  for (int m : V2) { const Scen& q = SC[m]; for (int a = 0; a < q.n; a++) for (int b = 0; b < q.n; b++) { if (a == b) continue; const bool lato = (q.line[a] == q.line[b] && std::abs(q.pos[a] - q.pos[b]) == 2) || (std::abs(q.line[a] - q.line[b]) == 1 && std::abs(q.pos[a] - q.pos[b]) == 1);
        const bool x = ((q.xx >> a) & 1) || ((q.xx >> b) & 1); bool ad = false; for (int z = 0; z < q.na[a]; z++) ad |= q.ad[a][z] == b; OK(ad == (lato && !x)); } }
}
REGOLA(copertura_valori, "Tessere", "Ogni tessera ha un valore di Cover da 0 a 3", "") { for (int m : V2) for (int t = 0; t < SC[m].n; t++) OK(SC[m].cover[t] >= 0 && SC[m].cover[t] <= 3); }
REGOLA(limite_tessera, "Tessere", "Al massimo 5 pedine di una fazione in una tessera (quelle nemiche non contano)", "") {
  Campo c(2, SM, ORK); c.presidio(); for (const char* u : {"Tactical Marines", "Scouts A", "Scouts B", "Devastators", "Dreadnought"}) c.metti(0, u, "B3"); c.metti(0, "Assault Marines", "B2"); c.scoperta(0, "B3"); c.scoperta(0, "B2");
  OK(!arrivi(c.opz(0, "Assault M. (Assault)"), MOVE).count(c.T("B3")));
  c.metti(1, "Shoota Boyz A", "C3"); for (const char* u : {"Shoota Boyz B", "Stormboyz A", "Stormboyz B", "Kommandos A"}) c.metti(1, u, "C3"); c.scoperta(0, "C3");      // five enemy counters there
  c.metti(0, "Captain", "B2"); auto w = c.opz(0, "Captain"); OK(arrivi(w, LEAD).count(c.T("C3"))); OK(!arrivi(w, LEAD).count(c.T("B3")));
}
REGOLA(tessera_piena_attraversata, "Tessere", "Una pedina non può fermarsi in una tessera piena, ma può attraversarla", "") {
  Campo c(2, SM, NEC); c.presidio(); for (const char* u : {"Tactical Marines", "Scouts A", "Scouts B", "Devastators", "Dreadnought"}) c.metti(0, u, "B3"); c.metti(0, "Assault Marines", "A2"); for (const char* t : {"A2", "B3", "C3"}) c.scoperta(0, t);
  auto v = c.opz(0, "Assault M. (Assault)"); OK(!arrivi(v, MOVE).count(c.T("B3"))); OK(esiste(v, MOVE, [&](const Opt& o) { return o.np == 2 && o.path[0] == c.T("B3") && o.path[1] == c.T("C3"); }));
}
REGOLA(tessera_piena_mina, "Tessere", "Se una mina colpisce sul lato che entra in una tessera piena o ne esce, la pedina torna all’ultima tessera prima di quella", "") {
  Campo c(2, ORK, NEC); c.presidio(); for (const char* u : {"Shoota Boyz A", "Shoota Boyz B", "Kommandos A", "Kommandos B", "Lootas A"}) c.metti(0, u, "B3"); const int u = c.metti(0, "Stormboyz A", "A2"); for (const char* t : {"A2", "B3", "C3"}) c.scoperta(0, t);
  c.carta(0, "mazzo", "Stormboyz A"); c.mina(1, "B3", "C3"); auto v = c.opz(0, "Stormboyz A (Attack)"); const Opt o = cerca(v, MOVE, [&](const Opt& q) { return q.np == 2 && q.path[0] == c.T("B3") && q.path[1] == c.T("C3"); }); c.fai(0, o);
  OK(c.g.s[0].u[u].t == c.T("A2"));
}

// ---------------------------------------------------------------- open information
REGOLA(informazioni_aperte, "Informazioni aperte", "Scarti e riserve di entrambi si possono guardare; l’ordine dei mazzi e le carte in mano restano nascosti", "Il gioco nasconde anche la composizione del mazzo avversario: per differenza rivelerebbe la sua mano (vedi DOMANDE.md).") {
  nuova(7, 1, SM, NEC, 0, MAZZI.c_str(), ""); OK(P.fase == PUNTATA); const string s = stato(1, -1);
  const size_t a = s.find("\"lati\":["), b = s.find("\"fazione\"", s.find("\"fazione\"", a) + 1); const string l0 = s.substr(a, b - a);
  OK(l0.find("\"mano\":null") != string::npos); OK(l0.find("\"mazzo\":null") != string::npos); OK(l0.find("\"scarti\":[") != string::npos); OK(l0.find("\"riserva\":[") != string::npos);
}

// ---------------------------------------------------------------- the round
REGOLA(pescata, "Il round", "Ogni giocatore pesca 4 carte; Tyranids e Astra Militarum ne pescano 3 da un mazzo e 1 dall’altro", "") {
  for (int f = 0; f < NFAC; f++) { Rng r(4); Game g; BOOK = true; g.setup(MAPPA(2), f, SM, r); g.drawHand(0); OK(Game::total(g.s[0].hand, g.nk(0)) == 4); if (f == TYR || f == AM) { int cmd = 0; for (int k = 0; k < g.nk(0); k++) if (g.cd(0, k).dk) cmd += g.s[0].hand[k]; OK(cmd == 1); } }
}
REGOLA(mazzo_finito, "Il round", "Se il mazzo è vuoto, si rimescola la pila degli scarti", "") {
  Campo c(2, SM, NEC); c.carta(0, "scarti", "Lieutenant"); c.carta(0, "scarti", "Sergeant A"); c.g.draw(0, 2); OK(c.totale(0, "mano") == 2); OK(c.totale(0, "scarti") == 0);
}
static void puntate(Campo& c, const char* a, const char* b) { P = Partita(); P.g = c.g; P.g.rng = &c.r; P.fase = PUNTATA; P.puntate[0] = c.K_(0, a); P.puntate[1] = c.K_(1, b); P.g.s[0].hand[P.puntate[0]] = 1; P.g.s[1].hand[P.puntate[1]] = 1; CHOOSE = nullptr; HUMAN = 0; MANCANTI.clear(); rivela(); }
REGOLA(puntata_iniziativa, "Il round", "Si punta di nascosto e si rivela insieme: prende il segnalino l’iniziativa più alta; in parità resta dov’è", "") {
  { Campo c(2, SM, NEC); c.presidio(); c.g.init = 0; puntate(c, "Lieutenant", "Deathmarks"); OK(P.g.init == 0); puntate(c, "Scouts A", "Overlord"); OK(P.g.init == 1); }
  { Campo c(2, SM, NEC); c.presidio(); c.g.init = 1; puntate(c, "Devastators", "Deathmarks"); OK(P.g.init == 1); c.g.init = 0; puntate(c, "Devastators", "Deathmarks"); OK(P.g.init == 0); }
  nuova(9, 1, SM, NEC, 0, MAZZI.c_str(), ""); OK(P.fase == PUNTATA); int k = 0; while (k < P.g.nk(0) && !P.g.s[0].hand[k]) k++; scegli(0, ("p " + std::to_string(k)).c_str(), ""); const string s = stato(1, -1); OK(s.find("\"puntata\":-2") != string::npos);      // the other side only knows that a card is down
}
REGOLA(primo_turno, "Il round", "Chi ha l’iniziativa gioca per primo, una carta alla volta, e può fermarsi quando vuole; poi gioca l’altro", "") {
  nuova(11, 1, SM, NEC, 0, MAZZI.c_str(), ""); OK(P.fase == PUNTATA); for (int i = 0; i < 2; i++) { int k = 0; while (k < P.g.nk(i) && !P.g.s[i].hand[k]) k++; scegli(i, ("p " + std::to_string(k)).c_str(), ""); }
  OK(P.fase == TURNO); const int primo = P.tocca; OK(primo == P.g.init); OK(string(opzioni(primo)).find("\"puoFinire\":true") != string::npos); OK(string(scegli(1 - primo, "f", "")).find("\"ok\":false") != string::npos);
  scegli(primo, "f", ""); OK(P.fase == TURNO && P.tocca == 1 - primo);
}
REGOLA(carte_puntate, "Il round", "Le carte puntate non fanno altro e vanno negli scarti a fine round", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].bid = c.K_(0, "Lieutenant"); c.g.s[1].bid = c.K_(1, "Overlord"); endRound(c.g); OK(c.g.s[0].bid == -1); OK(c.quante(0, "scarti", "Lieutenant") == 1); OK(c.quante(1, "scarti", "Overlord") == 1);
}
REGOLA(dadi_ritirati, "Il round", "Se il segnalino iniziativa cambia mano, tutti e due ritirano il Fate Die (e il segnalino Oath of Moment si toglie)", "") {
  int cambiati = 0; for (int s = 1; s <= 40; s++) { Campo c(2, SM, NEC, s); c.presidio(); c.g.init = 1; c.g.s[0].die = 0; c.g.s[1].die = 0; c.g.s[0].oath = 1; c.g.s[0].oathb = 1; puntate(c, "Lieutenant", "Deathmarks"); OK(P.g.init == 0); OK(P.g.s[0].oath == -1); cambiati += P.g.s[0].die != 0 || P.g.s[1].die != 0; }
  OK(cambiati > 25);
  Campo c(2, SM, NEC); c.presidio(); c.g.init = 0; c.g.s[0].die = 2; c.g.s[1].die = 1; c.g.s[0].oath = 1; puntate(c, "Lieutenant", "Deathmarks"); OK(P.g.s[0].die == 2 && P.g.s[1].die == 1); OK(P.g.s[0].oath == 1);
}
REGOLA(fine_turno_scarti, "Il round", "A fine turno le carte giocate e quelle rimaste in mano vanno negli scarti", "") {
  Campo c(2, SM, NEC); c.presidio(); c.carta(0, "gioco", "Lieutenant"); c.carta(0, "mano", "Sergeant A"); c.g.endTurn(0); OK(c.totale(0, "gioco") == 0 && c.totale(0, "mano") == 0); OK(c.quante(0, "scarti", "Lieutenant") == 1 && c.quante(0, "scarti", "Sergeant A") == 1);
}
REGOLA(mazzo_finito_nel_turno, "Il round", "Se il mazzo finisce durante il turno si rimescolano solo gli scarti: le carte giocate e quella puntata restano fuori", "") {
  Campo c(2, SM, NEC); c.carta(0, "scarti", "Lieutenant"); c.carta(0, "gioco", "Sergeant A"); c.g.s[0].bid = c.K_(0, "Sergeant B"); c.g.draw(0, 3); OK(c.quante(0, "mano", "Lieutenant") == 1); OK(c.totale(0, "mano") == 1); OK(c.quante(0, "gioco", "Sergeant A") == 1); OK(c.g.s[0].bid >= 0);
}

// ---------------------------------------------------------------- playing a card
REGOLA(rialzare, "Giocare una carta", "Se l’unità è soppressa, la carta può solo rialzarla (oltre all’Hunker down)", "") {
  Campo c(2, SM, NEC); c.presidio(); const int u = c.metti(0, "Tactical Marines", "A2"); c.g.s[0].u[u].sup = 1; c.metti(1, "Deathmarks", "A2");
  auto v = c.opz(0, "Tactical (Assault)"); for (auto& o : v) OK(o.k == READYSELF || o.k == HUNKER); c.fai(0, cerca(v, READYSELF)); OK(!c.g.s[0].u[u].sup); OK(c.g.s[0].u[u].t == c.T("A2"));
}
REGOLA(hunker_down, "Giocare una carta", "Hunker down: la carta torna nella riserva (così si sfoltisce il mazzo)", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "A2"); auto v = c.opz(0, "Tactical (Assault)"); c.fai(0, cerca(v, HUNKER)); OK(c.quante(0, "riserva", "Tactical (Assault)") == 1); OK(c.quante(0, "gioco", "Tactical (Assault)") == 0); OK(c.quante(0, "mano", "Tactical (Assault)") == 0);
}
REGOLA(entrata, "Giocare una carta", "Se l’unità non ha la pedina sulla mappa, prima entra dove entrano le reclute della fazione, poi fa l’azione; reclutare non mette la pedina", "") {
  Campo c(2, SM, NEC); c.presidio(); c.carta(0, "riserva", "Devastators"); c.metti(0, "Scouts A", "B3");
  auto b = c.opz(0, "Lieutenant"); c.fai(0, cerca(b, BOLSTER)); const int8_t pk[1] = {(int8_t)c.K_(0, "Devastators")};
  Campo d(2, SM, NEC); d.presidio(); d.carta(0, "riserva", "Devastators"); auto e = d.opz(0, "Lieutenant"); d.g.apply(0, cerca(e, BOLSTER), nullptr, pk, 1); OK(d.quante(0, "scarti", "Devastators") == 1); OK(!d.g.on(0, d.U(0, "Devastators")));
  d.scoperta(0, "A2"); d.scoperta(0, "A1"); auto v = d.opz(0, "Devastators"); OK(posti(v).count(d.T("A2"))); const Opt m = cerca(v, MOVE, [&](const Opt& q) { return q.place == d.T("A2"); }); d.fai(0, m); OK(d.g.s[0].u[d.U(0, "Devastators")].t == m.path[m.np - 1]);
}
REGOLA(entrata_non_su_obiettivo, "Giocare una carta", "Fuori dalla tessera di schieramento non si entra su un obiettivo, a meno che lì ci sia già una propria pedina", "") {
  Campo c(2, DRU, SM); c.presidio(); c.g.s[0].portals = 1u << c.T("B1") | 1u << c.T("B2"); std::set<int> s = posti(c.opz(0, "Scourges")); OK(s.count(c.T("B2"))); OK(!s.count(c.T("B1"))); OK(s.count(c.T("A2")));
  c.metti(0, "Kabalites", "B1"); OK(posti(c.opz(0, "Scourges")).count(c.T("B1")));
}
REGOLA(entrata_non_con_rotte, "Giocare una carta", "Un’unità in rotta o Fallen non fa entrare le reclute nella sua tessera", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "C2"); OK(posti(c.opz(0, "Devastators")).count(c.T("C2"))); c.g.s[0].u[tm].rout = 1; OK(!posti(c.opz(0, "Devastators")).count(c.T("C2"))); OK(posti(c.opz(0, "Devastators")).count(c.T("A2")));
}
