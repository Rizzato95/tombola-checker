# Tombola Checker

Applicazione italiana per seguire più cartelle della tombola dal telefono. Creata con Nuxt 4, Vue 3 e TypeScript. Funziona nel browser senza servizi OCR esterni né chiavi API.

## Avvio

Con Node.js 24 e npm, dalla radice del progetto esegui

```sh
npm ci
npm run dev
```

Apri [localhost:3000](http://localhost:3000). Per provare la fotocamera da telefono usa un indirizzo HTTPS raggiungibile dal dispositivo. Il browser decide se mostrare la fotocamera o il selettore dei file.

## Prova una partita

1. Scegli **Giocatore singolo**. Premi **Prova con 2 cartelle** per generare una foto di esempio, oppure scegli **Scatta foto**, **Galleria** o **Manuale**.
2. Controlla i numeri letti, in particolare quelli con il bordo giallo. Per recuperare una griglia mancante trascina da un angolo a quello opposto. Puoi correggere le cifre prima di confermare con **Aggiungi**.
3. Tocca un numero sulla cartella per segnarlo su tutte le cartelle. Toccalo di nuovo per rimuoverlo da tutte le cartelle. Puoi anche usare il campo manuale. Con la demo, tocca 3 e 22. La prima cartella segnala ambo. Continua con 41, 63 e 82 per arrivare alla cinquina.
4. **Annulla ultimo** ritira l’ultima estrazione. **Azzera estrazioni** conserva le cartelle.

Se altri giocatori hanno già vinto dei premi, premi **Cambia** accanto a **Prossimo premio** e scegli quello ancora in gioco. La scelta resta salvata fino a una modifica o all’azzeramento delle estrazioni.

I premi seguono una sola sequenza per tutte le cartelle caricate. Dopo ambo, terna, quaterna e cinquina si gioca per la tombola e poi per il tombolino. Il tombolino va alla prima cartella completata in un’estrazione successiva. Se un altro giocatore ha già fatto tombola, seleziona **Tombolino** nel menu **Cambia**. Sono ammessi pari merito sulla stessa estrazione. Correggendo un numero, il programma ricalcola la sequenza.

## Modalità partita

Dopo aver aggiunto le cartelle, premi **Schermo intero**. La barra mantiene disponibili estratti, tabellone, premio e annullamento. **123** apre il campo manuale e **Esci** ripristina i comandi completi. Il browser può mantenere visibili le sue barre o rifiutare la richiesta di mantenere acceso lo schermo.

La cartella diventa progressivamente più verde negli ultimi cinque numeri mancanti. L’ordine predefinito usa la riga migliore per i premi fino alla cinquina e le celle mancanti per tombola e tombolino. A parità mantiene le posizioni. Le cartelle già complete vanno in fondo durante il tombolino. In **Impostazioni** puoi ordinare per totale e attivare o disattivare suoni e vibrazione, se supportati. Le preferenze vengono salvate in locale.

## Struttura

- `app/components/CardImporter.vue` gestisce foto, revisione e inserimento manuale.
- `app/components/PhotoSelection.vue` mostra la foto e gestisce la selezione della griglia.
- `app/lib/ocr/` contiene il classificatore per le cifre stampate e il riconoscimento delle cartelle con linguette rosse. I parametri numerici sono inclusi nel progetto.
- `app/lib/game.ts` valida le cartelle e calcola i premi. Le 27 celle sono ordinate per riga. Lo zero indica una casella vuota.
- `app/composables/useGame.ts` gestisce la partita e la persistenza locale.

Le foto restano in memoria durante la revisione. Il browser salva soltanto cartelle confermate ed estrazioni in `localStorage` con la chiave `tombola03`. La versione precedente può essere recuperata sullo stesso dominio e nello stesso browser. Un nuovo dominio parte da una partita vuota.

Il riconoscimento è indicativo. Le cartelle con linguette vanno fotografate dritte, con i numeri scoperti e il bordo completo. Riflessi, inclinazione e caratteri diversi possono causare errori anche in celle senza avvisi.

## Verifiche e distribuzione

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

Per hosting statico usa `npm run generate` e pubblica il contenuto di `.output/public`. Per avviare il server Node dopo la build usa `node .output/server/index.mjs`.

## Partita condivisa

Apri **Crea partita** e scegli il tuo ruolo. Invia il link giocatori al gruppo. Se giochi con le cartelle, invia separatamente il link riservato al tomboliere. Chiunque abbia quel link può gestire il tabellone. Puoi riaprire gli inviti dal pulsante di condivisione. Per uscire usa **Impostazioni → Torna al menu**.

Ogni browser conserva un identificativo locale per ritrovare le proprie cartelle con lo stesso link. Il numero giocatore viene assegnato alla prima registrazione delle cartelle. La modalità singola usa un salvataggio separato. Le foto rimangono nel browser. In partita condivisa le griglie confermate vengono inviate al server. Usa il gioco tra persone fidate, perché le cartelle sono inserite dai giocatori senza verifica della provenienza.

Le cartelle aggiunte a partita iniziata ricevono tutto lo storico ma concorrono solo dalle estrazioni successive. Non si possono ritirare dopo la prima estrazione. Il server assegna i premi a tutte le cartelle che li raggiungono nella stessa estrazione. Annullare l’ultima estrazione ricalcola i premi. Azzerare mantiene le cartelle e azzera i premi per tutti. Limiti per partita di 100 giocatori, 24 cartelle a persona e 300 complessive.

Il multiplayer richiede Netlify Functions e Blobs. Per provarlo in locale usa `npx netlify dev` e apri il server proxy di Netlify. Il solo server Nuxt serve la modalità singola. Ogni sessione visibile interroga la funzione ogni due secondi e riprende al ritorno in primo piano. Le richieste consumano risorse del piano Netlify. Le partite scadono dopo 24 ore e una funzione oraria rimuove i dati scaduti. I test di integrazione usano un archivio Blobs locale temporaneo.
