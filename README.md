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

1. Premi **Prova con 2 cartelle** per generare una foto di esempio, oppure scegli **Scatta foto**, **Galleria** o **Manuale**.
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
