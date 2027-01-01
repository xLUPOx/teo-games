// The bridge between the online game and the engine: one game at a time in each copy of the module.
// Built to WebAssembly by compila.sh (the server and the browser load the same file) and natively for the tests.
// The round goes exactly as in playRound (bots.hpp), cut into steps: a step that needs a choice of a person changes nothing,
// returns the question, and is run again from the start with the answer.
// Unofficial pitch prototype. Warhammer 40,000 and all faction and unit names are trademarks of Games Workshop Ltd.
// Undaunted is a trademark of Osprey Games. No affiliation or endorsement is implied. No text or image of theirs is used.
#include "mappe_e_mazzi.hpp"
#include <cstdlib>
#include <deque>
#include <functional>

#ifdef __wasm__
#define EXPORT(n) extern "C" __attribute__((export_name(n)))
#else
#define EXPORT(n) extern "C"
#endif

// ---------------------------------------------------------------- JSON
struct Js {
  string s;
  void c() { if (!s.empty()) { char b = s.back(); if (b != '{' && b != '[' && b != ':') s += ','; } }
  Js& obj() { c(); s += '{'; return *this; }
  Js& end() { s += '}'; return *this; }
  Js& arr() { c(); s += '['; return *this; }
  Js& enda() { s += ']'; return *this; }
  Js& k(const char* n) { c(); s += '"'; s += n; s += "\":"; return *this; }
  Js& n(long long x) { c(); s += std::to_string(x); return *this; }
  Js& d(double x) { c(); char b[32]; snprintf(b, sizeof b, "%.4f", x); s += b; return *this; }
  Js& b(bool x) { c(); s += x ? "true" : "false"; return *this; }
  Js& z() { c(); s += "null"; return *this; }
  Js& t(const string& x) { c(); s += '"'; for (char ch : x) { if (ch == '"' || ch == '\\') s += '\\', s += ch; else if ((unsigned char)ch < 32) { char b[8]; snprintf(b, sizeof b, "\\u%04x", ch); s += b; } else s += ch; } s += '"'; return *this; }
  template <class V> Js& list(const V& v) { arr(); for (auto x : v) n(x); return enda(); }
};
static string OUT;
static const char* give(const Js& j) { OUT = j.s; return OUT.c_str(); }
static const char* give_error(const string& why) { Js j; j.obj().k("ok").b(false).k("errore").t(why).end(); return give(j); }

// ---------------------------------------------------------------- the game
enum Fase { PREPARAZIONE, PUNTATA, TURNO, FINE };
static const char* FASI[] = {"preparazione", "puntata", "turno", "fine"};
struct Partita {
  Game g; Rng rng; Log log;
  int seme = 0, mappa = 0, sc = 0, f[2] = {0, 0}; unsigned umani = 0;
  int fase = PREPARAZIONE, tocca = 0, z = 0, passi = 0;      // z: 0 first turn of the round, 1 second; passi: moves of this turn
  int puntate[2] = {-2, -2};                                  // -2 not chosen yet, -1 no card in hand
};
static Partita P;
static Player* BOT[2] = {nullptr, nullptr};

struct Domanda { int chi, tipo, ctx, copie, predef; vector<int> opzioni; size_t eventi; };
static vector<string> EVENTI;
static vector<Game> ISTANTANEE;      // the board at each roll of the dice, before its consequences
static vector<Domanda> MANCANTI;
static Game PRIMA_DELLA_DOMANDA;
static string ULTIMA_NOTA;
static bool FINE_ROUND = false;
static bool ANNULLABILE = false;      // the last step showed nothing new: same turn, no dice, no card drawn or shuffled

struct Scelte : Chooser {
  std::deque<int> coda; std::map<long, int> chiavi; bool preparazione = false;
  int choose(int player, int kind, const int* opts, int n, int def, int ctx, int copies) override {
    if (n < 2 && copies < 2) return n ? opts[0] : def;
    auto ok = [&](int v) { for (int q = 0; q < n; q++) if (opts[q] == v) return true; return false; };
    Domanda d{player, kind, ctx, copies, def, vector<int>(opts, opts + n), EVENTI.size()};
    if (preparazione) { auto it = chiavi.find(player * 1000000L + kind * 100000L + ctx); if (it != chiavi.end() && ok(it->second)) return it->second; MANCANTI.push_back(d); return def; }
    if (!MANCANTI.empty()) return def;      // what happens after the question is thrown away
    if (!coda.empty()) { const int v = coda.front(); coda.pop_front(); if (ok(v)) return v; }
    MANCANTI.push_back(d); PRIMA_DELLA_DOMANDA = P.g; return def; } };
static Scelte SCELTE;

struct Occhio : Viewer {
  void noted(int i, const string& x, double v) override { if (!MANCANTI.empty()) return; ULTIMA_NOTA = x; Js j; j.obj().k("t").t("nota").k("lato").n(i).k("x").t(x).k("v").d(v).end(); EVENTI.push_back(j.s); }
  void lost(int side, int u, int card, int zone) override { if (!MANCANTI.empty()) return; Js j; j.obj().k("t").t("persa").k("lato").n(side).k("u").n(u).k("carta").n(card).k("zona").n(zone).end(); EVENTI.push_back(j.s); }
  void dice(int side, int u, int t, int n, const int8_t* v, bool h) override { if (!MANCANTI.empty()) return; ISTANTANEE.push_back(P.g);
    const char* what = ULTIMA_NOTA == "mines crossed" ? "mina" : ULTIMA_NOTA == "Overwatch shots" ? "overwatch" : FINE_ROUND ? "bombardamento" : "attacco";
    Js j; j.obj().k("t").t("dado").k("chi").n(FINE_ROUND ? 1 : P.tocca).k("lato").n(side).k("u").n(u).k("serve").n(t).k("dadi").n(n).k("p").d(Game::pHit(t, n)).k("cosa").t(what).k("valori").arr(); for (int q = 0; q < n; q++) j.n(v[q]); j.enda().k("colpito").b(h).k("istantanea").n((long long)ISTANTANEE.size() - 1).end(); EVENTI.push_back(j.s); ULTIMA_NOTA.clear(); } };
