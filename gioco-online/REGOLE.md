# Regole e prove

Ogni riga è una regola del rulebook o dello scenario book, con la prova automatica che la controlla.
Questo file lo scrive `node prove/regole.mjs --scrivi`: non si modifica a mano. `node prove/regole.mjs` rifà le prove
e si ferma se una non passa o se il file non è più quello giusto.

269 regole del motore (`motore/regole/`) e 6 tenute dal resto del programma.

## Cosa serve

| Regola | Prova |
|---|---|
| 10 carte Fog of War per giocatore (12 gli Orks, 8 i Necrons) | `fog_carte` in `turni.hpp` |
| Si usano dadi a dieci facce, lo 0 vale 10 *(I dadi del motore danno da 1 a 10, tutti i valori con la stessa frequenza.)* | `dado_d10` in `turni.hpp` |

## Carte e unità

| Regola | Prova |
|---|---|
| Un’unità è una pedina più tutte le carte con il suo nome: giocandone una, agisce quella pedina | `unita_una_pedina` in `turni.hpp` |
| Le carte comando (generali e sergenti) di norma non hanno pedina né Defense *(Hanno una pedina solo i sergenti di Tyranids e i Commissari.)* | `comando_senza_pedina` in `turni.hpp` |
| Una lettera di squadra accanto a un valore limita l’azione a quella squadra (Bolster 2A recluta solo carte della squadra A) | `squadra_lettera` in `turni.hpp` |
| Ogni fazione ha un eroe, che non appartiene a nessuna squadra | `eroe_uno` in `turni.hpp` |
| Una carta giocata fa una sola azione (anche l’eroe: l’abilità del dado prende il posto dell’azione stampata, non se ne aggiunge una) | `carta_una_cosa` in `turni.hpp` |
| La carta Fog of War non ha azioni: si può solo puntare, con valore 1 (0 per Aeldari e Drukhari), e non si può fare Hunker down | `fog_nessuna_azione` in `turni.hpp` |
| Si prende 1 Fog of War per ogni tessera nuova esplorata con Scout (nella pila degli scarti) | `fog_scout` in `turni.hpp` |
| Si prende 1 Fog of War ogni volta che il nemico usa Conceal | `fog_conceal` in `turni.hpp` |
| Recon toglie dal gioco 1 Fog of War della mano e pesca 1 carta | `fog_recon` in `turni.hpp` |
| Le unità di controllo sono la fanteria e la fanteria d’assalto *(Lo Stealth Team e i Kroot dei T’au contano come fanteria e fanteria d’assalto.)* | `unita_di_controllo` in `turni.hpp` |
| Le carte tiratore (marksman) sono della stessa unità, tirano più dadi, hanno una distanza minima e non sono mai nel mazzo iniziale | `tiratori` in `turni.hpp` |
| Le carte con azioni diverse dividono la pedina; se la perdita può essere di più carte, sceglie il proprietario | `varianti_perdita` in `turni.hpp` |
| Nel mazzo iniziale può andare qualunque variante (la sceglie il giocatore), salvo che la carta dica il contrario | `varianti_mazzo_iniziale` in `turni.hpp` |
| ≤N: il bersaglio è a N tessere al massimo; ≥N: ad almeno N | `gittata_simboli` in `turni.hpp` |
| Le Fog of War di partenza sono tutte quelle che hai: con la riserva vuota non ne prendi altre | `fog_finite` in `frasi.hpp` |

## Preparazione

| Regola | Prova |
|---|---|
| I marcatori di controllo (lato esplorato) vanno sulle tessere date dallo scenario; quelle già controllate partono controllate *(Le tessere di ogni scenario sono confrontate con lo scenario book anche da strumenti/estrai_mappe.mjs.)* | `preparazione_marcatori` in `turni.hpp` |
| Le carte D della tabella dello scenario formano il mazzo iniziale, le S la riserva (tabelle «Decks and supply») *(Confrontate per tutte le 9 fazioni con uno scenario di sola baseline.)* | `mazzo_e_riserva` in `turni.hpp` |
| Ogni unità del mazzo iniziale ha la pedina sulla mappa (sulla tessera d’ingresso, o dove la segna lo scenario); le altre restano fuori *(Le posizioni di partenza di ogni scenario sono confrontate anche da strumenti/estrai_mappe.mjs.)* | `pedine_iniziali` in `turni.hpp` |
| Il segnalino iniziativa parte dal giocatore che lo scenario indica (a caso se dice Random) | `iniziativa_iniziale` in `turni.hpp` |

## Tessere

| Regola | Prova |
|---|---|
| Due tessere sono adiacenti solo se hanno un lato in comune *(Controllato su tutte le tessere dei 15 scenari con la loro posizione in colonne sfalsate.)* | `adiacenza` in `turni.hpp` |
| Ogni tessera ha un valore di Cover da 0 a 3 | `copertura_valori` in `turni.hpp` |
| Al massimo 5 pedine di una fazione in una tessera (quelle nemiche non contano) | `limite_tessera` in `turni.hpp` |
| Una pedina non può fermarsi in una tessera piena, ma può attraversarla | `tessera_piena_attraversata` in `turni.hpp` |
| Se una mina colpisce sul lato che entra in una tessera piena o ne esce, la pedina torna all’ultima tessera prima di quella | `tessera_piena_mina` in `turni.hpp` |
| Un’unità in rotta, spinta o tirata verso tessere piene resta dov’è | `rotta_piena` in `perdite.hpp` |

## Tessere non attraversabili

| Regola | Prova |
|---|---|
| Nessuna pedina entra in una tessera non attraversabile, ci si ferma o ci finisce spinta o in rotta; conta 1 di distanza | `impraticabile` in `movimento.hpp` |

## Colline

| Regola | Prova |
|---|---|
| La Cover di una collina è sempre 3 | `tessera_colline_copertura` in `movimento.hpp` |

## Informazioni aperte

| Regola | Prova |
|---|---|
| Scarti e riserve di entrambi si possono guardare; l’ordine dei mazzi e le carte in mano restano nascosti *(Il gioco nasconde anche la composizione del mazzo avversario: per differenza rivelerebbe la sua mano (vedi DOMANDE.md).)* | `informazioni_aperte` in `turni.hpp` |

## Il round

