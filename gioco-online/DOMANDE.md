# Domande e contrasti tra le fonti

Qui finiscono i punti in cui le fonti non coincidono, le letture che il motore fa dove le regole tacciono e le scelte prese senza chiederti.

## Contrasti già noti (vale la fonte indicata)

| Punto | Vale |
|---|---|
| Il rulebook parla di quattro scenari, tabelle D/S, pedine tutte sulla tessera di entrata | Scenario book: 15 scenari, mazzo base più le aggiunte, pedine dove le segna la mappa |
| Capture the flag con una fazione rimasta senza carte unità | Chi non ha più carte unità in mano, mazzo e scarti perde, in ogni scenario |
| Full Rout | Vince anche con meno punti; non chiude gli scenari 5 e 8; nel 9 quello del difensore non chiude |
| Quick reference (30 dicembre: niente Flying, valori vecchi, vecchi obiettivi di quattro scenari) | Carte, rulebook e scenario book |
| `data.hpp` ha i mazzi del 30 dicembre | Si passa sempre `mazzi_approvati.txt` (31 dicembre) |

## Scelte prese senza chiedere

- (nessuna che cambi regole o carte)
- Un giocatore non vede la composizione del mazzo dell'avversario (direbbe che cosa ha in mano): vede solo quante carte, gli scarti, la riserva e le carte rimosse.

## Letture del motore dove le regole tacciono (le `DEFAULT` del simulatore, lasciate come sono)

- Le azioni Suppress non sono azioni d'attacco (contano per il WAAAGH!).
- Un'unità in rotta non dà Synapse né Vox, non fa da guardia, non porta dentro reclute e non protegge con un Commissar.
- Low Morale Astra Militarum: vale anche se sul tabellone non c'è nessun Commissar.
- Un attacco contro una tessera colpisce ogni unità per conto suo (le guardie del corpo non si mettono in mezzo).
- Overwatch che ferma una pedina in una tessera piena: come per le mine, torna all'ultima tessera prima.
- Tiranidi: le reclute Swarm entrano alla tessera di un sergente; fuori Synapse una carta Swarm può solo muovere di 1 verso chi le dà Synapse (rialzarsi e Hunker down restano possibili: non sono azioni).
- Order X: un'azione per pedina per il bot (la persona può darle tutte alla stessa).
- Explore X senza Fog of War in mano: resta solo lo Scout.
- Un sergente non ha tessera: la sua Distanza si conta dalla tua unità più vicina.
- Muster X: niente viene messo finché la prima pedina è fuori dal tabellone, in rotta o a terra.
- Chaos: rialzarsi e Hunker down non danno risorsa.
- WAAAGH!: contano solo le unità nemiche bersagliate (un attacco al solo Portal non ne dà).
- Scenario 2: un'unità con più pedine segna 1 punto se una sua pedina pronta è su un obiettivo controllato.
- Un Warboss che entra con il WAAAGH! carica per primo.
- Ride Through non dà Pain (è scritto tra le scelte del simulatore). Il rulebook dice «per ogni azione di attacco che colpisce».
- Un Control nemico su un Portal richiede, come ogni Control, di aver esplorato la tessera.
- Il Markerlight si toglie quando l’unità si sposta con una sua azione: resta se la sposta il Lead o il Guide di un’altra.
- Un’unità fuori dal tabellone la cui carta non ha nessuna azione possibile non può entrare (resta solo Hunker Down).

## Contrasti trovati costruendo il gioco

| Punto | Carta | Simulatore | Nel gioco online |
|---|---|---|---|
| T’au Broadsides (arma pesante, squadra B): dove partono | Lo scenario book li mette su HW | Il simulatore li mette sull’entrata della squadra B | Vale lo scenario book. Corretto anche nel simulatore il 1° gennaio, in un’altra chat |
| T’au Fireblade A e B: Guide | Guide 2 (A / B) e, con Warp, Guide 3 (A / B) | `mazzi_approvati.txt` riscrive la riga senza la lettera: Guide muove qualsiasi pedina T’au | Vale la carta: `motore/correzioni_dalle_carte.txt`, applicato dopo i mazzi approvati. Il simulatore ora lo fa con `carte_stampate.txt` |