static Occhio OCCHIO;

static void evento(const Js& j) { if (MANCANTI.empty()) EVENTI.push_back(j.s); }
static void ev_fine() { Js j; j.obj().k("t").t("fine").k("vincitore").n(P.g.winner).k("motivo").n(P.g.reason).end(); evento(j); }
static void finita() { P.fase = FINE; if (P.g.winner < 0) P.g.reason = 5; ev_fine(); }

static void iniziaTurno(int i) { P.tocca = i; P.passi = 0; P.g.startTurn(i); if (P.g.winner >= 0) { P.g.roundEnd(); finita(); return; } P.fase = TURNO; Js j; j.obj().k("t").t("turno").k("lato").n(i).end(); evento(j); }

// the bids are in: playRound from the reveal to the first turn
static void rivela() { Game& g = P.g; int v[2]; for (int i = 0; i < 2; i++) { const int lm = g.fa(i).lm; const bool low = lm >= 0 && g.s[i].hand[lm]; if (low) g.note(i, "Low Morale bid"); v[i] = P.puntate[i] < 0 ? -1 : g.cd(i, P.puntate[i]).init; }
  const int nw = v[0] == v[1] ? g.init : v[1] > v[0];
  for (int i = 0; i < 2; i++) if (P.puntate[i] >= 0) { const int b = P.puntate[i]; g.s[i].hand[b]--; g.s[i].bid = b; g.note(i, "bid|" + g.cd(i, b).name); }
  g.note(nw, "initiative"); const bool cambio = nw != g.init; if (cambio) for (int i = 0; i < 2; i++) { g.s[i].die = g.rng->below(3); g.s[i].oath = -1; g.s[i].oathb = 0; } g.init = nw;
  Js j; j.obj().k("t").t("rivela").k("puntate").arr().n(P.puntate[0]).n(P.puntate[1]).enda().k("iniziativa").n(nw).k("cambio").b(cambio).k("dadi").arr().n(g.s[0].die).n(g.s[1].die).enda().end(); evento(j);
  P.puntate[0] = P.puntate[1] = -2; P.z = 0; iniziaTurno(nw); }

static void inizioRound() { Game& g = P.g; g.round++; for (int i = 0; i < 2; i++) g.drawHand(i); P.fase = PUNTATA; P.puntate[0] = P.puntate[1] = -2;
  for (int i = 0; i < 2; i++) { const int lm = g.fa(i).lm; if (!(lm >= 0 && g.s[i].hand[lm]) && !Game::total(g.s[i].hand, g.nk(i))) P.puntate[i] = -1; }
  Js j; j.obj().k("t").t("round").k("n").n(g.round).end(); evento(j);
  if (P.puntate[0] != -2 && P.puntate[1] != -2) rivela(); }

static void fineTurno() { Game& g = P.g; const int i = P.tocca; double pl = 0; for (int k = 0; k < g.nk(i); k++) pl += g.s[i].play[k]; g.note(i, "cards played", pl); if (g.log) { auto& m = g.log->c[string(i ? "1|" : "0|") + "most cards in a turn"]; m = std::max(m, pl); }
  g.endTurn(i); { Js j; j.obj().k("t").t("fine-turno").k("lato").n(i).end(); evento(j); }
  if (g.winner < 0 && P.z == 0) { P.z = 1; iniziaTurno(1 - i); return; }
  FINE_ROUND = true; endRound(g); FINE_ROUND = false;
  if (g.winner < 0 && g.round < RULES.max_rounds) inizioRound(); else finita(); }

// runs one step; if a person has to choose something first, the game stays as it was
template <class Fn> static bool passo(Fn fn) {
  const Partita prima = P; EVENTI.clear(); ISTANTANEE.clear(); MANCANTI.clear(); ULTIMA_NOTA.clear(); FINE_ROUND = false;
  CHOOSE = &SCELTE; VIEW = &OCCHIO; HUMAN = P.umani; P.g.log = &P.log; P.g.rng = &P.rng;
  fn();
  CHOOSE = nullptr; VIEW = nullptr; HUMAN = 0; FINE_ROUND = false;
  if (!MANCANTI.empty()) { P = prima; ANNULLABILE = false; return false; }
  ANNULLABILE = prima.fase == TURNO && P.fase == TURNO && prima.tocca == P.tocca && prima.z == P.z && prima.g.round == P.g.round && prima.rng.s == P.rng.s && ISTANTANEE.empty();
  return true; }

// ---------------------------------------------------------------- options
static vector<Opt> lista(int i) { vector<Opt> v; const Game& g = P.g; if (g.s[i].np) g.pendOptions(i, v); else for (int k = 0; k < g.nk(i); k++) if (g.s[i].hand[k]) g.options(i, k, v); return v; }