| Regola | Prova |
|---|---|
| Ogni giocatore pesca 4 carte; Tyranids e Astra Militarum ne pescano 3 da un mazzo e 1 dall’altro | `pescata` in `turni.hpp` |
| Se il mazzo è vuoto, si rimescola la pila degli scarti | `mazzo_finito` in `turni.hpp` |
| Si punta di nascosto e si rivela insieme: prende il segnalino l’iniziativa più alta; in parità resta dov’è | `puntata_iniziativa` in `turni.hpp` |
| Chi ha l’iniziativa gioca per primo, una carta alla volta, e può fermarsi quando vuole; poi gioca l’altro | `primo_turno` in `turni.hpp` |
| Le carte puntate non fanno altro e vanno negli scarti a fine round | `carte_puntate` in `turni.hpp` |
| Se il segnalino iniziativa cambia mano, tutti e due ritirano il Fate Die (e il segnalino Oath of Moment si toglie) | `dadi_ritirati` in `turni.hpp` |
| A fine turno le carte giocate e quelle rimaste in mano vanno negli scarti | `fine_turno_scarti` in `turni.hpp` |
| Se il mazzo finisce durante il turno si rimescolano solo gli scarti: le carte giocate e quella puntata restano fuori | `mazzo_finito_nel_turno` in `turni.hpp` |

## Giocare una carta

| Regola | Prova |
|---|---|
| Se l’unità è soppressa, la carta può solo rialzarla (oltre all’Hunker down) | `rialzare` in `turni.hpp` |
| Hunker down: la carta torna nella riserva (così si sfoltisce il mazzo) | `hunker_down` in `turni.hpp` |
| Se l’unità non ha la pedina sulla mappa, prima entra dove entrano le reclute della fazione, poi fa l’azione; reclutare non mette la pedina | `entrata` in `turni.hpp` |
| Fuori dalla tessera di schieramento non si entra su un obiettivo, a meno che lì ci sia già una propria pedina | `entrata_non_su_obiettivo` in `turni.hpp` |
| Un’unità in rotta o Fallen non fa entrare le reclute nella sua tessera | `entrata_non_con_rotte` in `turni.hpp` |

## Azioni di movimento

| Regola | Prova |
|---|---|
| Move X: fino a X tessere, tutte esplorate o controllate | `muovi_esplorate` in `movimento.hpp` |
| Scout X: fino a X tessere, anche inesplorate; le nuove si marcano esplorate | `scout_avanza` in `movimento.hpp` |
| Scout può tornare sulla tessera appena lasciata: con Scout 2 esplori la tessera accanto e rientri *(Tornare dov’eri è proposto solo se esplora qualcosa di nuovo.)* | `scout_torna` in `movimento.hpp` |
| Stalk X: fino a X tessere anche inesplorate, senza segnalino e senza Fog of War | `stalk_silenzioso` in `movimento.hpp` |
| Guide X: muove una pedina qualunque già sul tavolo, non soppressa né in rotta, fino a X tessere esplorate; la lettera la limita a una squadra | `guide_pedina` in `movimento.hpp` |
| Teleport: in qualunque tessera esplorata o controllata che non sia un obiettivo; non fa scattare mine | `teleport` in `movimento.hpp` |
| Jump X: fino a X tessere anche inesplorate, senza segnalino né Fog of War, poi Tile Suppress X dove atterra | `jump` in `movimento.hpp` |
| Con un Jump scatta solo la mina sul lato da cui si atterra; se colpisce, la pedina resta nella tessera d’arrivo | `jump_mina` in `movimento.hpp` |
| Lead X: la pedina si muove e porta con sé quante vuole (anche nessuna) delle proprie pedine non soppresse nella sua tessera | `lead` in `movimento.hpp` |
| I Tyranid Warriors con Lead portano solo pedine Troop della propria squadra | `lead_guerrieri` in `movimento.hpp` |

## Azioni di supporto

| Regola | Prova |
|---|---|
| Bolster X: fino a X carte dalla riserva agli scarti; la lettera limita la squadra, senza lettera qualunque carta, eroe compreso | `bolster` in `supporto.hpp` |
| Reclutare una carta di un’unità in rotta le toglie il segnalino di rotta | `bolster_rotta` in `supporto.hpp` |
| Command X: fino a X carte dal mazzo in mano, giocabili nello stesso turno; non recluta | `command` in `supporto.hpp` |
| Conceal senza Fog of War nella riserva nemica non fa niente *(Il gioco non la propone nemmeno.)* | `conceal_vuoto` in `supporto.hpp` |
| Conceal X: il nemico prende X Fog of War invece di 1 (tutte quelle che ha, se sono meno) | `conceal_x` in `supporto.hpp` |
| Support X: fino a X carte dalla riserva in mano, giocabili subito; toglie la rotta | `support` in `supporto.hpp` |
| Inspire X: si ripete un’azione di fino a X carte già giocate nel turno; non quelle in mano né la carta puntata | `inspire` in `supporto.hpp` |
| Inspire con lettera di squadra ripete solo carte di quella squadra; senza lettera qualunque carta, ovunque sia l’unità | `inspire_squadra` in `supporto.hpp` |
| Inspire 2: un’azione da ciascuna di due carte giocate (chi gioca sceglie l’ordine) | `inspire_due` in `supporto.hpp` |
| Force X: come Inspire X, poi ogni unità che ha agito è soppressa | `force` in `supporto.hpp` |
| Un’unità già soppressa può agire con Force, e resta soppressa; una che non si può sopprimere non può | `force_soppresso` in `supporto.hpp` |
| Ready X: rialza fino a X pedine soppresse; la lettera limita la squadra | `ready` in `supporto.hpp` |

## Azioni di combattimento

