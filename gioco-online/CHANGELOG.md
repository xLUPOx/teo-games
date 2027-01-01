# Modifiche

## 0.8.0 · Giro 8: prova generale
Quindici partite intere giocate nel browser cliccando (tutti i 15 scenari, tutte le 9 fazioni, in tre finestre e contro il bot, da Player 1, Player 2 e spettatore, su PC, tablet e telefono, in chiaro, scuro e daltonici).
- Portatile basso (per esempio 1366×650): la mano dell’avversario sta di fianco alla mappa invece che sopra, e la mappa è più grande; il cartello del round è una striscia e non copre tutto il riquadro.
- Scelta della carta da perdere con una, due o tre carte: il pannello è stretto quanto serve e la mappa si vede.
- Telefono: chi guarda vede le carte dell’avversario grandi abbastanza da leggerle; «mano vuota» sta nello schermo.
- Tocco: mazzi, ✕ e bottoni piccoli rispondono su un’area più alta del disegno; la carta in mano non resta sollevata sopra i mazzi.
- Tablet in verticale: il tavolo è disposto come sul telefono, con la mappa grande e le carte in mano che si leggono (prima la mappa era un francobollo e le carte larghe 68 punti); nella revisione le scritte non si accavallano.
- Telefono girato di lato: il tavolo chiede di girarlo in verticale (prima la mappa era illeggibile). Finestre e documenti restano usabili.
- Il bottone «Regole» non si stringe più a «Reg…» quando divide la riga con il bottone di un effetto.
- Rivedi: le tue carte stanno in basso, dalla tua parte (anche contro il bot dall’elenco delle partite).
- Testi: «1 punto», «1 carta», «1 partita» al singolare; a fine partita si dice chi ha finito le carte invece di «l’avversario»; in sala d’attesa «stai scegliendo» di te; la mossa saltata di una Synaptic Surge è scritta una volta, con l’unità, in italiano.
- Istruzioni (LEGGIMI): come tenerlo sul PC e passare a una versione nuova senza perdere le partite.
- Prova nuova: `prove/prova_generale.mjs` (le quindici partite, con un controllo di ciò che si vede: testi tagliati o fuori schermo, bottoni sovrapposti, bersagli per il dito troppo piccoli, singolari e righe doppie).

## 0.7.0 · Giro 7: memoria
- **Rivedi.** Una partita finita si rivede passo per passo, come la vede chi guarda (tutte e due le mani): avanti, indietro, all’inizio, alla fine, la barra, un round, o da sola; anche coi tasti freccia e la barra spaziatrice. Si apre da «Partite salvate», dalla finestra di fine partita o da un file scaricato prima («Rivedi una partita da un file»).
- **Partite salvate.** Di ogni partita finita si legge chi ha vinto, a che round, quanto è durata e quanti moduli ha.
- **Rapporto.** I numeri di una partita (punti, iniziativa, azioni, tiri e quanti a segno contro quanti attesi, carte perse, Fate Die, punti a fine di ogni round, unità) e le risposte dei moduli; si scarica come testo.
- **Riepilogo di tutte.** Chi ha vinto, fazioni, scenari, livelli del bot e tutte le risposte dei moduli, raccolte per domanda; si scarica come testo. Sono numeri da leggere: il bilanciamento non è cambiato.
- Corretto: quando il gioco faceva una domanda subito dopo una perdita, la cronaca scriveva due volte «perde una carta».
- Il modulo di fine partita non perde quello che hai scritto se chiudi la finestra per guardare il rapporto o rivedere la partita.
- Corretto: muovendo un gruppo verso una tessera quasi piena restavano accese anche le pedine che non ci potevano più entrare; ora, quando la tessera è piena, restano accese solo quelle già scelte e sotto la mappa si legge quanti posti restano.
- Sul telefono il riepilogo si legge intero (le colonne si stringono); la mano vuota dell’avversario si scrive «mano vuota» e non va più su tre righe.
- Un tiro con più dadi si legge «esce 2 e 4» invece di «esce 2 4».
- Mentre i dadi rotolano non resta più scritto «Tira Bot normale…» sopra il risultato.
- In chiaro con i colori per daltonici la scritta «Colpito!» è un po’ più scura, per leggerla meglio.
- Il testo da copiare (versione nel browser) tiene le colonne allineate; su uno schermo basso la barra della revisione sta su una riga sola; con una o due partite salvate l’elenco sta al centro.
- Prove nuove: `prove/rivista.mjs` (partite intere rigiocate passo per passo, cronaca identica riga per riga) e `prove/memoria.mjs` (le schermate, su PC e telefono). `prove/bellezza.mjs` controlla i contrasti anche di queste schermate e si lancia a parti (`tessere`, `pagine`, `tavolo`, `memoria`, anche un tema per volta); `prove/controlli_mirati.mjs` ha il caso della tessera piena.