static string grezza(const Opt& o, const int8_t* pk, int n) {
  const int v[] = {o.k, o.card, o.u, o.place, o.x, o.lo, o.hi, o.sq, o.tu, o.tt, o.ct, o.np, o.k2, o.x2, o.rem, o.cost, o.src, o.path[0], o.path[1], o.path[2], o.mask, o.up, o.tor, o.pend, o.port, o.mv, o.extra, o.row, o.mvfrom, o.mvx, o.mvf};
  string s = "o "; for (size_t q = 0; q < sizeof v / sizeof *v; q++) { if (q) s += ','; s += std::to_string(v[q]); }
  if (n) { s += " r:"; for (int q = 0; q < n; q++) { if (q) s += ','; s += std::to_string(pk[q]); } }
  return s; }
static vector<int> numeri(const string& s) { vector<int> v; size_t a = 0; while (a < s.size()) { size_t b = s.find(',', a); if (b == string::npos) b = s.size(); if (b > a) v.push_back(atoi(s.substr(a, b - a).c_str())); a = b + 1; } return v; }
static bool daGrezza(const string& campi, Opt& o) { const vector<int> v = numeri(campi); if (v.size() != 31) return false; size_t q = 0; auto nx = [&] { return v[q++]; };
  o.k = nx(); o.card = nx(); o.u = nx(); o.place = nx(); o.x = nx(); o.lo = nx(); o.hi = nx(); o.sq = nx(); o.tu = nx(); o.tt = nx(); o.ct = nx(); o.np = nx(); o.k2 = nx(); o.x2 = nx(); o.rem = nx(); o.cost = nx(); o.src = nx(); o.path[0] = nx(); o.path[1] = nx(); o.path[2] = nx(); o.mask = nx(); o.up = nx(); o.tor = nx(); o.pend = nx(); o.port = nx(); o.mv = nx(); o.extra = nx(); o.row = nx(); o.mvfrom = nx(); o.mvx = nx(); o.mvf = nx(); return true; }

// who moves in a movement option
static int chiMuove(const Opt& o) { return o.k == GUIDE || o.k == TELEPORT ? o.tu : o.u; }
struct Via { int8_t p[3]; int n; string segno; bool mine, watch, portale; };
// the other ways to the same tile under the same rules that cross different things: mines, Overwatch, Portals
static vector<Via> vie(int i, const Opt& o) {
  vector<Via> out; const Game& g = P.g; if (!o.np || o.mvfrom < 0) return out; const Scen& q = SC[g.sc]; const Side& a = g.s[i]; const Side& e = g.s[1 - i];
  const int dest = o.path[o.np - 1], steps = std::min<int>(o.mvx, 3); const bool free = o.mvf & 1, portals = o.mvf & 2, fly = o.mvf & 4, scout = o.mvf & 8, jump = o.mvf & 16;
  auto fresh = [&](const int8_t* p, int n) { uint32_t w = 0; for (int z = 0; z < n; z++) if (!a.mk[p[z]] && !((q.xx >> p[z]) & 1)) w |= 1u << p[z]; return w; };
  const uint32_t want = scout ? fresh(o.path, o.np) : 0;
  int8_t cur[3]; std::map<string, Via> best;
  auto done = [&](int n) { if (scout && fresh(cur, n) != want) return; Via v; v.n = n; memcpy(v.p, cur, 3); v.mine = v.watch = v.portale = false; int at = o.mvfrom; string sig;
    for (int z = 0; z < n; z++) { const int t = cur[z]; if (g.dist(at, t) > 1) v.portale = true, sig += "p" + std::to_string(at) + "-" + std::to_string(t) + ";";
      const int ed = q.ed[at][t]; if (ed >= 0 && ((g.mines[1 - i] >> ed) & 1) && (!jump || z == n - 1)) v.mine = true, sig += "m" + std::to_string(ed) + ";";
      for (int w = 0; w < g.nu(1 - i); w++) if (e.u[w].t >= 0 && e.u[w].watch == t) v.watch = true, sig += "w" + std::to_string(t) + ";";
      at = t; }
    v.segno = sig; auto it = best.find(sig); if (it == best.end() || it->second.n > n) best[sig] = v; };
  std::function<void(int, int, bool)> go = [&](int x, int n, bool jumped) { if (n == steps) return; int c[8 + TN], m = 0;
    if (fly && q.xx) { for (int z = 0; z < q.naf[x]; z++) c[m++] = q.adf[x][z]; } else m = g.adj(x, c); const int plain = m;
    if (portals && !(a.f == AEL && jumped) && ((a.portals >> x) & 1)) for (int t = 0; t < g.N(); t++) if (t != x && ((a.portals >> t) & 1)) c[m++] = t;
    const int prima = n >= 2 ? cur[n - 2] : o.mvfrom;
    for (int z = 0; z < m; z++) { const int y = c[z]; if (!free && !a.mk[y] && !((q.xx >> y) & 1)) continue; if (!(scout && n && y == prima)) { if (y == o.mvfrom) continue; bool seen = false; for (int w = 0; w < n; w++) seen |= cur[w] == y; if (seen) continue; } cur[n] = y; if (y == dest) done(n + 1); if (y != dest || scout) go(y, n + 1, jumped || z >= plain); } };      // a Scout may come back to the tile it has just left
  go(o.mvfrom, 0, false);
  if (best.size() < 2) return out;
  for (auto& kv : best) out.push_back(kv.second);
  return out; }

