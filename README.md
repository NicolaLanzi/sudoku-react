# Sudoku React

[![CI](https://github.com/NicolaLanzi/sudoku-react/actions/workflows/ci.yml/badge.svg)](https://github.com/NicolaLanzi/sudoku-react/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/it/docs/Web/JavaScript)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Generatore di Sudoku e interfaccia di gioco completa, realizzata in **React + JavaScript** con **Vite**. Ogni puzzle viene generato con la garanzia matematica di avere **una sola soluzione**; il controllo dei valori, degli errori e della vittoria è completo.

---

## Indice

- [Panoramica](#panoramica)
- [Funzionalità](#funzionalità)
- [Prerequisiti](#prerequisiti)
- [Installazione](#installazione)
- [Comandi disponibili](#comandi-disponibili)
- [Come funziona](#come-funziona)
- [Difficoltà](#difficoltà)
- [Controlli e scorciatoie](#controlli-e-scorciatoie)
- [Struttura del progetto](#struttura-del-progetto)
- [API della logica Sudoku](#api-della-logica-sudoku)
- [Stato di gioco e salvataggio](#stato-di-gioco-e-salvataggio)
- [Test e integrazione continua](#test-e-integrazione-continua)
- [Build e deployment](#build-e-deployment)
- [Personalizzazione](#personalizzazione)
- [Risoluzione problemi](#risoluzione-problemi)
- [Licenza](#licenza)

---

## Panoramica

L'applicazione è un Sudoku giocabile al 100% nel browser:

1. genera una griglia completa valida in modo casuale;
2. rimuove celle mantenendo sempre **l'unicità della soluzione**;
3. permette di giocare con appunti, suggerimenti, annulla/ripristina, pausa e timer;
4. controlla in tempo reale duplicati e valori errati;
5. rileva la vittoria, salva i migliori tempi e conserva la partita tra i refresh.

Non sono necessari backend, database o servizi esterni: tutta la logica gira lato client.

---

## Funzionalità

### Generazione

- Creazione di una soluzione casuale tramite **backtracking** con strategia **MRV** (Minimum Remaining Values).
- Scavo delle celle in ordine casuale, con verifica del numero di soluzioni dopo ogni rimozione.
- Un puzzle viene accettato solo se `countSolutions(puzzle, 2).count === 1`.
- Quattro livelli di difficoltà con numero di indizi decrescente.

### Controllo e validazione

- Evidenziazione automatica di:
  - valori duplicati in righe, colonne e quadrati 3×3;
  - valori diversi dalla soluzione corretta.
- Pulsante **Controlla soluzione** per rivelare gli errori anche con la modalità realtime disattivata.
- Conteggio errori e suggerimenti residui.
- Completamento rilevato automaticamente quando tutte le 81 celle corrispondono alla soluzione.

### Funzioni di gioco

| Funzione | Descrizione |
| --- | --- |
| Appunti (pencil marks) | Fino a 9 note per cella; i numeri inseriti vengono rimossi automaticamente dagli appunti delle celle vicine |
| Annulla / Ripristina | Stack separati con massimo 60 istanti; ripristina anche errori, suggerimenti e note |
| Suggerimenti | 3 per partita; compilano la cella selezionata (o la prima cella errata) con il valore corretto |
| Cancella | Svuota valore e appunti della cella selezionata |
| Pausa | Ferma il timer e blocca la griglia |
| Timer | Part automatico, interrotto alla vittoria o in pausa |
| Nuova partita | Conferma prima di abbandonare una partita in corso |
| Migliori tempi | Record per difficoltà salvati in `localStorage` |
| Salvataggio automatico | Partita corrente scritta in `localStorage` a ogni modifica |

### Interfaccia

- Griglia 9×9 con bordi più spessi ogni 3 celle.
- Evidenziazione di riga, colonna e quadrato della cella selezionata.
- Evidenziazione di tutte le celle con lo stesso valore.
- Tastierino numerico con conteggio delle occorrenze residue.
- Design scuro, responsive (desktop, tablet, smartphone).
- Modali di aiuto e di vittoria con statistiche della partita.
- Navigazione completa da tastiera.

---

## Prerequisiti

- **Node.js** `^20.19.0` oppure `>=22.12.0` (richiesto da Vite 8)
- **npm** 10 o superiore
- Un browser moderno con supporto a ES2022 e `localStorage`

Verifica la tua installazione:

```bash
node --version
npm --version
```

---

## Installazione

```bash
git clone https://github.com/NicolaLanzi/sudoku-react.git
cd sudoku-react
npm install
npm run dev
```

Apri poi **http://localhost:5173** nel browser.

Per un'installazione riproducibile da `package-lock.json`:

```bash
npm ci
```

> Su Windows PowerShell il comando `cd` funziona normalmente; se usi una cartella con spazi, racchiudi il percorso tra virgolette.

---

## Comandi disponibili

| Comando | Effetto |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo con hot reload su `http://localhost:5173` |
| `npm run build` | Crea la build ottimizzata nella cartella `dist/` |
| `npm run preview` | Anteprima locale della build di produzione |
| `npm test` | Esegue i test automatici di generazione, solver e validazione |

---

## Come funziona

### 1. Griglia risolta

`createSolvedGrid()` riempie una griglia vuota con backtracking. A ogni passo sceglie la cella vuota con il minor numero di candidati validi (MRV) e prova i valori in ordine casuale. Il risultato è una griglia completa senza ripetizioni.

### 2. Conteggio delle soluzioni

`countSolutions(grid, limit)` usa maschere di bit per righe, colonne e quadrati:

```text
mask = FULL_MASK & ~(rows[r] | cols[c] | boxes[b])
```

L'algoritmo esplora i candidati con MRV e si ferma appena raggiunge `limit` soluzioni. Con `limit = 2` basta a distinguere "una sola soluzione" da "più soluzioni", senza enumerarle tutte.

### 3. Scavo del puzzle

`generatePuzzle(difficulty)`:

1. parte dalla griglia risolta;
2. mescola casualmente le 81 posizioni;
3. prova a svuotare una cella;
4. se il puzzle ha ancora una sola soluzione, rimuove la cella in modo definitivo;
5. si ferma al numero di indizi previsto dalla difficoltà.

Questo garantisce che ogni griglia proposta sia **solubile e non ambigua**.

### 4. Validazione durante il gioco

- `findConflicts(values)` controlla le 27 unità (9 righe + 9 colonne + 9 quadrati) e restituisce le celle con duplicati.
- `wrongCells(values, solution)` confronta i valori inseriti con la soluzione.
- `isSolved(values, solution)` verifica l'uguaglianza completa di tutte le 81 celle.

### 5. Appunti

Gli appunti sono memorizzati come maschera di bit per cella (`1 << numero`). Quando inserisci un valore in una cella, `pruneNotes()` rimuove quel bit dagli appunti di tutte le celle della stessa riga, colonna e quadrato.

---

## Difficoltà

| Livello | Chiave | Indizi target |
| --- | --- | --- |
| Facile | `easy` | 42 |
| Media | `medium` | 36 |
| Difficile | `hard` | 30 |
| Esperto | `expert` | 28 |

I valori sono modificabili in `src/sudoku.js` nell'oggetto `DIFFICULTIES`. Se imposti un obiettivo troppo basso, il generatore si ferma comunque quando non può più rimuovere celle mantenendo l'unicità.

---

## Controlli e scorciatoie

| Input | Azione |
| --- | --- |
| Clic su una cella | Seleziona la cella |
| `1` – `9` | Inserisce il numero, o toggla l'appunto se la modalità è attiva |
| `Canc`, `Backspace`, `0` | Svuota la cella |
| `N` | Attiva/disattiva gli appunti |
| `H` | Applica un suggerimento |
| `↑` `↓` `←` `→` | Sposta la selezione senza uscire dalla riga |
| `Ctrl+Z` | Annulla |
| `Ctrl+Y` o `Ctrl+Shift+Z` | Ripristina |
| Pulsante **Pausa** | Blocca griglia e timer |
| Pulsante **Controlla soluzione** | Rivela le celle errate |

Le celle date (indizi iniziali) non possono essere modificate.

---

## Struttura del progetto

```text
sudoku-react/
├── .github/
│   └── workflows/
│       └── ci.yml            # test + build automatici
├── scripts/
│   └── verify.mjs            # test della logica pura
├── src/
│   ├── components/
│   │   ├── Board.jsx         # griglia, evidenziazioni, appunti
│   │   └── NumberPad.jsx     # tastierino e strumenti
│   ├── App.jsx               # stato, timer, tastiera, modali
│   ├── main.jsx              # entry point React
│   ├── storage.js            # localStorage
│   ├── styles.css            # tema e layout responsive
│   └── sudoku.js             # generatore, solver, validazione
├── .gitignore
├── index.html
├── LICENSE
├── package.json
├── package-lock.json
├── README.md
└── vite.config.js
```

La logica in `src/sudoku.js` è separata da React: può essere usata in altri progetti o testata con Node.

---

## API della logica Sudoku

| Funzione | Descrizione |
| --- | --- |
| `createSolvedGrid()` | Restituisce una griglia completa valida generata casualmente |
| `countSolutions(grid, limit = 2)` | Conta fino a `limit` soluzioni e restituisce la prima trovata |
| `solve(grid)` | Restituisce la prima soluzione o `null` |
| `generatePuzzle(difficulty)` | Restituisce `{ puzzle, solution, clues, difficulty }` con soluzione unica |
| `findConflicts(grid)` | `Set` di indici con valori duplicati |
| `wrongCells(grid, solution)` | `Set` di indici con valori diversi dalla soluzione |
| `isSolved(grid, solution)` | `true` se la griglia è completa e corretta |
| `candidatesFor(grid, index)` | Valori ancora ammessi in una cella |
| `pruneNotes(notes, index, value)` | Rimuove il valore dagli appunti delle celle vicine |
| `rowOf`, `colOf`, `boxOf` | Coordinate di un indice 0–80 |
| `PEERS` | Array precalcolato delle 20 celle vicine per ogni cella |
| `formatTime(seconds)` | Formatta il tempo come `mm:ss` |

Costanti esportate: `SIZE = 9`, `CELLS = 81`, `FULL_MASK = 0x3fe`, `DIFFICULTIES`.

---

## Stato di gioco e salvataggio

Lo stato della partita ha questa forma:

```js
{
  version: 1,
  difficulty: 'easy',      // easy | medium | hard | expert
  puzzle: [...],           // 81 indizi (0 = cella vuota)
  values: [...],           // 81 valori correnti
  notes: [...],            // 81 maschere di bit
  solution: [...],         // 81 valori corretti
  elapsed: 0,              // secondi
  mistakes: 0,
  hintsUsed: 0,
  completed: false,
  history: [],             // snapshot per annulla
  future: [],              // snapshot per ripristina
  startedAt: 1735689600000
}
```

Chiavi usate in `localStorage`:

| Chiave | Contenuto |
| --- | --- |
| `sudoku-react:game:v1` | Partita corrente, serializzata a ogni modifica |
| `sudoku-react:best:v1` | Mappa `difficoltà -> secondi` dei migliori tempi |

Per ricominciare da zero senza tenere i dati precedenti, apri gli strumenti per sviluppatori del browser e rimuovi queste chiavi, oppure usa una nuova partita dall'interfaccia.

---

## Test e integrazione continua

```bash
npm test
```

`scripts/verify.mjs` verifica per ogni difficoltà:

- che la soluzione sia valida e senza conflitti;
- che gli indizi siano coerenti con la soluzione;
- che il puzzle abbia **esattamente una soluzione**;
- che il solver restituisca la soluzione attesa;
- che il conteggio degli indizi rispetti l'obiettivo;
- rilevamento errori e pulizia degli appunti.

Il workflow `.github/workflows/ci.yml` esegue `npm ci`, `npm test` e `npm run build` a ogni push e pull request sul branch `main`.

---

## Build e deployment

Build di produzione:

```bash
npm run build
npm run preview
```

La cartella `dist/` contiene file statici: può essere pubblicata su qualsiasi host statico.

### Vercel / Netlify / Cloudflare Pages

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22

### GitHub Pages (repository project page)

Per un sito pubblicato su `https://<utente>.github.io/sudoku-react/`:

```bash
npm run build -- --base=/sudoku-react/
```

Pubblica poi la cartella `dist/`. In alternativa imposta `base: '/sudoku-react/'` in `vite.config.js`.

---

## Personalizzazione

| Cosa | Dove |
| --- | --- |
| Numero di indizi per difficoltà | `DIFFICULTIES` in `src/sudoku.js` |
| Suggerimenti disponibili | `MAX_HINTS` in `src/App.jsx` |
| Profondità dello storico | `MAX_HISTORY` in `src/App.jsx` |
| Colori, bordi e layout | `src/styles.css` (variabili CSS in `:root`) |
| Testo delle regole | modale "Come si gioca" in `src/App.jsx` |

---

## Risoluzione problemi

**La porta 5173 è occupata**  
Vite sceglie automaticamente una porta successiva; controlla il messaggio in terminale. Puoi forzarla con `npm run dev -- --port 3000`.

**`npm install` fallisce**  
Verifica la versione di Node (`node --version`). Il progetto richiede Node 20.19+ o 22.12+.

**La partita non viene conservata**  
Controlla che il browser non blocchi `localStorage` (modalità privata restrittiva o cookie disabilitati).

**La generazione sembra lenta**  
Le difficoltà più alte richiedono più verifiche di unicità; nella pratica la generazione richiede qualche decina di millisecondi. Il pulsante mostra comunque uno stato di caricamento.

**Errore dopo aver aggiornato il codice**  
Esegui `npm ci` per reinstallare le dipendenze da `package-lock.json` e poi `npm run build`.

---

## Licenza

Distribuito con licenza [MIT](LICENSE). Puoi usare, modificare e condividere il progetto anche a scopo commerciale, purché sia mantenuta l'attribuzione.