| Tyranids, Termagants e Hormagaunts, carta con Group Move, attacco e Control | Tre azioni | Il simulatore ha una quarta azione «Group Move 1» non stampata | Vale la carta: tolta nel gioco online. Il simulatore ora lo fa con `carte_stampate.txt` |

## Dove il simulatore dava meno scelte della regola (online la persona ha la regola intera, il bot resta com’è)

- Overwatch: su qualsiasi tessera (il bot considera solo quelle vicine a un nemico).
- Mine X: anche una sola mina (il bot ne mette sempre due se può).
- Portal Aeldari: si può spostare un portale già aperto anche sotto il massimo. Portal Drukhari: si può chiudere quello sulla tessera dell’unità.
- Order X: le X azioni si possono dare tutte alla stessa pedina (il rulebook lo permette; il simulatore ne dà una per pedina).
- Flame: chi attacca sposta il bersaglio su qualsiasi tessera adiacente scoperta o controllata dal suo proprietario, o lo lascia dov’è.
- Lead: viene con l’unità chi vuoi tu (tutte le combinazioni).
- Inspire e Force con due carte: scegli tu quale ripetere per prima (il rulebook non fissa un ordine; il simulatore ne usa uno solo).

## Corretto nel motore online per seguire rulebook e scenario book

Il 1° gennaio un’altra chat ha portato nel simulatore del Project sei di queste correzioni (armi pesanti su HW, Markerlight con Group Move, Drop Pod, Control sul Portal, Despoil, unità che entra in Evacuation) e le carte di Fireblade, Big Boss e Termagants: vedi `claude/BILANCIAMENTO_REGOLE_CORRETTE.md`. Le altre sono solo nel motore online.

- Unità in rotta sulle mappe sfalsate: mai in avanti.
- Ride Through: il bonus Together conta come per le cariche, e colpisce solo nelle tessere in cui è davvero entrata.
- Markerlight X: si può segnare anche una sola unità.
- Dark Pact: si possono mettere più Mark di quelli che servono.
- Control: si può usare anche per chiudere un Portal nemico.
- Group Move fuori Synapse: solo verso la fonte di Synapse più vicina.
- Mine: tirano contro la Defense che l’unità ha in quel momento (Warp compreso).
- Group Move: il Markerlight si toglie a ogni pedina che si sposta.
- Exarch con Wrath: delle due unità ispirate scegli tu quale ha il +1 (il simulatore lo dava sempre alla prima).
- Wayseer e Haemonculus: la tessera di un’unità Control in rotta non vale, perché un’unità in rotta conta come fuori dal tabellone.
- Chaos, riga «Its action gains 2 Favor» (Wrath): chi gioca può usarla anche se in mano non ha ancora un Dark Pact, che potrebbe pescare nello stesso turno (il simulatore la offre solo quando il Patto è già possibile). Prova: `favor_due`.
- Drop Pod: le pedine nuove non entrano mai su un obiettivo, neanche se ci sta già una tua unità. Prova: `drop_pod`.
- Despoil: non si offre su un obiettivo che non si può più riprendere (le reliquie, The bastion). Prova: `sb_reliquie`, `sb_bastione_presa`.
- Outnumbered (scenario 9): conta anche l’unità che entra con quella carta. Prova: `sb_in_inferiorita`.

## Testi tuoi che non coincidono (nel gioco li mostro come sono, salvo il quick reference)

- Il rulebook dice che lo scenario book «holds four scenarios»: ora sono quindici. **Vuoi che aggiorni la frase nella tua pagina?** (non la tocco senza il tuo sì)
- Il quick reference dice che in Capture the flag e The beacon, alla Full Rout, vince chi ha più punti, e ha la tabella dei vecchi obiettivi. Nel pannello del gioco è mostrato corretto, con l'elenco delle correzioni in cima. **Vuoi che corregga anche la tua pagina?**