// the cards a Bolster, a Support, a Rebirth, a Spawn or a Muster can take, and how many
static int reclute(int i, const Opt& o, vector<std::pair<int, int>>& carte, int& max) { const Game& g = P.g; const int rk = Player::recKind(o); max = o.k == SPAWN ? 1 : o.x; if (rk != BOLSTER && rk != SUPPORT && rk != REBIRTH) return 0;
  for (int k = 0; k < g.nk(i); k++) if (g.recruitable(i, k, rk, o.sq)) carte.push_back({k, rk == REBIRTH ? g.s[i].gone[k] : g.s[i].supply[k]}); return rk; }
static bool recluteValide(int i, const Opt& o, const vector<int>& pk) { vector<std::pair<int, int>> c; int max = 0; const int rk = reclute(i, o, c, max); if (!rk) return pk.empty(); if ((int)pk.size() > std::min(max, 4)) return false;
  Game h = P.g; for (int k : pk) { if (k < 0 || k >= h.nk(i) || !h.recruitable(i, k, rk, o.sq)) return false; (rk == REBIRTH ? h.s[i].gone : h.s[i].supply)[k]--; } return true; }
// Lead: everybody in the tile who may come, whatever the destination
static unsigned compagni(const vector<Opt>& v, const Opt& o) { unsigned m = 0; for (auto& x : v) if (x.k == LEAD && x.card == o.card && x.u == o.u && x.place == o.place && x.np && o.np && x.path[x.np - 1] == o.path[o.np - 1]) m |= x.mask; return m; }

// ---------------------------------------------------------------- what the screen asks
static void carteJson(Js& j, const Card& c, int k) { j.obj().k("id").n(k).k("nome").t(c.name).k("unita").t(c.unit).k("u").n(c.u).k("cat").n(c.cat).k("sq").n(c.sq).k("init").n(c.init).k("df").n(c.df).k("n").n(c.n).k("comando").n(c.dk).k("azioni").arr();
  for (auto& a : c.a) j.obj().k("k").n(a.k).k("nome").t(KNAME[(int)a.k]).k("x").n(a.x).k("lo").n(a.lo).k("hi").n(a.hi).k("sq").n(a.sq).end();
  j.enda().k("su").arr(); for (auto& u : c.up) j.obj().k("sym").n(u.sym).k("idx").n(u.idx).k("k").n(u.a.k).k("nome").t(KNAME[(int)u.a.k]).k("x").n(u.a.x).k("lo").n(u.a.lo).k("hi").n(u.a.hi).k("sq").n(u.a.sq).k("extra").n(u.extra).end(); j.enda().end(); }
static void fazioneJson(Js& j, int f) { const Faction& q = F[f]; j.obj().k("sigla").t(FNAME[f]).k("nome").t(q.name).k("dueMazzi").b(q.two).k("rotta").b(q.rout).k("carte").arr();
  for (size_t k = 0; k < q.c.size(); k++) carteJson(j, q.c[k], k); j.enda(); if (f == CHA) { j.k("nere").arr(); for (size_t k = 0; k < q.alt.size(); k++) carteJson(j, q.alt[k], k); j.enda(); }
  auto units = [&](const vector<UnitInfo>& v) { j.arr(); for (size_t u = 0; u < v.size(); u++) { const UnitInfo& x = v[u]; j.obj().k("u").n(u).k("nome").t(x.name).k("cat").n(x.cat).k("sq").n(x.sq).k("df").n(x.df).k("grp").n(x.grp).k("posti").n(x.slots).k("maiSoppressa").b(x.nosupp).k("vola").b(x.flying).k("furtiva").b(x.stealth).k("controllo").b(x.control).k("guardie").n(x.gm).end(); } j.enda(); };
  j.k("unita"); units(q.u); if (f == CHA) { j.k("unitaNere"); units(q.altu); } j.end(); }

static void mappaJson(Js& j, int sc) { const Scen& s = SC[sc]; j.obj().k("nome").t(s.name).k("tipo").n(s.kind).k("target").n(s.target).k("obiettivo").arr().n(s.goal[0] ? s.goal[0] : s.target).n(s.goal[1] ? s.goal[1] : s.target).enda().k("faro").n(s.beacon).k("pad").n(s.pad).k("routChiude").b(s.routEnds).k("bloccate").b(s.lock).k("iniziativa").n(s.startInit).k("caselle").arr();
  for (int t = 0; t < s.n; t++) { j.obj().k("t").n(t).k("nome").t(s.nm[t]).k("col").n(s.line[t]).k("y").n(s.pos[t]).k("cop").n(s.cover[t]).k("punti").n(s.pts[t]).k("collina").b((s.hills >> t) & 1).k("invalicabile").b((s.xx >> t) & 1).k("vicine").arr(); for (int z = 0; z < s.na[t]; z++) j.n(s.ad[t][z]); j.enda().end(); }
  j.enda().k("entrate").arr(); for (int i = 0; i < 2; i++) j.arr().n(s.deploy[i][0]).n(s.deploy[i][1]).enda(); j.enda();
  auto maschere = [&](const char* n, const uint32_t* m) { j.k(n).arr(); for (int i = 0; i < 2; i++) { j.arr(); for (int t = 0; t < s.n; t++) if ((m[i] >> t) & 1) j.n(t); j.enda(); } j.enda(); };
  maschere("scoperte", s.sc); maschere("controllate", s.ct); j.k("esploratori").arr(); for (int i = 0; i < 2; i++) j.arr().n(s.sct[i][0]).n(s.sct[i][1]).enda(); j.enda(); j.k("forze").arr().n(s.force[0]).n(s.force[1]).enda().end(); }

