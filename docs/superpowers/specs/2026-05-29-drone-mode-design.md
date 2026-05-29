# Design Spec — Modalità Drone + Libreria Shot

**Data:** 2026-05-29  
**Progetto:** ShotCoach AI  
**Scope:** 4 nuovi file + 2 modifiche

---

## Contesto

ShotCoach AI è una PWA React su Vercel con 3 modalità attive:
1. Analizza foto (`/upload` → `api/analyze.js`)
2. Pianifica scatto (`/plan` → `api/plan.js`)
3. Scouting location (toggle in Upload)

Questa spec aggiunge la **Modalità 4 — Drone** e una **Libreria** per salvare le schede generate.

Design system: palette `#F0EDE6` / `#2E5A4E` / `#1C1814`, font Playfair Display + Inter Tight + IBM Plex Mono. Tutti i nuovi componenti seguono i pattern esistenti (card con `var(--surface)`, border `var(--border)`, pill mono, ecc.).

---

## 1. `api/drone.js` — Serverless Function

### Input (POST body)
```json
{
  "description": "string — descrizione testuale dello shot",
  "drone": "avata1 | mini3 | phantom4",
  "image": "base64 string (opzionale)"
}
```

### Validazione
- `description` e `drone` richiesti; 400 se mancano
- `drone` deve essere uno dei tre valori validi
- Se `image` presente, viene inviato come Vision message (stesso pattern di `analyze.js`)
- Nessun limite di dimensione aggiuntivo oltre a quello implicito di Vercel (4.5 MB body default)

### Chiamata Anthropic
- Modello: `claude-sonnet-4-6`, temperature 0, max_tokens 2048
- Il system prompt è definito come costante con `{drone}` interpolato a runtime prima della chiamata
- Se `image` presente: messages con `[{ type: 'image', ... }, { type: 'text', ... }]`
- Se solo testo: messages con stringa semplice

### Output JSON
```json
{
  "titolo": "string",
  "drone_consigliato": "avata1 | mini3 | phantom4",
  "tipo_shot": "orbita | dolly | reveal | top_down | follow | fpv | hyperlapse | hover | altro",
  "quota": { "min": number, "max": number, "unita": "metri" },
  "movimento": "string",
  "joystick": {
    "stick_sinistro": "string",
    "stick_destro": "string",
    "note": "string | null"
  },
  "modalita_volo": "Normal | Cine | Sport | Manual | Tripod",
  "filtro_nd": "Nessuno | ND8 | ND16 | ND32 | ND64",
  "luce": {
    "ora_ideale": "string",
    "direzione": "string",
    "condizioni": "string"
  },
  "impostazioni_camera": {
    "iso": "string",
    "shutter": "string",
    "note": "string | null"
  },
  "difficolta": {
    "voto": number,
    "motivazione": "string"
  },
  "avvertenze": ["string"],
  "esercizio_pratico": "string"
}
```

### Equipment nel system prompt
Il system prompt include il context completo del drone selezionato più l'equipment completo dell'utente (già presente negli altri endpoint: Canon 760D, ottiche, filtri Hoya, DJI Avata 1 / Mini 3 / Phantom 4).

---

## 2. `src/screens/Drone.jsx` — Input Screen

### Layout
1. `← Indietro` → `nav.go('home')`
2. Heading: "Drone" (Playfair Display)
3. **Drone selector**: 3 pill-button affiancati (`Avata 1 / Mini 3 / Phantom 4`), uno attivo alla volta, stile toggle identico a Plan.jsx
4. **Textarea**: label "Descrivi lo shot", placeholder con esempio concreto ("Orbita lenta sulla Rocca di Angera al tramonto, voglio vedere il lago sullo sfondo"), 5 righe, resize vertical
5. **Upload opzionale**: piccola zona drag-drop collassata con label "Aggiungi foto di riferimento (opzionale)" — se si carica una foto mostra thumbnail + "Rimuovi"; non obbligatoria per abilitare il bottone
6. **Bottone** "Genera scheda" — disabilitato se textarea vuota, attivo altrimenti
7. **Loading state**: spinner + "Analisi in corso…"
8. **Error state**: messaggio rosso

### Flow al successo
```js
nav.go('droneResults', {
  result: data,        // JSON dalla API
  drone: selectedDrone,
  description: textareaValue,
})
```

---

## 3. `src/screens/DroneResults.jsx` — Risultati

### Props
- `data` (da `nav` state): `{ result, drone, description, readonly? }`
- Se `result` null → `nav.go('home')` (guard)

### Layout sezioni

**Header**
- Titolo (Playfair Display 24px bold)
- Badge `tipo_shot` (verde, pill uppercase)
- Badge difficoltà colorato: 1-2 verde, 3 giallo, 4-5 rosso — con voto numerico + motivazione sotto