| Regola | Prova |
|---|---|
| Area Suppress X: un Suppress X separato contro ogni unità nemica nella tessera scelta | `area_suppress` in `combattimento.hpp` |
| Grenade X: un Attack X separato contro ogni unità nemica nella tessera scelta | `grenade` in `combattimento.hpp` |
| Blast X e Bomb X: un Attack X contro ogni unità nella tessera, anche le proprie; la Distance non conta | `bomb` in `combattimento.hpp` |
| Demo X: nella propria tessera, ignora Cover e Smoke | `demo` in `combattimento.hpp` |
| Pierce X: come Demo X (ignora Cover e Smoke) ma a distanza, entro il simbolo di gittata | `pierce` in `combattimento.hpp` |
| Melee Attack X: un Attack contro un’unità nella propria tessera | `melee` in `combattimento.hpp` |
| Charge X: muovi di 1 su una tessera esplorata o controllata, poi Melee Attack X; si può restare e solo attaccare | `charge` in `combattimento.hpp` |
| Breach X: un Charge X che ignora Cover e Smoke | `breach` in `combattimento.hpp` |
| Flame X: se colpisce, dopo la perdita si può muovere il bersaglio di 1 tessera, su una che il suo proprietario ha esplorato o controlla *(Il motore rialza anche un’unità soppressa spostata così (DUBBI E9) e la sposta anche se non si può spingere o tirare: vedi DOMANDE.md.)* | `flame` in `combattimento.hpp` |
| Pull Attack X: un Attack; se colpisce, dopo la perdita muove il bersaglio di 1 verso chi attacca | `pull` in `combattimento.hpp` |
| Push Attack X: un Attack; se colpisce, muove il bersaglio di 1 lontano da chi attacca, nella tessera scelta da chi attacca | `push` in `combattimento.hpp` |
| Push Charge X: un Charge X; se colpisce, muove il bersaglio di 1 lontano, nella tessera scelta da chi attacca | `push_charge` in `combattimento.hpp` |
| Suppress X: un colpo sopprime l’unità, senza perdite | `suppress` in `combattimento.hpp` |
| Tile Suppress X: come Area Suppress X, ma solo sulla tessera dell’unità | `tile_suppress` in `combattimento.hpp` |
| Ride Through X: muovi fino a X tessere; in ogni tessera in cui entra, un Melee Attack 1 separato contro ogni unità nemica lì | `ride_through` in `combattimento.hpp` |

## Due azioni in una

| Regola | Prova |
|---|---|
| Assault: un movimento della carta, poi un combattimento della carta; il movimento non può allontanare l’unità da ciò che attacca | `assalto` in `combattimento.hpp` |
| Backstep: un movimento della carta, poi l’Attack; il movimento non può avvicinare l’unità al bersaglio | `backstep` in `combattimento.hpp` |
| Reposition: prima un combattimento della carta, poi un suo movimento | `reposition` in `combattimento.hpp` |
| Explore X: un Recon poi Scout X; senza Fog of War in mano solo Scout X | `explore` in `combattimento.hpp` |

## Azioni con segnalini

| Regola | Prova |
|---|---|
| Mine X: fino a X mine sui lati della tessera dell’unità, al massimo 4 a partita per squadra | `mine_fino_a_x` in `supporto.hpp` |
| Chi attraversa un lato minato subisce Attack 1 contro la sola Defense; la mina che colpisce si toglie, quella che manca resta | `mina_attacco` in `supporto.hpp` |
| Le mine non scattano per le proprie pedine | `mina_solo_nemici` in `supporto.hpp` |
| Overwatch: il nemico che entra nella tessera segnata, anche con Jump o Teleport, subisce Suppress 3 | `overwatch` in `supporto.hpp` |
| Il segnalino di Overwatch si perde se l’unità si muove, è colpita o è soppressa | `overwatch_si_perde` in `supporto.hpp` |
| Smoke: un segnalino sulla tessera dell’unità dà +2 Defense a chi è lì, tranne contro Demo, Pierce e mine; al massimo 2 a partita per unità | `fumo` in `supporto.hpp` |
| La mina tira contro la Defense che l’unità ha in quel momento: i Wraiths con la Difesa di Warp (6 invece di 5) la schivano meglio | `mina_difesa_warp` in `fazioni.hpp` |

## Azioni di fazione

| Regola | Prova |
|---|---|
| Oath of Moment: gli attacchi contro l’unità segnata hanno +1; con Wrath sul dado all’uso, +2; c’è un solo segnalino | `oath` in `combattimento.hpp` |
| Reanimation Protocols: entro 2 tessere dal Ruler le carte perse tornano in riserva invece di uscire dal gioco | `reanimazione` in `perdite.hpp` |
| All’inizio il WAAAGH! è a 1 e il Pain a 0 | `gettoni_iniziali` in `frasi.hpp` |

## Tratti

| Regola | Prova |
|---|---|
| Flying: un’azione che muove supera le tessere non attraversabili (contano 1) senza potersi fermare, e senza segnalino né Fog of War per loro | `volo` in `movimento.hpp` |
| Un’unità Fallen non agisce e non si può bersagliare; reclutare una sua carta la rimette in piedi; se il Ruler esce, le Fallen escono con lui | `fallen_fermo` in `perdite.hpp` |
| Un’unità soppressa non agisce: la sua carta può solo rialzarla (o Hunker Down) | `soppresso` in `perdite.hpp` |
| Nessuna tua azione muove un’unità soppressa | `soppresso_non_si_muove` in `perdite.hpp` |
| Mai soppressi: gli eroi, Dreadnought, Terminators, Helbrute, Berzerkers, Eightbound, Obliterators, Commissari, Sentinels, Wraiths, Flayed Ones e Carnifex | `mai_soppressi` in `perdite.hpp` |
| Bodyguards: possono fare da guardia solo le unità dell’elenco di ogni eroe (e dei Commissari) | `bodyguards_elenco` in `perdite.hpp` |
| Prima di ogni attacco all’eroe il proprietario sceglie una guardia nella tessera: si tira contro la sua Defense e, a segno, perde lei la carta; un colpo mancato non la consuma; dopo, per il resto del turno, l’eroe si difende da solo | `bodyguards_guardia` in `perdite.hpp` |
| Senza una guardia valida nella sua tessera (o se è in rotta) l’eroe si difende da solo | `bodyguards_senza_guardia` in `perdite.hpp` |
| Contro Grenade, Blast e Bomb non c’è guardia: un attacco a parte contro l’eroe e contro ogni unità | `bodyguards_tessera` in `perdite.hpp` |
| Stealth (Stealth Team, Lictor, Leapers, Vindicare): si può bersagliare solo dalla sua tessera | `stealth` in `perdite.hpp` |
| Un’azione Control nemica sulla sua tessera chiude sempre il Portal, anche con unità sopra | `portale_controllo` in `perdite.hpp` |
| Un Portal si chiude anche con un colpo di un attacco, contro Defense 7 senza Cover; Pierce aggiunge la Distance; gli Aeldari prendono 1 Fog of War | `portale_colpo` in `perdite.hpp` |
| Attack, Flame, Pull, Suppress e un Push Attack con gittata sopra 0 non chiudono un Portal | `portale_non_chiudono` in `perdite.hpp` |
| Un Charge può andare contro un Portal anche senza nemici accanto | `portale_charge` in `perdite.hpp` |
| I Drukhari non guadagnano Pain attaccando un Portal, a segno o no | `portale_drukhari_pain` in `perdite.hpp` |
| Flying lo hanno: Assault Marines, Commander, Crisis Battlesuits, Daemon Prince, Reavers, Scourges, Stormboyz, Wraiths, Zoanthrope, e nessun altro | `elenco_volo` in `frasi.hpp` |
| La lista di chi non si sopprime mai è chiusa: eroi e le unità nominate dal rulebook, nessun altro | `elenco_mai_soppressi` in `frasi.hpp` |
| Stealth lo hanno solo Stealth Team, Lictor, Von Ryan’s Leapers e Vindicare Assassin; gli attacchi su una tessera li colpiscono lo stesso | `elenco_stealth` in `frasi.hpp` |
| Un attacco su una tessera, e Ride Through, tirano a parte anche contro il Portal | `portale_area` in `frasi.hpp` |