## Scelte del gioco online prese senza chiedere

- La versione contro il bot (artifact) salva le partite nel browser di chi gioca: su un altro dispositivo non ci sono.
- Il link pubblico (cloudflared) cambia a ogni avvio e non l'ho potuto provare da fuori.

## Giro 3: scelte prese senza chiedere

- Quando una cella ha due effetti parte già quello normale (Move invece di Group Move, la prima arma di Reposition); l’altro resta sul suo bottone. Mai se l’effetto costa Waaagh! o Pain.
- Due pedine uguali della stessa squadra, nella stessa tessera e nello stesso stato, il gioco le tratta come una scelta sola.
- Nel contare i «4 clic» non conto le scelte vere in più: quale pedina, quale entrata, quale strada, quale arma o effetto a pagamento, il dado di ogni bersaglio in più, spendere il Fate Die col Chaos. Sul telefono «muovi e spara» sono 5 tocchi (la carta in mano è troppo piccola per toccarne le celle).

## Regole del 1 gennaio: letture da confermare

- **Scout che torna.** Il rulebook dice «a tile it has just left»: ho letto «quella da cui sei appena uscito», quindi con Scout 3 puoi andare, tornare e ripartire, ma non chiudere un giro fino alla partenza. Tornare dov’eri è proposto solo se nel frattempo esplori qualcosa di nuovo. La tua decisione nel `SUMMARY` dice «la tessera da cui è partito»: è la stessa cosa per te?
- **Muster con la prima pedina fuori.** Il rulebook dice che le carte arrivano in mano «come Support»: Support prende solo Troop, quindi non puoi prendere la carta del Commissar. Va bene?
- **Partite salvate.** Quelle della 0.3.0 possono non riaprirsi se dentro era capitato uno dei casi cambiati.

## Giro 4: scelte prese senza chiedere

- **Suoni.** Li crea il programma: il pacchetto Kenney «Casino Audio» (CC0) da qui non si scarica. Se lo vuoi, allega lo zip e li sostituisco.
- **Paesaggi.** L’ambiente di ogni scenario (sotterraneo, santuario, fango, cenere…) l’ho scelto dal suo racconto. È solo disegno: Copertura, colline e tessere non attraversabili sono quelle dello scenario book.
- **Pedine piccole.** Quando il nome non si leggerebbe restano disegno, Difesa e lettera della squadra; il nome si vede toccando la pedina.
- **Carta dell’avversario.** Si vede per meno di due secondi mentre la gioca (era già scritta nel registro).
- **Prima schermata.** Sotto i bottoni c’è un ventaglio di cinque tue carte (l’eroe di cinque fazioni a caso), solo da guardare. Le carte non sono toccate.

## Giro 5: scelte prese senza chiedere

- **Chi se ne va.** La partita aspetta senza scadenza; chi resta lo legge sotto la mappa.
- **Contro il bot.** Il bot si ferma finché non torni.
- **Doppio clic.** Vale come un clic solo, ovunque tranne quando si prendono carte dalla riserva (due clic, due copie).
- **Link pubblico.** È gratuito e senza account, e cambia a ogni riavvio del programma: chi ospita viene avvisato e lo rimanda.
- **Risultato sul telefono.** A partita finita c’è un tasto «Risultato» sotto la mappa.

## Giro 6: scelte prese senza chiedere

