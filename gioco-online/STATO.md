# Stato dei lavori

Il prompt è nel Project: `claude/PROMPT_SONNET_5_6_GIOCO_ONLINE.md` (inizio: 31 dicembre 2026).
Sorgenti: repository GitHub `xLUPOx/teo-games`, ramo `gioco-online`, cartella `gioco-online/`.
Leggi questo file prima di riprendere: ciò che qui risulta fatto non si rifà.

## Decisioni di Matteo in questa chat

- 31 dicembre: si esegue il prompt partendo dal giro 0, un giro dopo l'altro.
- I sorgenti stanno nel repository `xLUPOx/teo-games`, ramo `gioco-online`, cartella `gioco-online/` (l'altra versione, fatta con Opus, è un lavoro separato e non si tocca).
- 1 gennaio: chi ha il link non deve poter entrare nel suo PC (risposto, e coperto da `prove/sicurezza.mjs`). Proposto un secondo avvio solo per la stessa rete Wi-Fi, senza link pubblico: si fa se lo chiede.
- `SUMMARY.md` del Project non si può modificare da questa chat (è troppo grande per leggerlo e riscriverlo per intero): il punto da aggiungere è in `claude/gioco_online/PUNTO_SUMMARY.md`.

## Scelte tecniche

- Motore: il C++ di `sim40k_bilanciamento`, copiato in `motore/`. Non si riscrive.
- Server: Node 22 + `ws`. Pagina: HTML, CSS e moduli JavaScript senza framework.
- Font: `@fontsource/saira-stencil-one` e `@fontsource/zilla-slab`.
- Prove nel browser: `playwright` con il Chrome del sistema.

## Giro 0 · Basi

### 0.1 Cartella, stato, fonti · FATTO
- Creata `gioco-online/` con `motore server pagina strumenti prove fonti`.
- Salvate in `fonti/` carte, rulebook, scenario book e quick (sha256 delle carte `bca36155…a63b`).
- Prova: la pagina delle carte, aperta in Chrome senza finestra, ha 256 carte: 228 normali, 17 nere del Chaos, 9 Fog of War, Lost Synapse e Low Morale. Schede: 3 (WAAAGH!, Pain, Dark Gods).

### 0.2 Simulatore, controlli 1 e 2 · FATTO
- I file sono stati ricopiati dal testo dei documenti del Project (non c'era uno zip allegato).
- Controllo 1 (`rules.cpp`): `7128 checks, 0 failed`.
- Controllo 2 (`set=v2 map=0 reps=25 seed=990000 mod=mazzi_approvati.txt`, 1800 partite, 6 minuti): SM 49, ORK 78, NEC 74, DRU 50, TAU 40, CHA 50, AEL 28, TYR 38, AM 45, Player 1 50,3%. Uguali ai valori del prompt.

### 0.3 mappe_e_mazzi.hpp e api.cpp · FATTO
- `motore/mappe_e_mazzi.hpp` è copiato da `pg.cpp` (mappe v2, modifiche ai mazzi, preparazione).
- `motore/api.cpp`: `nuova stato opzioni scegli bot` (più `carte catalogo mappa impronta impronta_pg`).
- `engine.hpp`: aggiunti i punti di scelta di chi gioca online (carta persa, guardia, casella di rotta/spinta/fiammata, ascensione, evacuazione, bombardamento, variante di partenza, entrata degli esploratori, Group Move pedina per pedina) e gli eventi per lo schermo. Senza una persona seduta il motore fa come prima.
- Dove il simulatore dava meno scelte della regola, la persona ha la regola intera (Overwatch, Mine, Portal, Order). Elenco in `DOMANDE.md`.
- Controllo 3: 2160 partite (15 mappe, 72 coppie, 2 semi) con `fp=`: IDENTICHE prima e dopo le modifiche.
- Controllo 1 dopo le modifiche: `7128 checks, 0 failed`.

### 0.4 WebAssembly · FATTO
- `sh motore/compila.sh` produce `motore.wasm` (844 KB, ziglang 0.17.1, 40 secondi).
- `prove/impronte.mjs`: 200 partite WASM contro il nativo ORIGINALE: 200 uguali, 0 diverse.
- `prove/flusso_online.mjs`: 15 partite bot contro bot giocate dai passi del gioco online: 15 uguali alla partita del simulatore.

### 0.5 Carte nel gioco · FATTO
- `strumenti/estrai_carte.mjs` prende stili, disegni e funzioni dalla tua pagina e li scrive in `pagina/carte/`; `pagina/carte.js` li usa. Unica modifica al tuo codice: `fit()` impagina le carte dentro un elemento.
- Tutte le carte del motore corrispondono a una carta della pagina (dati, azioni, potenziamenti, copie): 228 + 17 nere; più 9 Fog of War e 2 Low Morale.
- `strumenti/confronta_carte.mjs`: 259 fotografie (256 carte + 3 schede), 0 pixel diversi (carte a 360 px in entrambe).

### 0.6 Mappe dallo scenario book · FATTO
- `strumenti/estrai_mappe.mjs` legge i 15 scenari e li confronta col motore: caselle, Copertura, punti, colline, invalicabili, scoperte, controllate, entrate, aggiunte al mazzo, iniziativa e le pedine di partenza (810 partenze di prova). Scrive `pagina/scenari.json`.
- Una differenza vera trovata e corretta solo per le partite online (`BOOK`): i Broadsides T’au partono da HW (vedi `DOMANDE.md`). Dopo la correzione: 0 differenze.
- Riprovati: impronte 200/200, flusso online 15/15, regole 7128 con 0 errori.

### 0.7 STUDIO.md · FATTO
- Dieci soluzioni di interazione da sei ricerche in rete, una riga ciascuna, senza copiare grafica.

### 0.8 Stile e pagina /stile · FATTO
- `pagina/stile.css` (variabili: chiaro, scuro, daltonici sopra l'uno o l'altro), `pagina/segnalini.js`, `tessere.js`, `dadi.js`, `modi.js`, `stile.html` + `stile.js`. Tutto disegnato da zero; l'unica arte è quella delle tue carte.
- Confronto fatto a occhio con le pagine 3, 6, 7, 8, 9 di Normandy e 5, 6, 9, 11, 24 di Stalingrad: pedina a disco con disegno, nome a stencil, scudo Difesa, lettera di squadra; faccia Player 1 crema e Player 2 piena; soppressa a righe; controllo a due facce; entrata quadrata; bandiere con tanti cerchi quanti punti; iniziativa con alloro; mirino Overwatch; mina esagonale; fumo +2; faro; reliquia; stelle; bandiera di rotta; d10 nero; Fate Die.
- Prova: la pagina si apre senza errori nelle tre modalità, 74 unità con pedina più le 6 ascese del Chaos, nessuno scorrimento orizzontale a 390 px.
- Visto dopo le schermate e corretto: gettoni Pain/Favor che uscivano doppi (in quei blocchi della tua pagina i gettoni sono due), alloro storto, righe delle soppresse troppo coprenti.


### Dopo il Giro 0, sul motore (per la partita online)
- `api.cpp`: in più le chiavi di variante, le mosse annullabili e i `tipi` delle carte. Dopo le prime due: impronte 200/200, flusso online 15/15. Dopo `tipi`: solo ricompilato (le prove vanno rifatte a fine giro).

## Giro 1 · Prototipo · FATTO

Scelte tecniche: partita = seme + elenco delle scelte, salvata a ogni passo in `server/salvataggi/`; la chiave di chi ospita è lì dentro. La pagina è fatta di moduli in `pagina/`; il server manda a ciascuno solo la sua vista. Il seme fisso esiste solo per le prove (`avvia({seme})`).

- 1.1 Server (crea, entra, guarda, rientra) · FATTO: `prove/tre_finti.mjs` (con annulla, uno che cade e rientra, server riavviato), scenari 1, 2, 4: partite intere rigiocate uguali, 2245 messaggi senza una carta dell'altro, 17 mosse fuori turno respinte.
- 1.2 Schermate (home, crea con mappa, invito, attesa, preparazione) · FATTO e viste in Chrome.
- 1.3–1.5 Tavolo, giro intero e bot veloce · FATTO e provato in Chrome: `strumenti/pilota.mjs` clicca solo ciò che è acceso.
- Visto nelle schermate e corretto: pulsante dei dadi e caselle coperti dalla carta ingrandita (telefono), contatore sopra le tue carte nella scelta dalla riserva, «serve 11» quando basta un 10, «Confermi?» che restava acceso, pedine che uscivano ancora toccabili, striscia «Il tuo turno» che mangiava il tocco. Sul telefono la mappa ora si gira di un quarto, col proprio lato in basso.
- Schermate guardate: PC 1280×800 chiaro e scuro; telefono 390×844 chiaro e scuro+daltonici.
- 1.6 Salvataggi · FATTO (dentro `tre_finti` e `uscita_e_documenti`): annulla, rientro, riavvio del server non perdono nulla; il JSON scaricato, rigiocato, finisce uguale.
- 1.7 Uscita con modulo, documenti, tre modi, partite salvate · FATTO: `prove/uscita_e_documenti.mjs` 16/16.
- 1.8 Avvio, link pubblico, zip · FATTO salvo ciò che qui non si può provare: `avvia.sh` dalla cartella scompattata scarica cloudflared, tenta il link e, se non si apre, lo dice e continua (qui il link non può aprirsi: rete chiusa). `avvia.bat` e `avvia.command` non provati (nessun Windows né Mac). Zip da `strumenti/fai_zip.mjs` (768 KB, partita intera contro il bot giocata dalla copia scompattata). Senza WebSocket: `prove/senza_websocket.mjs` 5/5.
- 1.9 `prove/gioca_in_tre.mjs` · FATTO: partita intera in tre finestre (PC, telefono, spettatore), scenari 1, 2, 4: 11/11 controlli ciascuno, meno di un minuto l'uno.

- 1.8b Versione contro il bot in un artifact · FATTO: «Undaunted 40K», privato, https://claude.ai/artifact/UjMSotXYX4PGscHVLAeiXz (slug `e09094f2-46bd-42bc-8f2a-68b2c763c401`, versione `1798752457-4d55`). Sono 43 file fatti da `strumenti/fai_artifact.mjs <cartella>` (cartella `pubblica/`, non nel repository). Il «server» gira nella pagina (`artifact/rete-locale.js`), le partite restano in quel browser. Controllata nel visore vero: home, creazione, preparazione, tavolo, motore WASM e Fate Die funzionano. Per aggiornarlo: rifare la cartella, `list_files`, poi `publish_files` con solo i file cambiati e `base_version`.
- Errore trovato e corretto: dopo «annulla», una partita riaperta richiedeva di nuovo dadi già tirati. Ora `prove/ricostruzione.mjs` lo controlla.

### Fine giro 1 · prove (31 dicembre, ultime versioni)

| Prova | Risultato |
|---|---|
| `rules.cpp` (motore, invariato da allora) | 7128 controlli, 0 errori |
| `impronte.mjs 0 2` e `1 2` | 200 uguali al nativo, 0 diverse |
| `flusso_online.mjs` | 15 uguali, 0 diverse |
| `tre_finti.mjs` | 3065 messaggi, 0 carte trapelate |
| `gioca_in_tre.mjs` 1, 2, 4 | 11/11 ciascuno (27, 25, 50 s) |
| `uscita_e_documenti.mjs` | 16/16 |
| `senza_websocket.mjs` | 5/5 |
| `ricostruzione.mjs` | 6 partite, 1612 passi, 0 guasti |
| `artifact.mjs` (partita intera contro il bot) | 11/11 |

### Fine giro 1 · le dieci cose più brutte viste nelle schermate

1. Nel registro comparivano i nomi interni del simulatore («Assault M. (Charge)»). CORRETTO: il nome stampato sulla carta.
2. «FOG» al posto di «Fog of War». CORRETTO.
3. Colonna di destra: «Iniziativa» tagliata. CORRETTO: va a capo.
4. PC portatile: il ✕ sotto la carta ingrandita finiva nascosto. CORRETTO: la carta si adatta all'altezza.
5. PC: la mappa saltava di lato a ogni carta toccata. CORRETTO: il posto della carta è sempre riservato.
6. Reclute su PC: «Prendi» fuori vista e carte piccole. CORRETTO: pannello più largo, bottone sempre in vista.
7. Il bottone diceva «Prendi 0». CORRETTO: «Non prendo niente».
8. Nuova partita: «Crea la partita» fuori schermo su un portatile. CORRETTO: resta in vista, il nome è in alto.
9. Telefono: con «Annulla» i mazzi andavano in colonna. CORRETTO: sul telefono resta la freccia.
10. Pedine piccole con scritte illeggibili, specie in caselle piene. NON corretto: con il mouse si legge il nome passandoci sopra, sul telefono no. Si ridisegnano nel Giro 4.

Minori, non corrette: le carte in mano sono piccole su schermi bassi (un tocco le ingrandisce); la striscia «Il tuo turno» può coprire per un secondo la parte alta del riquadro dei dadi. Corretto anche «1 minuti».

Non provato: `avvia.bat` e `avvia.command`; il link pubblico da fuori (qui la rete non lo apre).

## Giro 2 · Tutto il gioco · FATTO (1 gennaio)

Scelte di questo giro:
- La persona sceglie tutto ciò che la regola lascia a chi gioca: carta persa, guardia, rotta, spinta e fiammata, strada con mine, Overwatch o Portal, Group Move, Lead, Order, Mine, Overwatch, Markerlight, Oath, Portal, mazzo di partenza, entrata, ascensione, evacuazione, bombardamento, e ora anche l'ordine delle due carte di Inspire e Force (vedi `DOMANDE.md`).
- `pagina/scelte.js`: le stesse funzioni dicono al tavolo e alle prove quali clic portano a ogni mossa.
- Dati: tolta nel gioco online la quarta azione «Group Move 1» che le carte di Termagants e Hormagaunts non stampano (`motore/correzioni_dalle_carte.txt`).

### 2.1 I 15 scenari con Space Marines e Necrons · FATTO
- `prove/contro_bot.mjs SM <scenario>` nel browser, contro i Necrons, una partita per scenario: 15/15 finite, 5/5 controlli ciascuna.

### 2.2 Le altre sette fazioni · FATTO
- `prove/scelte.mjs 0 200`: 25189 momenti di scelta, 608770 mosse, 0 che non si possano scegliere coi clic.
- `prove/carte_righe.mjs`: 9 fazioni, 257 carte, 909 celle, 256 righe del dado, 0 differenze tra carta e gioco.
- `prove/gettoni.mjs`: 18 segnalini su 18 si vedono sulla mappa (schermate guardate).
- `prove/contro_bot.mjs`: 18 partite nel browser con tutte le fazioni, 18/18 finite, 5/5 controlli ciascuna. La scheda di Orks, Drukhari e Chaos si apre (controllo reso obbligatorio, 6 partite ripetute).
- `prove/controlli_mirati.mjs`: 5/5 (Fate Die del Chaos, bersaglio non in campo, «Basta così» con Orks e Aeldari, Order con un'altra carta).
- Corretti giocando: la carta grande che cambiava larghezza durante l'offerta (il bottone «Offri» si spostava); bottoni di troppo quando si sceglie la carta da ripetere; bersaglio non in campo senza modo di sceglierlo; casella già scelta che sembrava ancora toccabile; ultimo bottone sotto la carta nascosto a 1280×800; Group Move in più dei Termagants e Hormagaunts.

### 2.3 REGOLE.md · FATTO (1 gennaio)
- `motore/regole/`: 266 regole in C++ contro il motore online, più 2 tenute dal programma, in `prove/regole.mjs`. `node prove/regole.mjs` → 266 + 2 passano; `--scrivi` rifà `REGOLE.md` (266 + 5 righe, le ultime 3 con la loro prova a parte).
- Corretti nel motore, solo per le partite online (le prove li coprono): rotta sulle mappe sfalsate mai in avanti; Ride Through (Together e colpi solo nelle tessere entrate); Markerlight anche su una sola unità; Dark Pact anche con più Mark del necessario; Control su un Portal nemico; Group Move fuori Synapse solo verso la fonte più vicina; mine contro la Defense del momento; Group Move toglie il Markerlight; Exarch con Wrath: scegli a chi va il +1; Wayseer e Haemonculus non usano la tessera di un’unità in rotta.
- Trovati provando nel browser: mancava il nome della domanda «esarca» nel motore (la pagina riceveva una domanda vuota); nel registro Inspire, Force, Markerlight, Oath, Poison, Dark Pact e Fighting Juice mostravano «?» o un bersaglio sbagliato; il rifiuto per troppi compagni con Lead ora dice perché.
- Libro e mappe: `node strumenti/estrai_mappe.mjs` → 15 scenari, 810 partenze, differenze 0.

### 2.4 clicca_a_caso · FATTO (1 gennaio)
- `prove/clicca_a_caso.mjs` ora fa le mosse del turno coi clic e con le funzioni della pagina (`strumenti/clicchi.mjs`): 200 partite, 200 finite, 0 mosse rifiutate, 0 guasti.

### Prove prima delle ultime tre correzioni (1 gennaio; le ultime sono a fine giro 2, più sotto)
| prova | risultato |
|---|---|
| `rules.cpp` (simulatore) | 7128 controlli, 0 errori |
| `impronte.mjs 0 2` e `1 2` | 200 uguali al nativo, 0 diverse |
| `flusso_online.mjs` | 15 uguali, 0 diverse |
| `regole.mjs` | 266 + 2 passano |
| `clicca_a_caso.mjs` | 200 finite, 0 rifiutate, 0 guasti |
| `scelte.mjs 0 200` | 25502 momenti, 621412 mosse, 0 difetti |
| `carte_righe.mjs` | 257 carte, 909 celle, 256 righe del dado, 0 difetti |
| `tre_finti.mjs` | 4038 messaggi, 0 violazioni |
| `ricostruzione.mjs` | 6 partite, 1612 passi, 0 guasti |
| `senza_websocket.mjs` | 5/5 |
| `gioca_in_tre.mjs` 1, 2, 4 | 11/11 ciascuna |
| `uscita_e_documenti.mjs` | 16/16 |
| `contro_bot.mjs` | 15 scenari e 9 fazioni: 5/5 ciascuna |
| `controlli_mirati.mjs` | 6/6 |
| `gettoni.mjs` | 18/18 |
| `artifact.mjs` | 11/11 |

### Sicurezza (1 gennaio, dopo la domanda di Matteo) · FATTO
- Trovato e corretto: un messaggio troppo grande o scritto male faceva chiudere il programma a chiunque avesse l'indirizzo (provato: 70 KB, testo non UTF-8, pacchetto sbagliato). Ora si chiude solo quel collegamento. Un secondo avvio sulla stessa porta ora dice «La porta è già occupata» invece di un errore grezzo.
- Versione del gioco portata a 0.2.0 (diceva 0.1.0 a fine partita).
- Nuova prova `prove/sicurezza.mjs`: 29/29 (file non consegnati, programma che resta acceso, niente partite senza chiave, i nomi restano testo). Col server di prima non passa.
- Lo zip del giro 1 ha ancora il difetto: mandare quello nuovo.

### Fine giro 2 · corretto durante le ultime prove
- Tre punti in cui il motore online non seguiva i libri (prova scritta prima, poi la correzione): il Drop Pod poteva atterrare su un obiettivo già tuo; Despoil veniva offerto su segnalini che non si riprendono più; in Evacuation l’unità che entrava non contava. Ora 266 regole.
- Con «riduci movimento» attivo nel sistema l’esito del tiro spariva subito, e il secondo clic di un doppio clic su «Tira i dadi» finiva sulla mappa. Ora l’esito resta 1,1 secondi (un clic lo chiude), il secondo clic non fa nulla. Prova nuova `prove/tiro.mjs`: 14/14 (la pagina di prima non passa).
- La finestra dei dadi si spostava mentre la pedina bersaglio scivolava: ora guarda la casella, e per lo stesso tiro resta dov’è.
- I giocatori automatici delle prove ora chiudono l’esito del tiro con un clic (non conta come scelta: stesso seme, stessa partita).
- Guardando la versione nel visore vero: in preparazione la seconda carta di una squadra si chiedeva con lo stesso titolo della prima, e sembrava un clic perso. Ora il titolo dice «scegli anche la seconda carta del mazzo».

### Fine giro 2 · prove (1 gennaio, ultime versioni)
| prova | risultato |
|---|---|
| `rules.cpp` (simulatore, nel motore online) | 7128 controlli, 0 errori |
| `regole.mjs` | 266 + 2 passano |
| `impronte.mjs 0 2` e `1 2` | 200 uguali al nativo, 0 diverse |
| `flusso_online.mjs` | 15 uguali, 0 diverse |
| `clicca_a_caso.mjs` | 200 finite, 62572 passi, 0 rifiutate, 0 guasti |
| `scelte.mjs 0 200` | 0 difetti |
| `carte_righe.mjs` | 257 carte, 909 celle, 256 righe del dado, 0 difetti |
| `tre_finti.mjs` | 2975 messaggi, 0 violazioni |
| `ricostruzione.mjs` | 6 partite, 1612 passi, 0 guasti |
| `tiro.mjs` | 14/14 |
| `gioca_in_tre.mjs` 1, 2, 4 | 11/11 ciascuna (31, 81, 50 s: la seconda è una partita lunga) |
| `uscita_e_documenti.mjs` | 16/16 |
| `sicurezza.mjs` | 29/29 |
| `senza_websocket.mjs` | 5/5 |
| `contro_bot.mjs` | 15 scenari e 9 fazioni (4 ripetute sullo scenario 3): 5/5 ciascuna |
| `controlli_mirati.mjs` | 6/6 |
| `gettoni.mjs` | 18/18 |
| `artifact.mjs` | 11/11 |
| `schermate.mjs` | 74 schermate (chiaro, scuro, daltonici; PC e telefono), nessun errore |

Le prove server (regole, impronte, flusso, clicca_a_caso, scelte, carte_righe, tre_finti, ricostruzione) sono del motore definitivo; dopo l’ultima correzione della pagina sono ripassate tutte quelle nel browser.

### Fine giro 2 · le dieci cose più brutte viste nelle schermate
1. In preparazione la quinta carta delle varianti era tagliata. CORRETTO.
2. «Crea la partita» copriva le fazioni. CORRETTO.
3. La scritta del round passava sopra la mappa. CORRETTO: sta in alto.
4. La finestra dei dadi copriva il bersaglio. CORRETTO.
5. Con Lead si spuntavano più compagni di quanti ne stavano nella tessera, e poi veniva rifiutato. CORRETTO.
6. A fine partita la versione diceva 0.1.0. CORRETTO.
7. Pedine piccole e poco leggibili, peggio sul telefono. NON corretto: si ridisegnano nel Giro 4.
8. Telefono: la carta ingrandita copre mezza mappa prima di scegliere l’azione. NON corretto: si toglie appena scelta l’azione, e ✕ la chiude. Giro 3.
9. Telefono, nuova partita: l’elenco degli scenari scorre dentro la pagina. NON corretto: Giro 3.
10. Telefono, documenti: schede e fazioni occupano metà finestra. NON corretto: Giro 3.

Da sistemare nel Giro 3: alcune mosse (Reposition, Backstep) chiedono da 5 a 7 clic.

Non provato: `avvia.bat` e `avvia.command`; il link pubblico da fuori.

### Consegnato a fine giro 2
- Zip `undaunted40k-giro2.zip` (779 KB), da `strumenti/fai_zip.mjs`: partita intera contro il bot giocata dalla copia scompattata; `avvia.sh` da lì si accende, tenta il link pubblico e qui dice che non si apre (rete chiusa).
- Artifact «Undaunted 40K» (privato) aggiornato: https://claude.ai/artifact/UjMSotXYX4PGscHVLAeiXz, versione `1798768385-cfa3`, 44 file. Guardato nel visore vero: creazione, preparazione, tavolo e Fate Die funzionano.

## Giro 3 · Fluidità e chiarezza · FATTO (1 gennaio)
Prova: ogni azione normale in non più di 4 clic, dadi compresi; risposta sotto 100 ms; tutto giocabile a 390 × 844 senza scorrere di lato; ogni clic rifiutato ha la sua spiegazione. In più le voci 8, 9 e 10 dell’elenco del giro 2.

Scelte di questo giro:
- Col mouse la cella stampata sulla carta in mano si clicca direttamente (carta e azione insieme). Col dito le celle in mano sono troppo piccole: un tocco ingrandisce la carta.
- Casella o bersaglio si possono toccare subito quando ci può arrivare una sola pedina o da una sola entrata (`passo().avanti` in `pagina/scelte.js`).
- Due effetti nella stessa cella: parte già quello normale (Move, non Group Move; la prima arma di Reposition), mai se costa Waaagh! o Pain.
- Due pedine uguali della stessa squadra (stessa tessera, stesso stato, stesse mosse) sono una scelta sola (`senzaGemelle`).
- Conteggio dei clic: le scelte vere in più (quale pedina, quale entrata, quale strada, quale arma o effetto a pagamento, un dado per ogni bersaglio, spendere il Fate Die col Chaos) non contano nei 4; sul tocco le azioni composte (muovi e spara) sono a 5.
- Telefono: la carta scelta e non ancora usata sta in un foglio sopra la mano, sopra i mazzi e «Fine turno», e la mappa si stringe per restare intera sopra il foglio (la riga è ripetuta accanto alla carta); non in offerta d’iniziativa e non quando un Order lascia scegliere fra due carte.
- Riscegliere l’azione già scelta non è un rifiuto: nota verde, non l’avviso rosso.
- `prove/giro3.mjs` (parti `clic`, `mouse`, `telefono`, `rifiuti`) e `strumenti/conta_clic.mjs`.

### Fine giro 3 · prove (1 gennaio)
| prova | risultato |
|---|---|
| `giro3.mjs clic` | mouse: 4 clic o meno per le azioni normali su 55426 mosse offerte (1,6% oltre, solo per una scelta in più); dito: lo stesso, muovi e spara 5 (11,8% oltre) |
| `giro3.mjs mouse` | 7/7: risposta al clic, il più lento 96 ms su 596 clic, il 99° percento 58 ms |
| `giro3.mjs telefono` | 3/3: due partite intere col dito, 14 schermate senza scorrere di lato |
| `giro3.mjs rifiuti` | 2/2: 174 clic a caso, ognuno fa qualcosa o dice perché |
| `regole.mjs` | 266 + 2 passano |
| `impronte.mjs 0 2` e `1 2` | 200 uguali al nativo, 0 diverse |
| `flusso_online.mjs` | 15 uguali, 0 diverse |
| `clicca_a_caso.mjs` | 200 finite, 62095 passi, 0 rifiutate, 0 guasti |
| `scelte.mjs` | 0 difetti |
| `carte_righe.mjs` | 257 carte, 909 celle, 256 righe del dado, 0 difetti |
| `tre_finti.mjs` | 3248 messaggi, 0 violazioni |
| `ricostruzione.mjs` | 6 partite, 1612 passi, 0 guasti |
| `tiro.mjs` | 14/14 |
| `gioca_in_tre.mjs` 1, 2, 4 | 11/11 ciascuna |
| `uscita_e_documenti.mjs` | 16/16 |
| `sicurezza.mjs` | 29/29 |
| `senza_websocket.mjs` | 5/5 |
| `contro_bot.mjs` | 15 scenari e 9 fazioni (4 ripetute sullo scenario 3): 5/5 ciascuna |
| `controlli_mirati.mjs` | 6/6 |
| `gettoni.mjs` | 18/18 |
| `artifact.mjs` | 11/11 |
| `schermate.mjs` | 72 schermate (chiaro, scuro, daltonici; PC e telefono), nessun errore |

Il motore, il server e `pagina/scelte.js` non sono cambiati dopo le prove che li riguardano; dopo l’ultimo ritocco alla pagina sono ripassate quelle nel browser.

### Fine giro 3 · le dieci cose più brutte o scomode viste
1. Telefono: la carta ingrandita copriva le ultime file della mappa, pedina compresa. CORRETTO: la mappa si stringe e resta intera.
2. Telefono, nuova partita: l’elenco degli scenari scorreva dentro la pagina. CORRETTO: due colonne.
3. Telefono, documenti: schede e fazioni occupavano metà finestra. CORRETTO.
4. Telefono, nuova partita: una fascia vuota sopra la mappa di anteprima. CORRETTO.
5. Riscegliere l’azione già scelta sembrava un errore. CORRETTO: nota verde.
6. Una riga del dado di una carta in mano si accendeva col simbolo sbagliato (trovato dalle prove). CORRETTO.
7. Pedine piccole e poco leggibili, peggio sul telefono. NON corretto: si ridisegnano nel Giro 4.
8. Aspetto minimo: tessere che si somigliano, pedine senza spessore, niente suoni. NON corretto: Giro 4.
9. Col dito muovi-e-spara chiede 5 tocchi; col mouse e col dito le armi ad area chiedono un clic in più per ogni bersaglio (un dado ciascuno). NON corretto.
10. A 1280×800, nuova partita: elenco scenari (8 su 15) e obiettivi si vedono solo scorrendo. NON corretto: si scorre normalmente.

Non provato: `avvia.bat` e `avvia.command`; il link pubblico da fuori; nessuna persona ha ancora giocato.

### Consegnato a fine giro 3
- Zip `undaunted40k-giro3.zip` (783 KB): partita intera contro il bot giocata dalla copia scompattata (5/5); `avvia.sh` da lì si accende e qui dice che il link pubblico non si apre (rete chiusa).
- Artifact «Undaunted 40K» (privato) aggiornato: https://claude.ai/artifact/UjMSotXYX4PGscHVLAeiXz, versione `1798775262-ae78`, 44 file. Si apre nel visore senza errori.
- Sorgenti: commit `014f9df` del ramo `gioco-online`.

## Le regole del 1 gennaio (0.3.1) · FATTO (1 gennaio)

Matteo le ha cambiate nell'altra chat (Project `SUMMARY.md`, punto 228; rulebook 1798768181-419b, scenario book 1798767370-8697).

Fatto, con il risultato:
- `motore/`: unità in rotta colpita di nuovo si sposta e basta; Bolster dai due mazzi (Support e Spawn solo Troop); Scout può tornare sulla tessera appena lasciata (anche nelle strade alternative di `api.cpp`); scenario 15 senza colpo, D2 esplorata anche per il Player 1. Confrontate a occhio con `engine.hpp`, `data.hpp` e `pg.cpp` del Project delle 03:20 UTC: uguali, salvo lo Scout che torna (il simulatore non lo fa).
- Low Morale e Lost Synapse: le offre il server da solo (`passoBot`, tipo `obbligata`). All'altro giocatore `haPuntato` arriva sempre falso, così il tempo dell'offerta non tradisce la mano.
- Prove delle regole riscritte (`mazzi_bolster`, `mazzi_support`, `sb_stelle`, `scout_torna`, `rotta_ancora`, offerta automatica): `node prove/regole.mjs` → 269 + 3, 0 non passano.
- `fonti/` aggiornate, `estrai_documenti.mjs` e `estrai_mappe.mjs` (810 partenze, 0 differenze), `compila.sh`.
- `motore/rules.cpp` (controlli del simulatore): 7128, 0 falliti.
- Impronte: il riferimento si rifà col motore nuovo. Il simulatore di `build.sh` (`-march=native`) dava 2 partite su 200 diverse dal browser; compilato con `-ffp-contract=off` (GCC) o con clang coincide: è l'arrotondamento dei decimali nella scelta del bot, non una regola. Comandi in testa a `prove/impronte.mjs`.
- Riferimento rifatto (2 righe cambiate su 200): `impronte.mjs` 200 uguali, 0 diverse; `flusso_online.mjs` 15 uguali, 0 diverse.
- `clicca_a_caso.mjs` 200 finite, 63287 passi, 0 rifiutate, 0 guasti · `scelte.mjs` 634944 mosse, 0 difetti · `ricostruzione.mjs` 6 partite, 0 guasti · `carte_righe.mjs` 0 difetti · `tre_finti.mjs` 5064 messaggi, 0 violazioni.
- Lo Scout che torna, provato nel browser: la casella di partenza si accende, toccata apre «Quale strada?» (B3 → A2, B2 → A2), la mossa riesce.
- Low Morale e Lost Synapse nel browser: la carta appare già scelta, la riga dice «si offre da sola», dopo un secondo «Offerta fatta»; all'altro giocatore non arriva niente.
- `giro3.mjs`: 11 controlli su 12; il dodicesimo (clic a caso) chiede più di 150 clic e le due partite finivano presto (97 clic, 0 muti). Soglia invariata: ora gioca altre partite finché li raggiunge → 243 clic, 0 muti, 2/2.
- Resto delle prove nel browser: `tiro` 14/14, `controlli_mirati` 6/6, `gioca_in_tre` 1, 2, 4 11/11, `uscita_e_documenti` 16/16, `sicurezza` 29/29, `senza_websocket` 5/5, `gettoni` 18/18, `artifact` 11/11, `contro_bot` 25 partite (15 scenari con SM, le altre otto fazioni, TYR e AM anche sul 15) 5/5; `schermate.mjs` 72 senza errori.
- Consegnato: `undaunted40k.zip` (783 KB; partita contro il bot dalla copia scompattata 5/5); artifact «Undaunted 40K» aggiornato, versione `1798778660-222c`.

## Giro 4 · Bellezza · FATTO (1 gennaio)
«Almeno 5 disegni diversi di tessera per ogni valore di Copertura, più colline, tessere non attraversabili e luoghi speciali; pezzi con spessore e ombra; dadi, carte che si muovono, suoni. Chiedimi qui i permessi per gli strumenti. Voglio una grafica molto curata, non quella minima.»
Prova: `/stile` nelle tre modalità, testo con contrasto almeno 4,5 a 1, simulazione dei tre tipi di daltonismo. In più le voci 7 e 8 dell’elenco del giro 3.

Fatto:
- Tessere dipinte dal programma (`pagina/pittura.js`): 6 disegni per ogni Copertura, 3 colline, 4 invalicabili, 13 luoghi degli obiettivi, un paesaggio per scenario (14 ambienti), ogni tessera con un suo tono. Si dipingono un attimo dopo il clic (prima il clic su una partita nuova rispondeva in 254 ms).
- Pedine con spessore, ombra e bisello; dadi d10 e Fate Die in 3D (`dadi.js`); carte che vanno da mazzo, mano, giocate e scarti, carta dell’avversario mostrata mentre la gioca, scoppio sul colpo (`animazioni.js`); suoni fatti dal programma, si spengono col bottone «Suoni» (`suoni.js`). Nessun file esterno, nessuno strumento a pagamento.
- Pedine troppo piccole per il nome: disegno grande, Difesa e lettera. Segni d’ingresso con la freccia. Telefono: round, punti, iniziativa e Fate Die in alto, mazzi su una riga. Toccando una pedina nemica la riga ne dice il nome.
- Striscia del round e del turno sopra l’intestazione. Ventaglio di cinque eroi (tue carte, non toccate) nella prima schermata.
- Trovato dalle prove e corretto: tra due tiri di fila il tocco che chiudeva il primo sembrava perso, perché la finestra dopo era identica. Ora si chiude un attimo prima di riaprirsi.

### Fine giro 4 · prove (1 gennaio)
| prova | risultato |
|---|---|
| `bellezza.mjs` | 26/26 (disegni diversi tra loro; contrasto ≥ 4,5 in chiaro, scuro, daltonici e nelle tre simulazioni; colori delle squadre distinti) |
| `giro3.mjs` | 12/12 (clic: il più lento 93 ms su 428) |
| `tiro` · `controlli_mirati` · `gioca_in_tre` 1, 2, 4 | 14/14 · 6/6 · 11/11 ciascuna |
| `uscita_e_documenti` · `sicurezza` · `senza_websocket` · `artifact` | 16/16 · 29/29 · 5/5 · 11/11 |
| `gettoni` | 18/18 (ora aspetta che le tessere siano dipinte) |
| `suoni.mjs` | 12/12: ogni suono si sente e non distorce, da spento non suona niente (ha trovato il «mancato» quasi muto, corretto) |
| `contro_bot` | 25 partite (15 col PC, 10 col telefono): 5/5 ciascuna |
| `schermate.mjs` | 72 schermate (chiaro, scuro, daltonici; PC e telefono), nessun errore |
| `regole.mjs` · `rules.cpp` | 269 + 3 passano · 7128, 0 falliti |
| `impronte` · `flusso_online` · `clicca_a_caso` · `scelte` | 200 uguali · 15 uguali · 200 finite, 0 rifiutate · 634944 mosse, 0 difetti |
| `carte_righe` · `tre_finti` · `ricostruzione` | 0 difetti · 0 violazioni · 0 guasti |

`contro_bot` sul telefono falliva «la scheda di fazione si apre» in 5 partite su 10: sul telefono la scheda sta nel menu laterale, che la prova non apriva. Ora lo apre come farebbe una persona; il controllo è lo stesso.
Dopo le ultime rifiniture (striscia, ventaglio, pausa tra tiri) sono ripassate le prove nel browser, tutte: le altre riguardano motore e server, non toccati.

### Fine giro 4 · le dieci cose più brutte viste nelle schermate
1. Pedine piccole illeggibili nelle caselle piene e sul telefono. CORRETTO.
2. Segni d’ingresso minuscoli. CORRETTO.
3. Telefono: round, punti, iniziativa e Fate Die nascosti nel menu. CORRETTO.
4. Telefono: i mazzi su tre righe. CORRETTO.
5. La carta giocata dal bot copriva quella che stavi scegliendo. CORRETTO.
6. Tessere tutte dello stesso tono. CORRETTO.
7. Toccando una pedina nemica non si sapeva chi fosse. CORRETTO.
8. La striscia del round copriva la prima fila della mappa. CORRETTO.
9. Prima schermata mezza vuota. CORRETTO.
10. A 1280×800 la mappa è limitata in altezza e ai lati resta spazio vuoto (peggio negli scenari alti). NON corretto: per allargarla bisogna spostare la mano di fianco alla mappa.

Minore, non corretto: sul telefono la carta dell’avversario copre un angolo della mappa per meno di due secondi.

Non provato: `avvia.bat` e `avvia.command`; il link pubblico da fuori; nessuna persona ha ancora giocato; i suoni li ho misurati ma non ascoltati.

### Consegnato a fine giro 4
- Zip `undaunted40k.zip` (809 KB): partita intera contro il bot giocata dalla copia scompattata (5/5); `avvia.sh` da lì si accende e qui dice che il link pubblico non si apre (rete chiusa).
- Artifact «Undaunted 40K» (privato) aggiornato: https://claude.ai/artifact/UjMSotXYX4PGscHVLAeiXz, versione `1798785910-c256`, 47 file. Guardato nel visore vero prima di aggiornarlo: prima schermata, preparazione e tavolo con le tessere dipinte, nessun errore.
- Sorgenti: commit `e19288c` del ramo `gioco-online`.

## Giro 5 · Online che non si rompe · FATTO (versione 0.5.0)
«Connessione persa, scheda chiusa e riaperta, due schede con lo stesso posto, rete lenta, doppio clic, programma riavviato a metà partita.» Prova: in ogni caso la partita riprende dallo stesso punto.

Letto il codice, i guasti possibili sono questi (da correggere e provare):
1. La mossa è un numero nell'elenco di ciò che si vede: da una seconda scheda, da una rete lenta o da un doppio clic può valere per uno stato diverso e fare un'altra mossa.
2. Una linea che muore senza chiudersi (telefono che cambia rete) non viene notata: il tavolo resta bloccato.
3. Dopo due tentativi falliti la pagina passa per sempre alle richieste semplici, e lì un solo errore lascia la scritta «Connessione persa» per sempre.
4. Un clic fatto a linea caduta viene spedito prima di rientrare in partita: rifiutato con un avviso che non si capisce.
5. Il secondo clic di un doppio clic cade su ciò che è appena comparso.
6. Dopo un riavvio del programma i tiri ricominciano da 1: un tiro può non mostrarsi. Il bot gioca anche se chi gioca con lui se n'è andato.
7. Con il link pubblico un riavvio cambia indirizzo, e nessuno lo dice.

Corretti tutti e sette (dettagli in CHANGELOG.md, 0.5.0). Sul codice di prima la prova nuova falliva in: linea tagliata, linea muta, scheda chiusa, due schede, rete lenta, doppio clic, senza WebSocket; il riavvio già passava.

### Prove, 1 gennaio 2027
- `rotture.mjs` 56/56 (tutte le parti insieme).
- `regole` 269 + 3 passano · `impronte` 200 uguali · `flusso_online` 15 uguali · `carte_righe` 0 difetti · `sicurezza` 29/29 · `suoni` 12/12 · `ricostruzione` 0 guasti.
- `clicca_a_caso` 200/200 finite, 0 mosse rifiutate · `scelte` 0 difetti · `tiro` 14/14 · `senza_websocket` 5/5 · `uscita_e_documenti` 16/16 · `controlli_mirati` 6/6 · `gettoni` 18/18.
- `gioca_in_tre` 1, 2, 4: 11/11 · `tre_finti` 0 violazioni · `artifact` 16/16 · `bellezza` 26/26.
- `contro_bot`: 25 partite (15 a 1280, 10 a 390) tutte 5/5, più 2 rifatte dopo le ultime modifiche.
- `giro3` intera: 10/12. Non passavano «risposta al clic sotto 100 ms» (il più lento 106 ms) e «Move/Reposition già scelti» (0 casi capitati). La parte col mouse rifatta da sola: 7/7 (93 ms, 3 casi). Il codice del giro 4, sulla stessa macchina, sbaglia negli stessi due punti (103 ms, 0 casi): è il limite della macchina (2 processori) e il caso, non il giro 5. I criteri delle prove non sono cambiati: in `giro3` ho aggiunto un dettaglio al messaggio d’errore, `artifact` ha controlli in più.

### Fonti ricontrollate alle 09:30
Rulebook 1798788626-f161 (aggiunta una frase a «Eliminated», decisa da Matteo nell’altra chat: `SUMMARY.md` punto 230): `fonti/` e `pagina/documenti.json` aggiornati, `uscita_e_documenti` 16/16. Carte, scenario book e quick reference invariati.
Dallo stesso punto 230, per il giro 6: il bot può conoscere scarti, riserva e la somma di mano e mazzo dell’altro, mai come sono divisi; il bot del simulatore non dà valore alle reliquie libere (scenari 5 e 11).

### Le dieci cose più brutte viste
1. L’altro si scollega e lo dice solo un pallino → corretto: lo dice la riga sotto la mappa.
2. Sul telefono gli avvisi erano larghi metà schermo → corretto.
3. «Il link è cambiato» copriva le carte in mano → corretto: in alto, si tocca per chiuderlo.
4. Due avvisi uno sopra l’altro → corretto: a linea caduta resta solo quello.
5. Riquadro vuoto sopra «Crea la partita» → corretto.
6. Telefono: chiuso «Partita finita», il risultato si riapriva solo dal menu → corretto: tasto «Risultato».
7. Telefono: la carta appena giocata dall’avversario copre la tessera d’angolo → resta: dura meno di due secondi ed è ciò che dice che cosa ha fatto.
8. La finestra dei dadi copre il centro della mappa → resta: sta lì solo durante il tiro.
9. PC, creazione: l’ottavo scenario si vede a metà → resta: l’elenco scorre, e il taglio lo fa capire.
10. Sotto i link c’è la riga con gli indirizzi di rete → resta: serve per giocare sulla stessa Wi-Fi senza link pubblico.

### Non provato
Telefoni veri su reti vere, il doppio clic su `avvia.bat` / `avvia.command`, il link pubblico (da qui non si raggiunge).

### Consegnato a fine giro 5
- Zip `undaunted40k.zip` (813 KB): partita intera contro il bot giocata dalla copia scompattata (116 mosse, nessun errore); `avvia.sh` da lì si accende e qui dice che il link pubblico non si apre (rete chiusa). Dopo è cambiato solo il testo del regolamento, ricontrollato nello zip.
- Artifact «Undaunted 40K» (privato) aggiornato: https://claude.ai/artifact/UjMSotXYX4PGscHVLAeiXz, versione `1798792097-7f76`, 48 file. Guardato nel visore vero sulla versione precedente (prima del solo cambio di testo).
- Sorgenti: commit `3116299` del ramo `gioco-online`.


## Giro 6 · Bot · FATTO (versione 0.6.0)
«Tre livelli: facile, normale, difficile (sguardo avanti).» Prova: in 200 partite con lati e fazioni alla pari ogni livello batte quello sotto; se cambio le carte nascoste della mia mano, la mossa del bot non cambia.

Fatto (1 gennaio):
- `motore/api.cpp`, `bot(lato, livello, coperto)`: 0 facile (offre come il normale, in turno sceglie fra le tre mosse migliori), 1 normale (il bot del simulatore), 2 difficile (guarda avanti: 16 modi di distribuire le carte coperte, in turno e nell’offerta; cambia offerta solo se è chiaramente meglio).
- Contro una persona il bot pensa su una copia con la mano dell’altro ridistribuita fra mano e mazzo. Il bot di partenza guardava la divisione vera (senza la copia cambiava mossa in 59 risposte su circa 14.700).
- Reliquie (dal Project: `BILANCIAMENTO_SCENARI_5_E_11.md`, `bot_reliquie.patch`): contro una persona tutti i livelli usano i due pesi (20 e 12); fra bot sono a zero, così le partite restano quelle del simulatore. Normale, 60 partite per scenario: reliquie lasciate lì sullo scenario 5 da 50% a 3%, sull’11 da 65% a 5%; round 18,7→12,3 e 21,5→17,7. Difficile contro difficile, stesse 24 partite: da 39% a 1% e da 65% a 15%.
- Browser (artifact): il bot pensa in un secondo filo (`artifact/bot-lavoratore.js`); dove non si può, pensa nella pagina come prima. Telefono rallentato 4 volte, bot difficile: blocco più lungo da 1,07 s a 0,24 s.
- Nuova partita: scelta del livello; «Velocità bot»; un clic sulla carta ridisegna una volta sola.
- Due partite intere contro il bot difficile nella versione browser, a 1280 e a 390 di larghezza: finite, nessun errore.
- A partita finita un Fate Die mai tirato non resta coperto (`tre_finti` lo trovava circa una volta su quindici: il tavolo lo nascondeva, la partita rivista no). Non parte da solo: si vede com’è.
- `strumenti/filo.mjs` (il simulatore di rete delle prove) poteva consegnare fuori ordine (874 pezzi su 4000 in una prova mirata), cosa che una connessione vera non fa. Corretto: 0. È la causa molto probabile, non dimostrata, di due controlli di `rotture` che ogni tanto non passavano («due schede», «rete lenta»); dopo: 12 su 12 e 8 su 8. Le prove non sono cambiate. In «rete lenta» la partita è a caso e ha un tetto di tentativi (usati 248–384 su 500).

### Prove, 1 gennaio 2027 (versione finale)
- `livelli.mjs 1 0`: 163 a 37 su 200 · `livelli.mjs 2 1`: 134 a 66 su 200.
- `non_bara.mjs`: 27 partite, 16.904 rimescolate, 0 risposte diverse.
- `regole` 269 + 3 · `impronte` 200 uguali · `flusso_online` 15 uguali · `carte_righe` 0 difetti · `sicurezza` 29/29 · `suoni` 12/12 · `ricostruzione` 0 guasti · `tre_finti` 0 violazioni.
- `clicca_a_caso` 200/200 finite, 0 rifiutate · `scelte` 0 difetti · `tiro` 14/14 · `senza_websocket` 5/5 · `uscita_e_documenti` 16/16 · `controlli_mirati` 6/6 · `gettoni` 18/18.
- `gioca_in_tre` 1, 2, 4: 11/11 · `giro3` 12/12 (clic più lento 83 ms) · `bellezza` 26/26 · `rotture` 56/56 · `artifact` 19/19.
- `contro_bot`: ORK 1, TYR 8, AM 12, DRU 5, SM 2, NEC 3, TAU 4, CHA 6, AEL 9 e ORK 11 su telefono, 5/5 ciascuna.
- Schermate in chiaro, scuro e daltonici, PC e telefono: nessun errore.
- Nel primo giro di prove `tre_finti` non passava (il Fate Die qui sopra); corretto, e rifatte le 15 prove eseguite prima della correzione.

### Le dieci cose più brutte viste
1. «Nuova partita» su PC: «Regole cambiate» tagliato dal tasto per la riga in più → corretto.
2. «Bot subito» si confondeva coi livelli → «Velocità bot».
3. «prepara la mano» non si capiva → «gioca bene».
4. Versione browser: col bot difficile la pagina si fermava fino a 1,1 s su un telefono lento → corretto.
5. Il bot passava sulle reliquie libere senza prenderle → corretto.
6. PC, creazione: l’ottavo scenario si vede a metà → resta: l’elenco scorre.
7. Telefono: la carta dell’avversario copre la tessera d’angolo → resta: dura poco e dice che cosa ha fatto.
8. La finestra dei dadi copre il centro della mappa → resta: solo durante il tiro.
9. Finestra di fine partita: l’ultimo campo è tagliato → resta: scorre.
10. Telefono, preparazione: la quinta carta va da sola sulla terza riga → resta: le carte restano leggibili.

### Non provato
Telefoni veri su reti vere, `avvia.bat` / `avvia.command`, il link pubblico da fuori. Nessuna persona ha giocato contro i tre livelli: sono misurati solo fra bot.

### Consegnato a fine giro 6
- Zip `undaunted40k.zip` (821 KB): dalla copia scompattata una partita intera contro il bot difficile (97 clic, 7 round, finita, nessun errore); `avvia.sh` da lì si accende e qui dice che il link pubblico non si apre (rete chiusa).
- Artifact «Undaunted 40K» aggiornato, versione `1798806272-be47`. Provato nel visore vero: il secondo filo del bot parte (16 risposte, nessun errore, nessun blocco della pagina oltre 150 ms).

## Giro 7 · Memoria · FATTO (1 gennaio, versione 0.7.0)
- FATTO `server/rivista.mjs` (legge una partita finita, la rigioca passo per passo, numeri, rapporto, riepilogo) e `pagina/memoria.js` (rivedere, rapporto, riepilogo, da un file).
- FATTO `prove/rivista.mjs`: 24 partite, 4741 passi, 130 mosse annullate, 0 guasti (cronaca identica riga per riga).
- FATTO difetto vero in `server/partite.mjs`: la riga «perde una carta» scritta due volte quando seguiva una domanda (senza la correzione la prova nuova non passa: partita 7, mossa 63).
- FATTO difetto vero in `pagina/tavolo.js`, trovato dalla prova contro il bot (AM, scenario 12): spostando un gruppo in una tessera piena restavano accese pedine che non ci stavano. Nuovo caso in `prove/controlli_mirati.mjs` (senza correzione: restano accese 0:9).
- FATTO contrasti delle schermate nuove in chiaro, scuro e daltonici (`prove/bellezza.mjs - memoria`: 16/16), foto guardate su PC e telefono.
- FATTO artifact «Undaunted 40K» aggiornato alla 0.7.0 e provato nel visore vero: la partita d’esempio si apre, avanza, mostra il rapporto, si scarica, si chiude; nessun errore.
- FATTO tutte le prove: 51 gruppi. Passano tutti; 4 durano più di un minuto (`gioca_in_tre 4` 80 s, `giro3 mouse` circa 70 s, `giro3 rifiuti` 246 s, `rotture riavvio` 111 s: partite intere, non si dividono senza controllare meno).
- La prova di velocità dei clic (`giro3 mouse`) in un giro ha segnato 102 ms contro il limite di 100; rilanciata tre volte da sola: 84, 89, 85 ms. Non cambiata.
- FATTO partita intera in tre finestre e contro il bot (prove `gioca_in_tre` e `contro_bot`, foto guardate).

### Dieci cose brutte o scomode viste in questo giro
1. Gruppo in una tessera piena: pedine accese che non ci potevano entrare. Corretto.
2. Cronaca con «perde una carta» due volte. Corretto.
3. Revisione: scorrendo in fretta si accavallavano striscia del round, iniziativa e carta giocata. Corretto.
4. Telefono piccolo: il menu dei round diceva «Roun» e la ✕ era deformata. Corretto.
5. Telefono: la tabella «Scenari» del riepilogo tagliata a destra. Corretto (colonne strette, intestazioni corte).
6. Telefono: «nessuna carta in mano» su tre righe in cima. Corretto («mano vuota»).
7. Tiro con due dadi scritto «esce 2 4». Corretto («esce 2 e 4»).
8. Testo da copiare con le colonne storte. Corretto (lettere di larghezza uguale).
9. Daltonici, chiaro: «Colpito!» appena sotto 4,5 a 1 con la deuteranopia. Corretto.
10. Elenco delle partite schiacciato a sinistra con una partita sola. Corretto (al centro).
- Non cambiato: nella revisione, a mani vuote, resta spazio sotto la barra: è il posto della mano del tavolo vero, e toglierlo farebbe saltare la mappa a ogni round.

## Giro 8 · Prova generale · FATTO (1 gennaio, versione 0.8.0)
«Almeno 10 partite intere con fazioni e mappe diverse, da ogni ruolo. Correggi e ripeti finché una partita intera non ti lascia niente da segnare.»

- FATTO `prove/prova_generale.mjs`: 15 partite intere nel browser, cliccando ciò che è acceso (15 scenari, 9 fazioni, tre finestre e contro il bot, da Player 1, Player 2 e spettatore; PC 1280×800, 1366×650, 1920×960, tablet 820×1180, telefono 390×844 e 360×640; chiaro, scuro, daltonici). Controlla testi tagliati o fuori schermo, bottoni sovrapposti, bersagli per il dito piccoli, singolari e righe doppie.
- Risultato finale: 15 partite su 15 senza niente da segnare. Le tre col tablet (5, 9, 14) rigiocate dopo la modifica del tablet. La 5 una volta ha superato il tempo della prova (le reliquie non venivano mai prese da chi clicca a caso, round 71): con `LIMITE=540` è finita al round 18.
- Non rigiocate dopo le ultime tre modifiche di CSS (tablet in verticale, telefono di lato, bottone «Regole»): le altre 12.

### Dieci cose più brutte o scomode viste, e che cosa ne ho fatto
1. Tablet in verticale: mappa un francobollo, carte in mano larghe 68 punti. CORRETTO: stesso tavolo del telefono.
2. Telefono girato di lato: mappa di circa 170×80 punti. CORRETTO solo in parte: il tavolo chiede di girarlo (niente disposizione orizzontale).
3. Portatile basso (1366×650): mappa minuscola. CORRETTO: la mano dell’avversario sta di fianco.
4. Scelta della carta da perdere: il pannello copriva mezza mappa. CORRETTO.
5. Telefono, spettatore: carte dell’avversario illeggibili e «mano vuota» fuori schermo. CORRETTO.
6. Dito: mazzi, ✕, ☰ e scelta del round troppo piccoli; la carta sollevata copriva i mazzi. CORRETTO.
7. Rivedi: le carte del Player 2 stavano in alto anche quando eri tu. CORRETTO.
8. Testi: «1 punti», «l’avversario ha finito le carte» letto al contrario, «sta scegliendo» di te, «Hive Mind: Skip» doppio e in inglese. CORRETTO.
9. Bottone «Regole» schiacciato a «Reg…». CORRETTO.
10. Tablet, revisione: «Indietro» e «Avanti» accavallati. CORRETTO.
- Non cambiato: la carta giocata dall’avversario copre un angolo della mappa del telefono per meno di due secondi (è così che si vede che cosa ha fatto); a 1280×800 le mappe alte restano piccole (servirebbe scorrere la mappa).

### Prove (1 gennaio, versione finale)
- 51 gruppi (`prove/`), tutti passati salvo la velocità del clic di `giro3 mouse`: 105 ms nella passata completa e poi 101–105 ms altre tre volte subito dopo (limite 100); a macchina ferma 10 volte su 10 fra 72 e 96 ms. Su 2 processori il margine è poco. Soglia invariata.
- Il controllo «Move e Reposition già scelti» di `giro3 mouse` dipendeva dal caso (0 casi in certe passate): ora, se il caso non capita, la prova gioca altre partite (T’au e Drukhari) finché capita. Soglia invariata.
- `rotture lenta` ha fallito una volta (4/5) nella prima passata del giro; poi 5/5 ogni volta.
- Più lunghi di un minuto, perché sono partite intere: `gioca_in_tre 4` 84 s, `giro3 mouse` 70–90 s, `giro3 rifiuti` fra 195 e 271 s, `rotture riavvio` 156 s.

### Consegnato a fine giro 8
- Zip `undaunted40k.zip` (837 KB), mandato: dalla copia scompattata una partita intera contro il bot, poi il rapporto e la revisione, nessun errore; `avvia.sh` da lì si accende e qui dice che il link pubblico non si apre (rete chiusa).
- Artifact «Undaunted 40K» (privato) aggiornato alla 0.8.0: https://claude.ai/artifact/UjMSotXYX4PGscHVLAeiXz, versione `1798824955-9c0f` (8 file cambiati). Controllato prima nel visore vero: partita d’esempio rivista, rapporto, partita nuova fino al tavolo, anche a misura di tablet; nessun errore.