## Combattimento

| Regola | Prova |
|---|---|
| Numero bersaglio: Defense + Cover della tessera + Distance *(L’esempio del rulebook: 4 + 1 + 1 = 6.)* | `numero_bersaglio` in `combattimento.hpp` |
| Distance: il numero di tessere da chi attacca al bersaglio attraverso i lati, senza contare la sua; stessa tessera 0 | `distanza` in `combattimento.hpp` |
| Si sceglie un’unità nemica a qualunque Distance, salvo il simbolo di gittata (≤ X massima, ≥ X minima) | `gittata` in `combattimento.hpp` |
| Si tirano tanti dadi a dieci facce quanto il valore; basta un dado pari o superiore, e il 10 colpisce sempre (tabella «Chance to hit») | `probabilita` in `combattimento.hpp` |
| Un attacco causa al massimo una perdita, anche se più dadi colpiscono | `un_colpo_solo` in `combattimento.hpp` |
| Area Suppress, Tile Suppress, Grenade, Blast e Bomb non scelgono un’unità: ciò che impedisce di essere bersaglio (come Stealth) non vale | `tessera_senza_protezioni` in `combattimento.hpp` |
| Ogni +1 dell’attaccante abbassa di 1 il numero da fare | `bonus_attaccante` in `frasi.hpp` |

## Perdite

| Regola | Prova |
|---|---|
| La carta persa esce dal gioco cercandola in mano, poi negli scarti, poi nel mazzo, e per ultima la carta puntata | `ordine_perdite` in `perdite.hpp` |
| Se la carta si toglie dal mazzo, il mazzo si rimescola *(Il motore non tiene l’ordine del mazzo: pesca a caso, quindi il rimescolo è automatico. Perde solo ciò che si sa della cima (Foresight).)* | `mazzo_rimescolato` in `perdite.hpp` |
| Perdere l’ultima carta non cambia niente: l’unità resta in gioco finché un colpo non trova carte | `ultima_carta` in `perdite.hpp` |
| Le carte in riserva non contano come perdite possibili | `riserva_non_conta` in `perdite.hpp` |
| Rout: chi colpisce muove l’unità di 1 tessera indietro o di lato (mai avanti) rispetto al suo schieramento; colpita ancora, si muove ancora | `rotta` in `perdite.hpp` |
| Un’unità già in rotta, colpita di nuovo, si sposta e basta: non esce dal gioco nemmeno se non ha più carte da nessuna parte *(Decisione del 1 gennaio. Vale per chi va in rotta; un Necron Fallen senza più carte esce.)* | `rotta_ancora` in `perdite.hpp` |
| Un’unità in rotta non agisce finché non recluti una sua carta | `rotta_non_agisce` in `perdite.hpp` |
| Return (Orks, Drukhari, Necron lontani dal Ruler): la pedina esce dal campo e torna quando giochi una sua carta | `return_` in `perdite.hpp` |
| Necron: entro 2 tessere dal Ruler l’unità senza carte resta dov’è con il segnalino di rotta (Fallen); più lontano o senza Ruler fa Return | `fallen` in `perdite.hpp` |
| Un’unità colpita senza più carte da nessuna parte, riserva compresa, lascia la partita per sempre | `eliminata` in `perdite.hpp` |
| Senza più carte: rotta per Space Marines, T’au, Chaos, Aeldari, Tyranids e Astra Militarum; Return per Orks e Drukhari; Fallen o Return per i Necrons | `elenco_return_rotta` in `frasi.hpp` |

## Controllo e obiettivi

| Regola | Prova |
|---|---|
| Control: si prende la tessera dell’unità, che deve essere già esplorata; dà i suoi punti obiettivo | `controllo_esplorata` in `supporto.hpp` |
| La tessera presa resta del giocatore finché il nemico non la prende, anche se l’unità se ne va; prendendola, il segnalino nemico torna sul lato esplorato | `controllo_resta` in `supporto.hpp` |
| Con un’unità nemica pronta o soppressa sulla tessera si prende il controllo solo se il nemico non la controlla; con una in rotta o Fallen sì | `controllo_con_nemici` in `supporto.hpp` |
| Hold the position: a fine round il difensore segna 1 punto per ogni tessera obiettivo che controlla con almeno una sua unità non soppressa né in rotta (una tessera conta una volta) *(Contrasto: la tabella del rulebook («can the defender score there?») vieta di segnare con un nemico pronto o soppresso sulla tessera; lo scenario book (The bastion) non lo dice. Vale lo scenario book, come nel simulatore: vedi DOMANDE.md.)* | `punteggio_difesa` in `supporto.hpp` |

## Fate Die

| Regola | Prova |
|---|---|
| Il Fate Die ha tre simboli, due facce ciascuno, e si tira a inizio partita | `dado_fato_facce` in `turni.hpp` |
| Il Fate Die potenzia una sola delle carte giocate nel turno | `dado_una_volta` in `turni.hpp` |
| Le azioni ripetute con Inspire o Force non sono potenziate dal Fate Die | `inspire_senza_dado` in `supporto.hpp` |
| Il Fate Die non potenzia mai il movimento o l’attacco dentro Assault, Backstep e Reposition | `dado_non_potenzia_due` in `combattimento.hpp` |
| La riga del dado vale solo con quel simbolo e prende il posto di quella stampata (3 dadi invece di 2); quella stampata resta usabile | `dado_potenzia` in `frasi.hpp` |
| L’abilità del dado di un eroe è il potenziamento del turno: dopo, nessun’altra carta è potenziata | `dado_eroe` in `frasi.hpp` |

## Eroi