static void zona(Js& j, const char* n, const uint8_t* z, int nk) { j.k(n).arr(); for (int k = 0; k < nk; k++) for (int q = 0; q < z[k]; q++) j.n(k); j.enda(); }
// what one viewer may know: side 0 or 1, or 2 for a spectator, who sees both hands
static void statoJson(Js& j, const Game& g, int chi) {
  j.obj().k("fase").t(FASI[P.fase]).k("round").n(g.round).k("iniziativa").n(g.init).k("tocca").n(P.tocca).k("secondo").b(P.z == 1).k("vincitore").n(g.winner).k("motivo").n(g.reason).k("faroStelle").n(g.bval).k("lati").arr();
  for (int i = 0; i < 2; i++) { const Side& a = g.s[i]; const int nk = g.nk(i); const bool mio = chi == i || chi == 2;
    j.obj().k("fazione").t(FNAME[(int)a.f]).k("umano").b((P.umani >> i) & 1).k("dado").n(a.die).k("dadoUsato").b(a.upused).k("senzaDado").b(a.noup).k("risorsa").n(a.res).k("punti").n(g.op(i)).k("stelle").n(a.score).k("ascensioni").n(a.stage).k("patto").b(a.pact).k("sinapsi").n(a.surge).k("piuUno").n(a.plus1).k("oath").n(a.oath).k("oathBonus").n(a.oathb).k("minePosate").arr().n(a.mines).n(a.mines2).enda();
    j.k("puntata"); if (a.bid >= 0) j.n(a.bid); else if (P.fase == PUNTATA && P.puntate[i] >= 0) j.n(mio ? P.puntate[i] : -2); else j.n(-1);
    j.k("haPuntato").b(P.fase == PUNTATA && P.puntate[i] != -2).k("nMano").n(Game::total(a.hand, nk)).k("nMazzo").n(Game::total(a.deck, nk));
    if (mio) zona(j, "mano", a.hand, nk), zona(j, "mazzo", a.deck, nk); else j.k("mano").z().k("mazzo").z();
    if (g.fa(i).two) { int nd[2] = {0, 0}; for (int k = 0; k < nk; k++) nd[g.fa(i).c[k].dk != 0] += a.deck[k]; j.k("mazzi").arr().n(nd[0]).n(nd[1]).enda(); }
    zona(j, "scarti", a.disc, nk); zona(j, "riserva", a.supply, nk); zona(j, "rimosse", a.gone, nk); zona(j, "giocate", a.play, nk);
    j.k("pedine").arr(); for (int u = 0; u < g.nu(i); u++) { const Unit& x = a.u[u]; if (x.t < 0) continue; j.obj().k("u").n(u).k("nome").t(g.ui(i, u).name).k("t").n(x.t).k("soppressa").b(x.sup).k("rotta").b(x.rout).k("armatura").n(x.armor).k("intruglio").n(x.juice).k("marchi").n(x.marks).k("marcata").b(x.ml).k("overwatch").n(x.watch).k("fumoUsati").n(x.smoke).k("trincea").n(x.trench).k("ascesa").b((a.asc >> u) & 1).k("veleno").n(x.poison).k("portale").b(x.pb).end(); } j.enda();
    j.k("segni").arr(); for (int t = 0; t < g.N(); t++) j.n(a.mk[t]); j.enda();
    j.k("portali").arr(); for (int t = 0; t < g.N(); t++) if ((a.portals >> t) & 1) j.n(t); j.enda();
    j.k("fumo").arr(); for (int t = 0; t < g.N(); t++) if ((a.smoke >> t) & 1) j.n(t); j.enda();
    j.k("mine").arr(); for (int t = 0; t < g.N(); t++) for (int w = t + 1; w < g.N(); w++) { const int ed = SC[g.sc].ed[t][w]; if (ed >= 0 && ((g.mines[i] >> ed) & 1)) j.arr().n(t).n(w).enda(); } j.enda();
    j.k("ordine"); if (mio && a.np) { const Pend& p = a.p[a.np - 1]; static const char* PN[] = {"ripeti", "forza", "waaagh", "seconda-carica", "secondo-portale", "rimetti", "ordine", "sinapsi"}; j.obj().k("tipo").t(PN[p.type]).k("carta").n(p.card).k("x").n(p.x).k("quante").n(a.np).end(); } else j.z();
    j.end(); }
  j.enda().end(); }

EXPORT("stato") const char* stato(int chi, int istantanea) { Js j; const Game& g = istantanea == -2 ? PRIMA_DELLA_DOMANDA : istantanea >= 0 && istantanea < (int)ISTANTANEE.size() ? ISTANTANEE[istantanea] : P.g; statoJson(j, g, chi); return give(j); }

static void domandaJson(Js& j, const Domanda& d) { static const char* T[] = {"perdita", "guardia", "casella", "fiammata", "ascensione", "evacuazione", "bombardamento", "variante", "entrata", "gruppo", "esarca"};
  static_assert(sizeof T / sizeof *T == CH_BONUS + 1, "a name for every kind of question");
  j.obj().k("chi").n(d.chi).k("tipo").t(T[d.tipo]).k("ctx").n(d.ctx).k("copie").n(d.copie).k("predefinita").n(d.predef).k("opzioni").list(d.opzioni).k("eventi").n((long long)d.eventi).end(); }