## 0.6.0 · Giro 6: il bot a tre livelli
- Contro il bot, in «Nuova partita» si sceglie quanto è bravo: **Facile**, **Normale** (di partenza) o **Difficile**.
- Facile: offre per l’iniziativa come il normale, ma in turno guarda una carta alla volta e sceglie fra le tre mosse che gli sembrano migliori.
- Normale: il bot del simulatore, che prepara la mano (per esempio mira prima di sparare).
- Difficile: guarda avanti. Prova le sue mosse, e la carta da offrire per l’iniziativa, giocando il seguito 16 volte con le tue carte distribuite a caso fra mano e mazzo.
- Il bot non vede la tua mano: prima di pensare la rimescola col tuo mazzo. Il bot del simulatore, così com’era, la guardava.
- Il bot ora prende le reliquie libere: quello del simulatore spesso le lascia anche standoci sopra. A livello Normale, in 60 partite per scenario, le reliquie lasciate lì scendono dal 50% al 3% (scenario 5) e dal 65% al 5% (scenario 11), e le partite durano in media 12 e 18 round invece di 19 e 22. Vale quando il bot gioca contro una persona; fra bot resta quello del simulatore.
- Su 200 partite con lati e fazioni alla pari, Normale batte Facile 163 a 37 e Difficile batte Normale 134 a 66.
- Versione nel browser: il bot pensa in un secondo filo, così la pagina non si blocca (su un telefono rallentato di 4 volte il blocco più lungo scende da 1,1 a 0,25 secondi, come col bot normale).
- Il menu della velocità si chiama «Velocità bot»; nella creazione della partita su PC le scelte stanno tutte a video.
- Un clic su un’azione stampata sulla carta ridisegna lo schermo una volta sola: il clic più lento scende da 100-106 ms a 89 ms.
- A partita finita un Fate Die mai tirato non resta coperto: il tavolo dice le stesse cose della partita rivista (una prova lo segnalava circa una volta su quindici).
- Prove nuove: `prove/livelli.mjs` (200 partite fra due livelli) e `prove/non_bara.mjs` (rimescolando le tue carte coperte la mossa del bot non cambia).
- Corretto il simulatore di rete delle prove (`strumenti/filo.mjs`): a volte consegnava i dati fuori ordine, cosa che una connessione vera non fa.