| Regola | Prova |
|---|---|
| Gli eroi partono dalla riserva e li recluta solo un Bolster senza lettera di squadra *(Con due mazzi (Tyranids, Astra Militarum) l’eroe è una carta Leader: la recluta il Bolster del generale.)* | `eroe_reclutato` in `supporto.hpp` |
| Negli scenari con l’eroe, la sua carta parte nel mazzo e la pedina con la fanteria | `eroe_scenario` in `supporto.hpp` |
| Un eroe Undying muore al primo colpo: la pedina esce e la sua carta torna in riserva; per rimetterlo lo si recluta e gioca di nuovo | `undying` in `perdite.hpp` |
| Gli eroi che non sono Undying prendono i colpi come ogni unità | `eroe_come_gli_altri` in `perdite.hpp` |
| Undying sono Captain, Ruler, Farseer, Hive Tyrant e Vindicare Assassin: muoiono al primo colpo e la carta torna in riserva | `elenco_eroi_undying` in `frasi.hpp` |

## Unità

| Regola | Prova |
|---|---|
| Dreadnought, Helbrute, Carnifex, Sentinels e Broadsides non si possono spingere né tirare | `non_spinti` in `combattimento.hpp` |
| Broadsides: nessuna Cover dal terreno | `broadsides_cover` in `fazioni.hpp` |
| Stealth Team: unità Control di tutte e due le squadre; valgono per lui le azioni limitate all’una o all’altra ed entra con l’una o con l’altra | `stealth_team` in `fazioni.hpp` |

## Dove entrano

| Regola | Prova |
|---|---|
| Space Marines: squadra A dove c’è una tua unità Control della squadra A, B con la B, senza squadra con una delle due; sempre anche lo schieramento | `entrano_space_marines` in `fazioni.hpp` |
| Necrons: dove c’è una tua unità Control, o allo schieramento; i Flayed Ones su qualsiasi tessera, obiettivi compresi, finché il Ruler è in gioco | `entrano_necron` in `fazioni.hpp` |
| Orks: allo schieramento; con Command 1 del WAAAGH! card si può scegliere una tessera con una tua unità Control | `entrano_orks` in `fazioni.hpp` |
| Drukhari: da un Assault Portal o allo schieramento | `entrano_drukhari` in `fazioni.hpp` |
| T’au: squadra A dove c’è una tua unità A, B con la B; Kroot e Commander dove c’è una tua unità Control; solo i Kroot entrano dove c’è un nemico; sempre anche lo schieramento | `entrano_tau` in `fazioni.hpp` |
| Chaos: squadra A dove c’è la tua unità Control della squadra A, B con la B, senza squadra con una delle due; sempre anche lo schieramento | `entrano_chaos` in `fazioni.hpp` |
| Aeldari: dove c’è un tuo Portal o allo schieramento; chi entra da un Portal è l’unità che passa in quel turno | `entrano_aeldari` in `fazioni.hpp` |
| Fuori dallo schieramento non si entra su un obiettivo, salvo dove c’è già una tua pedina | `entrano_obiettivo` in `fazioni.hpp` |
| Un’unità in rotta o Fallen non fa entrare reclute nella sua tessera | `entrano_rotta` in `fazioni.hpp` |
| Tyranids: le unità Troop nella tessera di un sergente, o allo schieramento se non ne hai in campo o sono tutti in rotta; i Leader allo schieramento o nella tessera dello Hive Tyrant | `entrano_tyranids` in `duemazzi.hpp` |
| Astra Militarum: allo schieramento o nella tessera del Commissar della propria squadra, se non è in rotta | `entrano_astra` in `duemazzi.hpp` |
| Vindicare Assassin: allo schieramento, oppure nella tessera o accanto alla tessera di un Commissar o di una tua unità Control, mai su un obiettivo | `entra_vindicare` in `duemazzi.hpp` |

## Space Marines

| Regola | Prova |
|---|---|
| Drop Pod (Captain, con Stratagem): un Support 2; le pedine nuove possono entrare in qualunque tessera esplorata che non sia un obiettivo | `drop_pod` in `fazioni.hpp` |

## Orks

| Regola | Prova |
|---|---|
| WAAAGH!: 1 punto per ogni attacco tirato contro una pedina nemica, a segno o no; un Grenade su tre pedine ne dà 3 | `waaagh_guadagno` in `fazioni.hpp` |
| Il limite è 8, o 4 senza un Weirdboy sul tavolo | `waaagh_limite` in `fazioni.hpp` |
| WAAAGH! card: si spende solo con un’azione WAAAGH!; Ready 1 (1), +1 o Command 1 (2), Teleport* o Guide 2 (3), due Charge 2 (4), Support 2* (6), Bomb 4* (8); * solo con un Weirdboy sul tavolo | `waaagh_abilita` in `fazioni.hpp` |
| WAAAGH! X: fino a X abilità, anche la stessa, ognuna pagata | `waaagh_usi` in `fazioni.hpp` |
| +1 (WAAAGH!): vale per un Attack o Melee Attack successivo nel turno, uno solo per attacco | `waaagh_piu_uno` in `fazioni.hpp` |
| Gli attacchi fatti con la carta WAAAGH! non danno punti | `waaagh_senza_punti` in `fazioni.hpp` |
| Overload: a fine turno con 6 o 7 punti il Weirdboy perde 1 carta, con 8 ne perde 2; poi si perde 1 punto, restandone almeno 1 | `waaagh_overload` in `fazioni.hpp` |
| Quando il Weirdboy lascia il tavolo, il WAAAGH! torna a 1 | `waaagh_weirdboy_esce` in `fazioni.hpp` |
| Fighting Juice X: fino a X unità Ork, senza averne le carte, non perdono carte fino al tuo prossimo turno; poi ognuna ne perde 1, anche se non colpita | `fighting_juice` in `fazioni.hpp` |
| Fighting Juice: all’inizio del tuo turno successivo ogni unità scelta perde 1 carta, anche se nessuno l’ha colpita | `juice_non_colpito` in `frasi.hpp` |

## Necron

| Regola | Prova |
|---|---|
| La Defense che Lychguard (7) e Wraiths (6) hanno con Warp dura fino al loro prossimo turno | `difesa_warp` in `fazioni.hpp` |
| Un’unità Fallen conta come in rotta: il nemico può prendere il controllo della sua tessera | `fallen_per_controllo` in `frasi.hpp` |

## Drukhari