static const char* esito(bool fatto, const string& record) { Js j; j.obj().k("ok").b(true).k("fatto").b(fatto).k("record").t(record).k("annullabile").b(fatto && ANNULLABILE).k("eventi").arr(); for (size_t q = 0; q < EVENTI.size() && (fatto || q < MANCANTI[0].eventi); q++) j.c(), j.s += EVENTI[q]; j.enda(); if (!fatto) { j.k("domanda"); domandaJson(j, MANCANTI[0]); } j.end(); return give(j); }

static Partita NUOVA_RICHIESTA;
// seme, scenario (map 0..14 as in the simulator), the two factions, which sides are people (bits), the approved decks as text,
// answers to the set-up questions as "side,kind,ctx,value;..."
EXPORT("nuova") const char* nuova(int seme, int mappa, int f0, int f1, int umani, const char* mazzi, const char* risposte) {
  carica(mazzi ? mazzi : ""); if (mappa < 0 || mappa >= (int)V2.size() || f0 < 0 || f0 >= NFAC || f1 < 0 || f1 >= NFAC) return give_error("scenario o fazione sconosciuta");
  BOOK = true; P = Partita(); P.seme = seme; P.mappa = mappa; P.sc = V2[mappa]; P.f[0] = f0; P.f[1] = f1; P.umani = umani;
  EVENTI.clear(); ISTANTANEE.clear(); MANCANTI.clear(); SCELTE.coda.clear(); SCELTE.chiavi.clear(); SCELTE.preparazione = true;
  { string s = risposte ? risposte : ""; size_t a = 0; while (a < s.size()) { size_t b = s.find(';', a); if (b == string::npos) b = s.size(); const vector<int> v = numeri(s.substr(a, b - a)); if (v.size() == 4) SCELTE.chiavi[v[0] * 1000000L + v[1] * 100000L + v[2]] = v[3]; a = b + 1; } }
  const uint32_t w = (uint32_t)seme * 7919u + (uint32_t)P.sc * 104729u + (uint32_t)f0 * 31u + (uint32_t)f1 * 977u + 1u; P.rng = Rng((uint64_t)(int64_t)(int32_t)w);
  CHOOSE = &SCELTE; HUMAN = umani; P.g.setup(P.sc, f0, f1, P.rng); CHOOSE = nullptr; HUMAN = 0; SCELTE.preparazione = false;
  for (int i = 0; i < 2; i++) { delete BOT[i]; BOT[i] = new Player(stile(P.f[i], P.sc), (uint64_t)(int64_t)(int32_t)((uint32_t)seme * (i ? 37u : 31u) + (i ? 11u : 7u))); }
  if (!MANCANTI.empty()) { Js j; j.obj().k("ok").b(true).k("fatto").b(false).k("domande").arr(); for (auto& d : MANCANTI) domandaJson(j, d); j.enda().end(); return give(j); }
  passo([] { inizioRound(); });
  return esito(true, ""); }

EXPORT("carte") const char* carte() { Js j; j.obj().k("fazioni").arr(); fazioneJson(j, P.f[0]); fazioneJson(j, P.f[1]); j.enda().k("tipi").arr(); for (int k = 0; k < NKIND; k++) j.t(KNAME[k]); j.enda().end(); return give(j); }
EXPORT("catalogo") const char* catalogo(const char* mazzi) { carica(mazzi ? mazzi : ""); Js j; j.obj().k("fazioni").arr(); for (int f = 0; f < NFAC; f++) fazioneJson(j, f); j.enda().k("mappe").arr(); for (int m : V2) mappaJson(j, m); j.enda().k("tipi").arr(); for (int k = 0; k < NKIND; k++) j.t(KNAME[k]); j.enda().end(); return give(j); }
EXPORT("mappa") const char* mappa() { Js j; mappaJson(j, P.sc); return give(j); }

