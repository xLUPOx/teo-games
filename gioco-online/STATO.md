# Stato dei lavori

Il prompt è nel Project: `claude/PROMPT_SONNET_5_6_GIOCO_ONLINE.md` (inizio: 31 dicembre 2026).
Sorgenti: repository GitHub `xLUPOx/teo-games`, ramo `gioco-online`, cartella `gioco-online/`.
Leggi questo file prima di riprendere: ciò che qui risulta fatto non si rifà.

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

## Giro 1 · Prototipo (in corso)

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

Restano: versione contro il bot in un artifact (un solo file HTML: `strumenti/fai_artifact.mjs`); ultimo passaggio di tutte le prove; elenco delle dieci cose più brutte; `DOMANDE.md`, `CHANGELOG.md`, `SUMMARY.md`.