| Regola | Prova |
|---|---|
| Pain: 1 punto per ogni azione di attacco che colpisce, qualunque il numero di unità colpite; le Suppress non contano; il limite è 6 | `pain_guadagno` in `fazioni.hpp` |
| I punti Pain restano da un round all’altro | `pain_resta` in `fazioni.hpp` |
| Torment: un’abilità della carta Pain di livello pari o inferiore, poi si torna a 0: 1 (+1 o Command 1), 2 Area Suppress 3, 3 Inspire 2, 4 Support 1, 5 Blast 4, 6 Rebirth 2 | `torment` in `fazioni.hpp` |
| Rebirth X: fino a X carte unità uscite dal gioco tornano in mano (non quelle dell’Archon), giocabili subito | `rebirth` in `fazioni.hpp` |
| Despoil: se l’obiettivo è del nemico, il suo segnalino va sul lato esplorato e un secondo Despoil lo toglie; altrove si toglie subito; non prendi il controllo; un’unità nemica lì ti ferma (salvo rotta); togliendo il segnalino il nemico rimette 1 Fog dal mazzo in riserva | `despoil` in `fazioni.hpp` |
| Poison Recon: un Recon; se lo fai, un’unità nemica ha 1 Defense in meno per il turno | `poison` in `fazioni.hpp` |
| Portal (Mandrakes, Haemonculus): apre un Portal nella tessera dell’unità, o chiude quello; al massimo 3, altrimenti se ne sposta uno; l’Haemonculus usa una tessera con una tua unità Control | `portale_drukhari` in `fazioni.hpp` |
| Un’unità che entra in campo da un Portal ha +1 ai dadi di Attack e Melee Attack per il turno | `portale_drukhari_bonus` in `fazioni.hpp` |
| Gli attacchi fatti con un’abilità del Torment non danno Pain | `torment_senza_punti` in `frasi.hpp` |
| Per la mossa di una Reposition, e solo per quella, le tessere con un Portal sono adiacenti tra loro | `portale_reposition` in `frasi.hpp` |
| Il +1 del Torment vale anche per l’attacco dentro una Reposition | `piu_uno_reposition` in `frasi.hpp` |

## T'au

| Regola | Prova |
|---|---|
| Markerlight X: segna fino a X unità nemiche in tessere esplorate, al massimo un segnalino ciascuna | `markerlight` in `fazioni.hpp` |
| Il prossimo Attack, Push Attack o Suppress T’au contro l’unità segnata ignora la Distance (la gittata resta), poi il segnalino si toglie, a segno o no | `markerlight_distanza` in `fazioni.hpp` |
| Il segnalino si toglie anche quando l’unità segnata si sposta con una sua azione | `markerlight_si_toglie` in `fazioni.hpp` |
| Il segnalino si toglie a ogni pedina che si sposta con una Group Move: è un’azione dell’unità | `markerlight_group_move` in `fazioni.hpp` |

## Chaos

| Regola | Prova |
|---|---|
| Favor: 1 per ogni azione (anche Dark Pact e quelle di Inspire; Assault vale una); rialzarsi e Hunker Down no; alcune carte danno 2 con Wrath; oltre 5 resta 5 | `favor_guadagno` in `fazioni.hpp` |
| Il Favor torna a 0 alla fine del turno | `favor_fine_turno` in `fazioni.hpp` |
| Dark Pact, una volta per turno: prima il suo Favor, poi i Mark su una tua unità: 1 con 3 o 4, 2 con 5 o più; mai divisi | `dark_pact` in `fazioni.hpp` |
| I Mark vanno solo su un’unità che può salire al passo successivo e non è in rotta; ne può avere più del necessario | `marks_bersagli` in `fazioni.hpp` |
| Ogni colpo che costa una carta toglie anche 1 Mark; in rotta o fuori dal tavolo li perde tutti | `marks_persi` in `fazioni.hpp` |
| Ascensione a fine round: un’unità con tutti i Mark richiesti toglie ogni Mark, le sue carte diventano quelle nere, ovunque siano, e se è soppressa si rialza; i Cultists salgono con tutte e due le squadre | `ascensione` in `fazioni.hpp` |
| Al massimo 3 Ascensioni a partita, nell’ordine della carta; alla seconda e alla terza si sceglie una sola unità | `ascensione_tre` in `fazioni.hpp` |
| Le carte nere con la riga «Its action gains 2 Favor» (Wrath) danno 2 Favor; oltre 5 il segnalino resta su 5+ | `favor_due` in `frasi.hpp` |
| Ascensione: una carta già uscita dal gioco resta fuori anche come carta nera | `ascensione_uscite` in `frasi.hpp` |

## Aeldari

| Regola | Prova |
|---|---|
| Portal (Rangers, Wayseer, Farseer): apre un Portal nella tessera dell’unità (il Wayseer in una con una tua unità Control) o ce ne sposta uno; mai su un obiettivo, uno per tessera, al massimo 5 | `portale_aeldari` in `fazioni.hpp` |
| Le tessere con un Portal sono adiacenti per Move, Stalk e Lead: attraversare costa 1, poi si può continuare; il nemico non può usarli | `portale_passare` in `fazioni.hpp` |
| Solo un’unità può passare da un Portal ogni turno, e una sola volta | `portale_una_al_turno` in `fazioni.hpp` |
| Foresight (Farseer, con Stratagem): pesca 2 carte, poi rimettine 1 dalla mano in cima al mazzo | `foresight` in `fazioni.hpp` |
| Portal X (Wayseer, con Warp): l’azione Portal fino a X volte di fila, ogni volta in una tessera diversa con una tua unità Control | `portale_x` in `fazioni.hpp` |
| Exarch con Wrath: delle unità che agiscono col suo Inspire ne scegli una, e solo quella ha +1 sul dado d’attacco | `exarch` in `fazioni.hpp` |
| Attraversando un Portal si può uscire in una tessera con un nemico, anche dentro Assault e Backstep | `portale_su_nemico` in `frasi.hpp` |
| Nessun’altra azione passa da un Portal: né Guide, né Scout, né Charge | `portale_nessun_altro` in `frasi.hpp` |
| Chi entra in campo da un Portal è l’unità che passa in quel turno: nessun’altra può passare | `portale_dalla_recluta` in `frasi.hpp` |
| Con Lead l’unità e tutte quelle che la seguono passano insieme dal Portal | `portale_lead` in `frasi.hpp` |
| Il Farseer apre e sposta Portal solo con Warp sul dado | `portale_farseer` in `frasi.hpp` |
| Il Wayseer usa la tessera di una tua unità Control: una in rotta non conta *(Un’unità in rotta conta come fuori dal tabellone: non dà nessuna abilità.)* | `portale_wayseer_rotta` in `frasi.hpp` |