## 0.5.0 · Giro 5: online che non si rompe
- Ogni mossa dice su quale stato è stata decisa: da una seconda scheda, da una linea lenta o da un doppio clic non può più valere per uno stato diverso (il programma risponde che la partita è andata avanti).
- Una linea che muore senza chiudersi (il telefono che cambia rete) viene notata in meno di 25 secondi e la pagina si ricollega da sola; tornando sulla pagina o in rete controlla subito.
- Dopo due tentativi falliti col WebSocket passa alle richieste semplici; se falliscono anche quelle, riprova tutti e due.
- Un clic fatto a linea caduta parte al ritorno, dopo essere rientrati nella partita.
- Un doppio clic vale come un clic solo (fa eccezione la scelta delle carte da prendere, dove due clic sono due copie).
- Mentre una mossa è in viaggio il tavolo lo dice.
- Chi riapre il suo link torna subito al tavolo, senza riscrivere il nome; una finestra ricollegata non conta due volte.
- Contro il bot, il bot aspetta che tu sia al tavolo.
- Dopo un riavvio del programma i tiri si vedono ancora tutti; se il link pubblico è cambiato, chi ospita viene avvisato.
- Versione nel browser: due schede aperte sulla stessa partita restano in pari.
- Se l’altro giocatore non è collegato, sotto la mappa si legge che la partita lo aspetta.
- Avvisi sul telefono a tutta larghezza; «il link è cambiato» sta in alto, non copre le carte, e si chiude con un tocco.
- Telefono, a partita finita: il tasto «Risultato» riapre il riepilogo.
- Nella schermata di creazione non c’è più il riquadro vuoto sopra «Crea la partita».
- Regolamento nel gioco aggiornato alla tua ultima versione (voce «Eliminated»: un’unità già in rotta si sposta e basta, come il gioco faceva già).
- Prova nuova `prove/rotture.mjs` (linea tagliata o muta, scheda chiusa, due schede, rete lenta, doppio clic, riavvio a metà, bot, rete senza WebSocket).

## 0.4.0 · Giro 4: bellezza
- Tessere dipinte dal programma: sei disegni diversi per ogni valore di Copertura, tre colline, quattro tessere non attraversabili, tredici luoghi per gli obiettivi; ogni scenario ha il suo paesaggio e ogni tessera il suo tono.
- Pedine con spessore, ombra e bisello. Quando sono troppo piccole per il nome restano il disegno della carta, la Difesa e la lettera della squadra, più grandi; toccando una pedina nemica la riga ne dice il nome.
- Dadi in tre dimensioni (d10 e Fate Die) che rotolano e rimbalzano; un clic li ferma.
- Le carte si muovono tra mazzo, mano, giocate e scarti; la carta dell’avversario si vede mentre la gioca, con l’azione evidenziata; uno scoppio sulla pedina colpita.
- Suoni (carte, dadi, colpi, pedine, turno, vittoria), fatti dal programma: si spengono col bottone «Suoni».
- Segni di ingresso delle reclute più grandi, con una freccia.
- Telefono: round, punti, iniziativa e il tuo Fate Die in alto; i mazzi su una riga sola.
- La striscia del round e del turno passa sopra l’intestazione, non più sopra la mappa.
- Prima schermata: un ventaglio di cinque eroi presi dalle carte, ogni volta di fazioni diverse.
- Colori corretti dove il contrasto non bastava, anche per il daltonismo.
- Le tessere si dipingono un attimo dopo il clic: lo schermo risponde subito anche a una partita nuova.
- Tra due tiri di fila la finestra dei dadi si chiude un attimo prima di riaprirsi, così si vede che è un altro tiro.
- Prove nuove `prove/bellezza.mjs` e `prove/suoni.mjs`.

## 0.3.1 · Le regole cambiate la notte del 1 gennaio
- Scenario 15, The high ground: niente più colpo a fine round; D2 parte esplorata anche per il Player 1. La stella resta: con 5 vince il Player 2.
- Bolster prende carte di tutti e due i mazzi, Leader e Troop, in qualunque misto; Support (e la carta che arriva con uno Spawn) solo Troop.
- Scout può tornare sulla tessera appena lasciata.
- Un’unità già in rotta, colpita di nuovo, si sposta e basta.
- Low Morale e Lost Synapse si offrono da sole per l’iniziativa. All’altro giocatore non viene più detto che hai già offerto.
- Rulebook e scenario book nel pannello dei documenti sono quelli nuovi.
- Le partite salvate con la 0.3.0 possono non riaprirsi, se ci era capitato uno di questi casi.