- **I tre livelli.** Facile: in turno guarda una carta alla volta e sceglie fra le tre mosse migliori (la migliore una volta su due); l’offerta per l’iniziativa è quella del normale (con un’offerta a caso perdeva 188 a 12, troppo). Normale: il bot del simulatore. Difficile: guarda avanti su 16 modi di distribuire le tue carte, in turno e nell’offerta.
- **Che cosa sa il bot.** Quali carte hai fra mano e mazzo (e vede scarti e riserva), mai come sono divise.
- **Reliquie.** Il bot del simulatore le lascia spesso lì, e con Normale sarebbe stato visibile. Quando gioca contro una persona il bot del gioco, a tutti i livelli, usa i due pesi di `bot_reliquie.patch` (è nel Project, dall’altra chat). Fra bot resta quello del simulatore, così quelle partite restano identiche. Se vuoi che Normale giochi esattamente come il simulatore, è una riga.
- **Nomi.** «Bot facile», «Bot normale», «Bot difficile»; di partenza è normale.
- **Per i tuoi numeri di bilanciamento.** Il bot del simulatore, nel pensare, usa la divisione vera fra mano e mazzo dell’avversario. Succede di rado che cambi mossa (59 volte su circa 14.700 prove). Online l’ho nascosta; il simulatore è com’era, e non ho misurato se i risultati si spostano.

## Giro 7: scelte prese senza chiedere

- **Che cosa si rivede.** Solo partite finite (prima le mani sono segrete), viste come le vede chi guarda: tutte e due le mani. Chi le può rivedere: chi ha avviato il gioco (da «Partite salvate»), chi era alla partita (dalla finestra di fine) e chiunque abbia il file scaricato.
- **Un passo** è una mossa, una risposta a una domanda del gioco, un tiro di dadi o una scelta di preparazione. Le mosse annullate non compaiono.
- **Velocità da sola.** Un passo ogni secondo circa; quando si scoprono le carte dell’iniziativa aspetta che spariscano.
- **Riepilogo dei moduli** è il bottone «Riepilogo di tutte»: le risposte di tutte le partite raccolte per domanda, più chi ha vinto per lato, fazione, scenario e livello del bot. Conta solo le partite finite; i moduli anche di quelle a metà.
- **Rapporto e riepilogo** si scaricano come testo semplice (.txt), in italiano.
- **Nella versione artifact** le partite stanno nel browser di quel dispositivo: per portarle altrove c’è il file JSON.

## Giro 8: scelte prese senza chiedere

- **Portatile basso.** Fino a 720 punti di altezza, e da 1200 di larghezza, la mano dell’avversario sta di fianco alla mappa invece che sopra.
- **Rivedi.** Le carte in basso sono quelle di chi rivede la sua partita; contro il bot, dall’elenco, quelle della persona; fra due persone, dall’elenco o da un file, quelle del Player 1.
- **Dito.** Mazzi, ✕ e bottoni piccoli rispondono su un’area più alta del disegno; il disegno non cambia.
- **Tablet in verticale.** Usa il tavolo del telefono (fino a 1100 punti di larghezza, se è più alto che largo).
- **Telefono di lato.** Non c’è una disposizione fatta apposta: il tavolo chiede di girarlo. Se ti serve giocare in orizzontale, è un giro a parte.

## Domande

- **La tua pagina delle carte** nel glossario dice ancora che il Bolster 4 dei generali prende fino a 4 carte Troop oppure 1 Leader. Rulebook e gioco ora dicono «in qualunque misto». **Vuoi che aggiorni la frase nella tua pagina?**
- **Punti del difensore (The bastion).** La tabella del Control nel rulebook, e la tua scelta del 25 dicembre (`DUBBI_APERTI`, C11), dicono che il difensore non segna una tessera con un’unità nemica pronta o soppressa; la regola dei punti dello scenario book non ha questa condizione. Il gioco oggi segue lo scenario book. Quale vale?
- **Flame.** Oggi rialza un’unità soppressa e sposta anche chi non si può spingere (Dreadnought, Helbrute, Carnifex, Sentinels, Broadsides). Il rulebook vieta solo spinta e tiro. È quello che vuoi?
- **Ride Through e Pain.** Deve dare il punto Pain quando colpisce?
- **Due Commissari.** Dopo un colpo alla guardia di uno, oggi anche l’altro perde le guardie fino a fine turno. Deve valere per ogni Commissario da solo?
- **Carte dell’avversario.** Il rulebook dice che mazzo, scarti e riserva si possono guardare. Vedere il mazzo dell’avversario direbbe che cosa ha in mano (regola 6): online resta nascosto. Va bene?