EXPORT("opzioni") const char* opzioni(int lato) {
  Js j; j.obj().k("fase").t(FASI[P.fase]); Game& g = P.g;
  if (lato < 0 || lato > 1) return give_error("lato sconosciuto");
  if (P.fase == PUNTATA) { const int lm = g.fa(lato).lm; j.k("obbligata"); if (lm >= 0 && g.s[lato].hand[lm]) j.n(lm); else j.z(); j.k("carte").arr(); for (int k = 0; k < g.nk(lato); k++) if (g.s[lato].hand[k]) j.n(k); j.enda().end(); return give(j); }
  j.k("opz").arr();
  if (P.fase == TURNO && P.tocca == lato) {
    HUMAN = P.umani; const vector<Opt> v = lista(lato);
    for (size_t q = 0; q < v.size(); q++) { const Opt& o = v[q];
      j.obj().k("i").n(q).k("k").n(o.k).k("nome").t(o.k >= 0 && o.k < NKIND ? KNAME[(int)o.k] : "?").k("carta").n(o.card).k("riga").n(o.row).k("su").b(o.up).k("x").n(o.x).k("u").n(o.u).k("posto").n(o.place).k("tu").n(o.tu).k("tt").n(o.tt).k("ct").n(o.ct).k("k2").n(o.k2).k("x2").n(o.x2).k("sq").n(o.sq).k("maschera").n(o.mask).k("portale").b(o.port).k("costo").n(o.cost).k("pendente").b(o.pend).k("extra").n(o.extra).k("via").arr(); for (int z = 0; z < o.np; z++) j.n(o.path[z]); j.enda();
      Hit h[24]; const int n = g.attacks(lato, o, h);
      if (n) { j.k("colpi").arr(); for (int z = 0; z < n; z++) j.obj().k("lato").n(h[z].j).k("u").n(h[z].u >= GATE ? -1 : h[z].u).k("portale").b(h[z].u >= GATE).k("serve").n(h[z].tn).k("dadi").n(h[z].dice).k("p").d(Game::pHit(h[z].tn, h[z].dice, h[z].sides)).k("guardia").b(h[z].g).end(); j.enda(); }
      const vector<Via> w = o.pend && o.k == SKIP ? vector<Via>() : vie(lato, o);
      if (!w.empty()) { j.k("vie").arr(); for (auto& x : w) { j.obj().k("via").arr(); for (int z = 0; z < x.n; z++) j.n(x.p[z]); j.enda().k("mine").b(x.mine).k("overwatch").b(x.watch).k("portale").b(x.portale).end(); } j.enda(); }
      if (o.k == LEAD) { j.k("compagni").n(compagni(v, o)); if (o.np) j.k("posti").n(std::max(0, RULES.tile_limit - P.g.crowd(lato, o.path[o.np - 1]) - 1)); }
      vector<std::pair<int, int>> c; int max = 0; const int rk = reclute(lato, o, c, max);
      if (rk) { j.k("reclute").obj().k("dove").t(rk == BOLSTER ? "scarti" : "mano").k("da").t(rk == REBIRTH ? "rimosse" : "riserva").k("max").n(max).k("carte").arr(); for (auto& p : c) j.arr().n(p.first).n(p.second).enda(); j.enda().end(); }
      j.end(); }
    HUMAN = 0; }
  j.enda().k("puoFinire").b(P.fase == TURNO && P.tocca == lato).end(); return give(j); }

// "p K" bid, "f" end the turn, "m N [r:a,b] [v:a,b,c] [g:mask]" the Nth option, "o ..." a move already recorded (the server never takes it from a person)
EXPORT("scegli") const char* scegli(int lato, const char* mossa, const char* risposte) {
  const string m = mossa ? mossa : ""; if (lato < 0 || lato > 1 || m.empty()) return give_error("mossa vuota");
  if (P.fase == FINE || P.fase == PREPARAZIONE) return give_error("la partita non aspetta mosse");
  SCELTE.coda.clear(); for (int v : numeri(risposte ? risposte : "")) SCELTE.coda.push_back(v);
  if (m[0] == 'p') { if (P.fase != PUNTATA) return give_error("non è il momento di puntare"); Game& g = P.g; const int k = atoi(m.c_str() + 1); const int lm = g.fa(lato).lm;
    if (P.puntate[lato] != -2) return give_error("hai già puntato"); if (k < 0 || k >= g.nk(lato) || !g.s[lato].hand[k]) return give_error("quella carta non è in mano"); if (lm >= 0 && g.s[lato].hand[lm] && k != lm) return give_error("Low Morale va puntata");
    const bool ok = passo([&] { P.puntate[lato] = k; if (P.puntate[0] != -2 && P.puntate[1] != -2) rivela(); }); return esito(ok, m); }
  if (P.fase != TURNO || P.tocca != lato) return give_error("non è il tuo turno");
  if (m[0] == 'f') { const bool ok = passo([] { fineTurno(); }); return esito(ok, "f"); }
  Opt o; vector<int> pk;
  const size_t sp = m.find(' ', 2); const string testa = m.substr(2, sp == string::npos ? string::npos : sp - 2);
  vector<int> via; int maschera = -1;
  for (size_t a = sp; a != string::npos;) { const size_t b = m.find(' ', a + 1); const string t = m.substr(a + 1, b == string::npos ? string::npos : b - a - 1); if (t.rfind("r:", 0) == 0) pk = numeri(t.substr(2)); else if (t.rfind("v:", 0) == 0) via = numeri(t.substr(2)); else if (t.rfind("g:", 0) == 0) maschera = atoi(t.c_str() + 2); a = b; }
  if (m[0] == 'o') { if (!daGrezza(testa, o)) return give_error("mossa registrata illeggibile"); }
  else if (m[0] == 'm') {
    HUMAN = P.umani; const vector<Opt> v = lista(lato); HUMAN = 0; const int q = atoi(testa.c_str()); if (q < 0 || q >= (int)v.size()) return give_error("quella mossa non c'è"); o = v[q];
    if (!via.empty()) { bool trovata = false; for (auto& x : vie(lato, o)) if ((int)via.size() == x.n) { bool uguale = true; for (int z = 0; z < x.n; z++) uguale &= x.p[z] == via[z]; if (uguale) { memcpy(o.path, x.p, 3); o.np = x.n; trovata = true; break; } } if (!trovata) return give_error("quel percorso non è possibile"); }
    if (maschera >= 0) { if (o.k != LEAD) return give_error("solo Lead porta compagni"); const unsigned tutti = compagni(v, o); const int dest = o.path[o.np - 1]; if (maschera & ~tutti) return give_error("quelle pedine non possono venire"); if (P.g.crowd(lato, dest) + 1 + __builtin_popcount(maschera) > RULES.tile_limit) return give_error("in quella tessera non ci stanno tutte: scegline di meno"); o.mask = maschera; }
    if (!recluteValide(lato, o, pk)) return give_error("quelle reclute non si possono prendere"); }
  else return give_error("mossa sconosciuta");
  int8_t pick[4] = {0, 0, 0, 0}; const int np = std::min<int>(pk.size(), 4); for (int z = 0; z < np; z++) pick[z] = pk[z];
  const string record = grezza(o, pick, np);
  const bool ok = passo([&] { P.passi++; P.g.apply(lato, o, nullptr, pick, np); if (P.g.winner >= 0) { P.g.roundEnd(); finita(); } });
  return esito(ok, record); }