## 0.3.0 · Giro 3: fluidità e chiarezza
- Col mouse l'azione si clicca direttamente sulla cella della carta in mano (carta e azione in un clic solo).
- Dopo la cella si può toccare subito la casella o il bersaglio, quando ci può arrivare una sola pedina o da una sola entrata.
- Quando una cella ha due effetti (Move o Group Move, le due armi di Reposition) è già scelto quello normale; gli altri restano sui bottoni.
- Due pedine uguali della stessa squadra, nello stesso posto e nello stesso stato, sono una scelta sola: il gioco non chiede quale.
- Ogni clic che non fa nulla di visibile risponde: dice perché, o che cosa toccare adesso; un avviso vecchio sparisce al clic dopo.
- «Crea la partita» risponde subito mentre prepara la partita.
- Telefono: la carta scelta va sopra la mano e la mappa si stringe per restare intera, con la riga accanto alla carta; i 15 scenari stanno su due colonne; i documenti a tutto schermo con intestazione bassa; tolta la fascia vuota sopra la mappa di anteprima.
- Riscegliere l'azione già scelta non è un errore: nota verde invece dell'avviso rosso.
- Corretta una riga del dado in mano che si accendeva con il simbolo sbagliato.
- Prova nuova `prove/giro3.mjs`.

## 0.2.0 · Giro 2: tutto il gioco
- I 15 scenari e le nove fazioni, con tutte le azioni, i segnalini e le schede di Orks, Drukhari e Chaos.
- La persona sceglie anche dove il simulatore decideva da solo (compreso l'ordine delle carte di Inspire e Force).
- Bottoni per gli effetti che nessun clic sulla mappa distingue, e per i bersagli non in campo.
- In preparazione, quando della stessa squadra si sceglie la seconda carta, il titolo lo dice.
- Carte e gioco controllati una per una; Termagants e Hormagaunts seguono la carta.
- Corretti giocando: bottone «Offri» che si spostava, bottoni di troppo, casella scelta che sembrava toccabile, bottoni nascosti sotto la carta grande.
- `REGOLE.md`: una riga per ogni regola del rulebook e dello scenario book, con la sua prova automatica.
- Corrette quattordici differenze dal rulebook e dallo scenario book nel motore online (elenco in `DOMANDE.md`), tra cui la scelta del +1 dell’Exarch; le ultime tre: il Drop Pod non atterra mai su un obiettivo, niente Despoil su un obiettivo che non si riprende più, in Evacuation conta anche l’unità che entra.
- Nel registro Inspire, Force, Markerlight, Oath, Poison, Dark Pact e Fighting Juice dicono il bersaglio giusto.
- 200 partite a caso fatte coi clic della pagina: tutte finite, nessuna mossa rifiutata.
- Sicurezza: un messaggio rotto non chiude più il programma; un secondo avvio dice che il gioco è già acceso.
- Schermate: in preparazione si vedono tutte le carte; «Crea la partita» non copre più le fazioni; la scritta del round sta in alto; la finestra dei dadi non copre il bersaglio; con Lead non si spuntano più compagni di quanti ne stanno nella tessera.
- Dadi: l’esito resta leggibile anche con «riduci movimento» attivo nel sistema (prima spariva subito), e il secondo clic di un doppio clic su «Tira i dadi» non finisce più sulla mappa (prova nuova `prove/tiro.mjs`).

## 0.1.0 · Giro 1: il prototipo
- Partita online tra due giocatori con link per amico e spettatore, o contro il bot; Space Marines e Necrons, scenari 1, 2 e 4.
- Si gioca cliccando l'azione sulla carta; i dadi partono solo al clic; segnalini automatici; annulla finché non si tirano dadi o non si vedono carte nuove.
- Salvataggio a ogni passo, JSON rigiocabile e racconto a fine partita, modulo di fine partita, regolamento e carte consultabili, modi chiaro, scuro e daltonici.
- Zip con avvio a doppio clic; versione contro il bot in un artifact.
- Corretti dopo le schermate: nomi nel registro, mappa che si spostava, pulsanti nascosti, pannello delle reclute, bottone di creazione fuori schermo.

## 0.0.1 · Giro 0 in corso
- Cartella del progetto, fonti e simulatore verificato con i controlli 1 e 2.
- Ponte fra gioco e motore (`api.cpp`) compilato in WebAssembly, con le scelte di chi gioca.
- Le carte del gioco sono quelle della pagina delle carte, identiche al pixel.