## Tyranids

| Regola | Prova |
|---|---|
| Synapse: i Warriors la danno entro 1 tessera, Zoanthrope, Lictor e Hive Tyrant entro 2, a ogni squadra e a chi non ne ha; basta una pedina dell’unità | `synapse` in `duemazzi.hpp` |
| Fuori Synapse una carta Troop può solo rialzare una pedina, fare Hunker Down o una Group Move 1 verso chi dà Synapse, con tutte le pedine non soppresse; niente Together | `fuori_synapse` in `duemazzi.hpp` |
| Sergenti, Hive Tyrant e Carnifex non hanno bisogno di Synapse; i Von Ryan’s Leapers agiscono normalmente ma perdono Stealth | `senza_synapse` in `duemazzi.hpp` |
| Spawn X mette fino a X pedine della brood, ognuna in una tessera con una sua pedina (A: Termagants, B: Hormagaunts), e prende 1 carta Troop di quella squadra: in mano col Spawn di un sergente, negli scarti col Spawn della brood | `spawn` in `duemazzi.hpp` |
| Synaptic Surge (Hive Mind, con Warp): ogni sergente e ogni pedina Troop della sua squadra nella sua tessera può muovere di 1, o restare; una soppressa si rialza; per il round tutte le unità Troop sono in Synapse | `surge` in `duemazzi.hpp` |
| Una brood non ha mai più di 3 pedine | `spawn_tre` in `frasi.hpp` |

## Astra Militarum

| Regola | Prova |
|---|---|
| Trench: un segnalino sulla pedina che agisce e, se è lì, sull’altra della sua unità: +1 Defense, non si sommano; lo perde chi si muove o è mosso | `trench` in `fazioni.hpp` |
| Vox: solo i Guardsmen ne hanno bisogno; i Commissari A e B la danno alla loro squadra entro 1 tessera; una pedina più lontana è in Vox se l’altra lo è ed è nella sua tessera o in una adiacente | `vox` in `duemazzi.hpp` |
| Fuori Vox i Guardsmen agiscono normalmente, ma senza Together e senza niente dal loro Commissar: né Force, né Ready, né la seconda pedina di Muster | `vox_senza` in `duemazzi.hpp` |
| Order X: fino a X azioni con i Guardsmen della squadra entro 1 tessera da chi ordina; ognuna è un movimento o un’azione di combattimento stampata su una carta che hai in mano e che resta in mano; niente Control né azioni doppie | `order` in `duemazzi.hpp` |
| Order: se l’unità è soppressa, una delle X azioni rialza una pedina | `order_soppressa` in `duemazzi.hpp` |
| Order vale solo per le pedine entro 1 tessera da chi ordina; quello del Lord Commander (Wrath, Order 4) raggiunge ogni pedina Guardsmen di entrambe le squadre | `order_distanza` in `duemazzi.hpp` |
| Muster X mette la seconda pedina della squadra, se manca, nella tessera del suo Commissar o della prima pedina (che deve essere in Vox), poi è un Bolster X della squadra; se la prima è in rotta o fuori, niente pedina e le carte vanno in mano | `muster` in `duemazzi.hpp` |
| I Commissari e le unità Control nella loro tessera non si possono sopprimere | `commissar_control` in `duemazzi.hpp` |
| Order: anche un attacco ordinato ha il dado di Together | `order_together` in `frasi.hpp` |

## Due mazzi

| Regola | Prova |
|---|---|
| Tyranids e Astra Militarum: a ogni round si pescano 3 carte dal Troop deck e 1 dal Leader deck | `mazzi_due` in `duemazzi.hpp` |
| Ogni mazzo ha i suoi scarti: quando un mazzo finisce si rimescolano solo i suoi | `mazzi_scarti` in `duemazzi.hpp` |
| Le Fog of War stanno tutte nel Troop deck | `mazzi_fog` in `duemazzi.hpp` |
| Command e Recon pescano solo dal Troop deck | `mazzi_command` in `duemazzi.hpp` |
| Relay X pesca fino a X carte dal Leader deck, giocabili nel turno | `mazzi_relay` in `duemazzi.hpp` |
| Bolster prende carte di tutti e due i mazzi, Leader e Troop, mescolate come vuoi (con Bolster 4 anche quattro sergenti); una lettera di squadra lo limita alle carte di quella squadra, sergente compreso | `mazzi_bolster` in `duemazzi.hpp` |
| Support prende solo carte Troop, e così la carta che arriva con uno Spawn | `mazzi_support` in `duemazzi.hpp` |
| Un sergente con pedina in rotta conta come fuori dal tabellone: niente Synapse o Vox e nessuna azione delle sue carte; reclutare non toglie la rotta, giocare la carta la toglie e basta | `sergente_rotta` in `duemazzi.hpp` |
| Lost Synapse entra nel Troop deck appena non hai in campo, non in rotta, nessuna pedina Warriors, Zoanthrope, Lictor o Hive Tyrant | `lost_synapse` in `duemazzi.hpp` |
| Low Morale entra nel Leader deck appena non hai in campo, non in rotta, nessuna pedina Commissar | `low_morale` in `duemazzi.hpp` |
| Low Morale ha iniziativa 0 e, quando ce l’hai in mano, devi offrirla | `low_morale_offerta` in `duemazzi.hpp` |
| Una Low Morale pescata durante il turno non fa niente e a fine turno va negli scarti | `low_morale_turno` in `duemazzi.hpp` |
| Se quando la peschi c’è di nuovo un sergente in campo, Low Morale si toglie dal mazzo e peschi un’altra carta dallo stesso mazzo | `low_morale_esce` in `duemazzi.hpp` |
| La Low Morale puntata va negli scarti come ogni puntata, ed esce la volta dopo che la peschi | `low_morale_puntata` in `frasi.hpp` |

## Più pedine