// the next move of the simulated player for this side, as a command for scegli
EXPORT("bot") const char* bot(int lato, int livello) {
  if (lato < 0 || lato > 1 || !BOT[lato]) return give_error("lato sconosciuto");
  CHOOSE = nullptr; VIEW = nullptr; HUMAN = 0; P.g.log = &P.log; P.g.rng = &P.rng; Game& g = P.g; Player& p = *BOT[lato];
  (void)livello; Js j; j.obj().k("ok").b(true).k("mossa");
  if (P.fase == PUNTATA) { if (P.puntate[lato] != -2) { j.z().end(); return give(j); } const int lm = g.fa(lato).lm; const int k = lm >= 0 && g.s[lato].hand[lm] ? lm : p.bid(g, lato); j.t("p " + std::to_string(k)).end(); return give(j); }
  if (P.fase != TURNO || P.tocca != lato) { j.z().end(); return give(j); }
  p.resalt(); const int z = P.passi; Opt o; int8_t pk[4] = {0, 0, 0, 0}; int n = 0; bool gioca = false;
  if (z < 80) {
    if (p.reborn(g, lato, o, pk, n)) gioca = true;
    else { o = Opt(); n = 0;
      if (!g.s[lato].np && p.dark(g, lato, o)) { n = p.picks(g, lato, o, pk); gioca = true; }
      else { if (g.s[lato].np) { o = p.greedy(g, lato); gioca = true; } else if (p.st.ahead) { p.prep(g, lato); gioca = p.ahead(g, lato, o); } else { if (p.st.depth > 1 || !p.ready || !z) p.prep(g, lato); gioca = p.plan(g, lato, p.st.depth, o) >= -.05; }
        if (gioca) n = p.picks(g, lato, o, pk); } } }
  j.t(gioca ? grezza(o, pk, n) : string("f")).end(); return give(j); }

// ---------------------------------------------------------------- tests
static uint64_t mescola(uint64_t h, const void* p, size_t n) { for (size_t z = 0; z < n; z++) h = (h ^ ((const uint8_t*)p)[z]) * 1099511628211ULL; return h; }
static uint64_t improntaStato(const Game& g, uint64_t h) { for (int i = 0; i < 2; i++) { const Side& a = g.s[i]; for (auto z : {a.deck, a.disc, a.hand, a.play, a.supply, a.gone}) h = mescola(h, z, K); h = mescola(h, a.mk, TN); for (auto& u : a.u) { h = mescola(h, &u.t, 1); h = mescola(h, &u.rout, 1); } } h = mescola(h, &g.winner, 1); return mescola(h, &g.round, 2); }
static string esa(uint64_t h) { char b[20]; snprintf(b, sizeof b, "%llx", (unsigned long long)h); return b; }
EXPORT("impronta") const char* impronta() { Js j; j.obj().k("vincitore").n(P.g.winner).k("round").n(P.g.round).k("motivo").n(P.g.reason).k("stato").t(esa(improntaStato(P.g, 1469598103934665603ULL))).end(); return give(j); }

// one game of the simulator, exactly as pg plays it: the same line pg writes with fp=, plus the hash of the final state alone
EXPORT("impronta_pg") const char* impronta_pg(int seme, int mappa, int f0, int f1, const char* mazzi) {
  static string caricati; static bool fatto = false; if (!fatto || caricati != (mazzi ? mazzi : "")) { caricati = mazzi ? mazzi : ""; carica(caricati); fatto = true; }
  CHOOSE = nullptr; VIEW = nullptr; HUMAN = 0; BOOK = false;
  const int sc = V2[mappa]; const uint32_t w = (uint32_t)seme * 7919u + (uint32_t)sc * 104729u + (uint32_t)f0 * 31u + (uint32_t)f1 * 977u + 1u; Rng r((uint64_t)(int64_t)(int32_t)w); Game g; Log l; g.setup(sc, f0, f1, r); g.log = &l;
  Player p(stile(f0, sc), (uint64_t)(int64_t)(int32_t)((uint32_t)seme * 31u + 7u)), q(stile(f1, sc), (uint64_t)(int64_t)(int32_t)((uint32_t)seme * 37u + 11u));
  playGame(g, p, q, [](Game&, int) {});
  uint64_t h = 1469598103934665603ULL; for (auto& kv : l.c) { h = mescola(h, kv.first.data(), kv.first.size()); h = mescola(h, &kv.second, 8); } h = improntaStato(g, h);
  Js j; j.obj().k("riga").t(std::to_string(sc) + " " + std::to_string(f0) + " " + std::to_string(f1) + " " + std::to_string(seme) + " " + std::to_string(g.winner) + " " + esa(h)).k("vincitore").n(g.winner).k("round").n(g.round).k("motivo").n(g.reason).k("stato").t(esa(improntaStato(g, 1469598103934665603ULL))).end(); return give(j); }

EXPORT("prendi") char* prendi(int n) { return (char*)malloc(n > 0 ? n : 1); }
EXPORT("libera") void libera(char* p) { free(p); }