**Joystick** (sezione visivamente distinta, background `var(--bg)`, bordo accent)
- Due colonne: Stick Sinistro | Stick Destro
- Label uppercase mono, valore in IBM Plex Mono 14px
- Note sotto se presente

**Quota + Movimento**
- Quota: pill mono con min–max metri
- Movimento: paragrafo full-width

**Volo** (3 pill affiancati)
- Modalità volo | Filtro ND | drone_consigliato

**Luce** (3 tip card con bordo accent, stile Plan.jsx)
- Ora ideale | Direzione | Condizioni

**Impostazioni camera** (2 tech pill, stile Results.jsx)
- ISO | Shutter — note sotto se presente

**Avvertenze** (se `avvertenze.length > 0`)
- Pill rosso/amber identici agli `errorPill` di Plan.jsx

**Esercizio pratico**
- Card con bordo `#B8860B` (oro), stile drill_pre_scatto di Plan.jsx

**Bottoni in fondo**
- Modalità normale: `Salva in Libreria` (secondary) + `Nuovo shot` (primary → `nav.go('drone')`)
- Modalità readonly: solo `← Chiudi` → `nav.go('library')`

### Salvataggio localStorage
```js
const LIBRARY_KEY = 'droneLibrary'
const lib = JSON.parse(localStorage.getItem(LIBRARY_KEY) || '[]')
lib.unshift({
  id: Date.now(),
  savedAt: new Date().toISOString(),
  drone,
  description,
  result,
})
localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib.slice(0, 100)))
```
Feedback visivo post-salvataggio: bottone cambia in "✓ Salvato" per 2s (stesso pattern CopyButton).

---

## 4. `src/screens/Library.jsx` — Libreria Shot

### Layout
1. `← Home` → `nav.go('home')`
2. Heading "Libreria shot" (Playfair Display)
3. **Filtri in cima**:
   - Pill toggle drone: `Tutti / Avata 1 / Mini 3 / Phantom 4`
   - Select tipo shot: `Tutti / orbita / dolly / reveal / top_down / follow / fpv / hyperlapse / hover / altro`
4. **Lista card** (filtrata):
   - Titolo (bold 15px)
   - Badge drone + badge tipo shot
   - Difficoltà (dot colorato)
   - Ora ideale (muted 12px)
   - Prime 2 righe del movimento (truncated, muted 13px)
   - Bottone delete `✕` in alto a destra — mostra confirm inline ("Eliminare?  Sì / No") senza dialog browser
5. **Stato vuoto**: messaggio elegante con CTA "Genera la tua prima scheda →" → `nav.go('drone')`

### Tap su card
```js
nav.go('droneResults', {
  result: item.result,
  drone: item.drone,
  description: item.description,
  readonly: true,
})
```

---

## 5. `src/App.jsx` — Routing

Stato aggiunto: `droneData` (object, inizialmente `null`).

```jsx
const nav = {
  go: (screen, data) => {
    if (data !== undefined) {
      if (screen === 'droneResults') setDroneData(data)
      else setResult(data)  // History replay, esistente
    }
    setScreen(screen)
  }
}
```

Routes aggiunte:
- `if (screen === 'drone') return <Drone nav={nav} />`
- `if (screen === 'droneResults') return <DroneResults data={droneData} nav={nav} />`
- `if (screen === 'library') return <Library nav={nav} />`

---

## 6. `src/screens/Home.jsx` — 4 Card

Rimozione del link testo "Storico analisi →". Al suo posto, **4 card full-width** identiche per struttura:

| Card | Emoji | Titolo | Sottotitolo | Route |
|------|-------|--------|-------------|-------|
| 1 | 📷 | Analizza foto | Carica una foto e ricevi un'analisi tecnica e artistica | `upload` |
| 2 | 🗺️ | Pianifica scatto | Descrivi la scena e ricevi una scheda tecnica completa | `plan` |
| 3 | 🚁 | Drone | Pianifica uno shot drone con scheda joystick completa | `drone` |
| 4 | 📚 | Libreria Shot | Le tue schede drone salvate | `library` |

Lo "Storico analisi" rimane accessibile ma spostato come link testo sotto le card (invariato).

---

## Considerazioni tecniche

- **Nessuna modifica a `storage.js`**: le funzioni `droneLibrary` sono inline in DroneResults e Library (2 funzioni semplici non meritano astrazione nel modulo storage)
- **Nessuna nuova dipendenza npm**
- **Il system prompt di `api/drone.js`** include l'equipment block già presente negli altri endpoint
- **Build target**: il frontend non cambia bundle (lazy loading non necessario a questi volumi)

---

## File da creare/modificare

| File | Azione |
|------|--------|
| `api/drone.js` | Crea |
| `src/screens/Drone.jsx` | Crea |
| `src/screens/DroneResults.jsx` | Crea |
| `src/screens/Library.jsx` | Crea |
| `src/App.jsx` | Modifica |
| `src/screens/Home.jsx` | Modifica |