| Regola | Prova |
|---|---|
| Le pedine di un’unità condividono le carte: una carta agisce con una sola | `pedine_una` in `duemazzi.hpp` |
| Senza più carte, un colpo toglie la pedina colpita; l’ultima pedina va in rotta | `pedine_colpo` in `duemazzi.hpp` |
| Un secondo colpo sulla stessa pedina nello stesso turno toglie anche la pedina, se l’unità ne ha un’altra in campo | `pedine_due_colpi` in `duemazzi.hpp` |
| Ogni pedina si sopprime da sola; l’unità agisce solo se più della metà delle pedine in campo è pronta, altrimenti le sue carte le rialzano, una per carta | `pedine_meta` in `duemazzi.hpp` |
| Group Move X muove tutte le pedine dell’unità, ciascuna fino a X tessere; puoi lasciarne dove sono; quelle soppresse non si muovono | `group_move` in `duemazzi.hpp` |
| Dentro Assault e Backstep si muove solo la pedina che attacca | `pedine_assalto` in `duemazzi.hpp` |
| Together: le pedine della stessa unità nella tessera e adiacenti, non soppresse, danno +1 Defense e +1 dado; ai Guardsmen con due, alle broods la Defense con due e il dado con tre | `together` in `duemazzi.hpp` |
| Il +1 Defense di Together non vale contro Blast, Bomb e Grenade; contro una carica o un attacco fatto entrando vale solo con due pedine nella tessera colpita | `together_blast` in `duemazzi.hpp` |
| Un attacco sulla tessera tira una volta contro ogni pedina, anche della stessa unità | `pedine_tessera` in `duemazzi.hpp` |

## Come finisce

| Regola | Prova |
|---|---|
| Un obiettivo si controlla subito, anche a metà di un turno: chi lo raggiunge ha vinto | `fine_subito` in `fine.hpp` |
| Se i due giocatori raggiungono un obiettivo insieme, vince chi ha l’iniziativa | `fine_insieme` in `fine.hpp` |
| Chi resta senza carte unità in mazzo, mano e scarti perde, in ogni scenario; le carte in riserva non contano *(Contrasto: il rulebook dice che in Capture the flag vale come un Full Rout; vale la tabella delle fonti (perde).)* | `fine_senza_carte` in `fine.hpp` |
| Full Rout: il nemico non ha in campo nessuna unità Control che possa agire (tutte in rotta, Fallen o fuori); una soppressa conta ancora | `fine_full_rout` in `fine.hpp` |
| Full Rout: le unità che non sono Control, anche se in campo, non lo impediscono | `fine_controllo_solo` in `fine.hpp` |

## Scenario book

| Regola | Prova |
|---|---|
| Il traguardo di ogni scenario: punti obiettivo, reliquie, punti vittoria, carte evacuate o stelle, per ciascun giocatore | `sb_obiettivi` in `scenari.hpp` |
| Capture the flag: vince chi per primo controlla tessere che valgono i punti richiesti dallo scenario | `sb_cattura` in `scenari.hpp` |
| 3 The bastion: un obiettivo preso dall’attaccante non si può riprendere | `sb_bastione_presa` in `scenari.hpp` |
| 3 The bastion: a fine round il difensore segna 1 punto per tessera obiettivo tenuta (al massimo 3); a 15 vince; l’attaccante vince appena controlla 2 dei 3 obiettivi | `sb_bastione_punti` in `scenari.hpp` |
| 4 e 10 The beacon: finché controlli il faro, ogni altro Control lì (solo il giocatore 1) aggiunge una stella che vale 1 punto; chi prende il faro ha le sue stelle | `sb_faro` in `scenari.hpp` |
| 5 e 11 Salvage: una reliquia presa non si può riprendere, neanche con Despoil | `sb_reliquie` in `scenari.hpp` |
| 11 The drifting hulk: quando tutte le reliquie sono prese e nessuno è arrivato al traguardo, vince chi ne ha di più; a parità chi ha l’iniziativa *(Lo scenario book scrive «se ognuno ne ha 4, vince chi ha l’iniziativa».)* | `sb_reliquie_parita` in `scenari.hpp` |
| Il Full Rout non chiude gli scenari 5 e 8; nel 9 non lo chiude quello del difensore (quello dell’attaccante sì) | `sb_full_rout_non_chiude` in `scenari.hpp` |
| 8 The shield generators: a fine round ciascuno segna i punti obiettivo che controlla; a 18 vince, se ci arrivano insieme chi ne ha di più, a parità chi ha l’iniziativa | `sb_supremazia` in `scenari.hpp` |
| 9 Evacuation: dalla round 4, a fine round, se il difensore controlla la Pad può togliere dal gioco 1 carta di un suo lì, non soppresso né in rotta: dagli scarti o, se non ne ha, dal mazzo (poi mescolato); finite le carte dell’unità la pedina esce | `sb_evacuazione` in `scenari.hpp` |
| 9 Outnumbered: l’attaccante prende un obiettivo anche con nemici sulla tessera, se ha più unità di loro (quelle in rotta o Fallen non contano) | `sb_in_inferiorita` in `scenari.hpp` |
| 9 Landing zone: finché il difensore controlla la Pad, le sue reclute possono entrare anche lì | `sb_pad` in `scenari.hpp` |
| 15 The high ground: a fine round, se l’attaccante controlla meno di 2 colline, il difensore prende 1 stella, e nessuna unità viene colpita; con 5 stelle vince | `sb_stelle` in `scenari.hpp` |
| 15: il difensore non controlla mai una collina; il suo Control toglie solo il segnalino dell’attaccante; l’attaccante la prende anche con nemici sopra | `sb_colline_difensore` in `scenari.hpp` |
| Colline (12-15): da collina a collina la Cover del bersaglio non conta, da qualsiasi altra tessera sì | `sb_colline` in `scenari.hpp` |
| Due segnalini d’ingresso: la squadra A entra da uno e la B dall’altro; le altre unità scelgono | `sb_due_ingressi` in `scenari.hpp` |

## Tenute dal programma attorno al motore

| Regola | Prova |
|---|---|
| Chi ha Low Morale in mano deve puntare quella | `prove/regole.mjs` |
| Low Morale e Lost Synapse si offrono da sole per l’iniziativa, e l’altro giocatore non viene avvisato | `prove/regole.mjs` |
| Scarti, riserva e carte rimosse dell’avversario si possono guardare; la mano no *(il rulebook fa guardare anche il mazzo: online resta nascosto, vedi DOMANDE.md)* | `prove/regole.mjs` |
| Le carte puntate restano coperte finché non hanno puntato tutti e due | `prove/tre_finti.mjs` |
| Mappe, coperture, obiettivi e partenze dei 15 scenari sono quelli dello scenario book | `strumenti/estrai_mappe.mjs` |
| Ogni azione stampata sulle carte e ogni riga del dado è quella del motore, con gli stessi numeri | `prove/carte_righe.mjs` |
