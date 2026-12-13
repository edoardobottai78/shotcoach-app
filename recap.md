# ShotCoach AI — Recap tecnico completo

> **Ultimo aggiornamento:** 10 giugno 2026  
> **URL produzione:** https://shotcoach-app.vercel.app  
> **Repository:** https://github.com/edoardobottai78/shotcoach-app

---

## Indice

1. [Panoramica](#panoramica)
2. [Stack tecnologico](#stack-tecnologico)
3. [Architettura](#architettura)
4. [Design system](#design-system)
5. [Funzionalità — Modalità 1: Analisi foto](#modalità-1-analisi-foto)
6. [Funzionalità — Modalità 2: Scouting location](#modalità-2-scouting-location)
7. [Funzionalità — Modalità 3: Pianifica scatto](#modalità-3-pianifica-scatto)
8. [Funzionalità — Modalità 4: Drone](#modalità-4-drone)
9. [Funzionalità — Storico analisi](#storico-analisi)
10. [Librerie Supabase](#librerie-supabase)
11. [PWA iOS](#pwa-ios)
12. [API Endpoints](#api-endpoints)
13. [Persistenza dati](#persistenza-dati)
14. [Equipment utente](#equipment-utente)
15. [Routing e navigazione](#routing-e-navigazione)
16. [Struttura file](#struttura-file)
17. [Variabili d'ambiente](#variabili-dambiente)
18. [Build e deploy](#build-e-deploy)

---

## Panoramica

ShotCoach AI è una **Progressive Web App** che funge da coach fotografico personale. Integra Claude claude-sonnet-4-6 (Anthropic) per fornire analisi tecniche e artistiche delle foto, pianificazione di scatti e sessioni drone. L'app è ottimizzata per uso mobile (iOS Safari) ma funziona su qualsiasi browser moderno.

**Modalità disponibili:**
| # | Modalità | Descrizione |
|---|----------|-------------|
| 1 | Analizza foto | Carica una foto e ricevi analisi tecnica + artistica con voti |
| 2 | Scouting location | Carica una foto iPhone di una location per ricevere raccomandazioni |
| 3 | Pianifica scatto | Descrive una scena a testo per ricevere scheda tecnica completa |
| 4 | Drone | Pianifica shot drone con scheda joystick dettagliata |
| 5 | Migliori Spot | Spot fotografici geolocalizzati vicino all'utente (OSM + Google Places + AI fallback) |

---

## Stack tecnologico

| Livello | Tecnologia | Note |
|---------|-----------|------|
| Frontend | React 18.3 | SPA, no router lib (routing manuale via stato) |
| Build | Vite 5.4 | ESM, HMR |
| Hosting | Vercel | Fluid Compute |
| Serverless functions | Vercel API Routes | `/api/*.js`, ESM, Node.js 24 |
| AI | Anthropic claude-sonnet-4-6 | `@anthropic-ai/sdk ^0.30`, temperature 0, JSON-only output |
| Database | Supabase | `@supabase/supabase-js ^2.106` |
| Storage locale | localStorage | Cache storico analisi + fallback offline |
| Mappe / POI | OpenStreetMap Overpass API | Gratuito, no key — viewpoint/parchi/monumenti |
| Mappe / POI | Google Places API (v1 classica) | Key: `GOOGLE_PLACES_API_KEY` — tourist_attraction nearby |
| Test | Vitest 2.1 + jsdom | `src/lib/score.test.js`, `src/lib/storage.test.js` |
| PWA | Manuale | manifest.json + sw.js (senza plugin) |

---

## Architettura

```
shotcoach-app/
├── api/                    ← Vercel serverless functions (ESM)
│   ├── analyze.js          ← Analisi foto + scouting (Vision)
│   ├── plan.js             ← Pianificazione scatto (testo)
│   ├── drone.js            ← Scheda tecnica drone (testo + Vision opzionale)
│   ├── recap.js            ← AI recap storico sessioni (testo)
│   ├── spots.js            ← Spot fotografici: OSM Overpass + Google Places
│   └── suggest-spots.js   ← AI fallback spot via Claude Haiku (quando < 3 risultati)
├── public/
│   ├── manifest.json       ← PWA manifest
│   ├── sw.js               ← Service Worker cache-first
│   ├── icon-192.png        ← PWA icon (generata via scripts/gen-icons.mjs)
│   └── icon-512.png
├── src/
│   ├── App.jsx             ← Root: stato globale + routing
│   ├── main.jsx            ← Entry point + SW registration
│   ├── index.css           ← CSS variables + reset + animazioni
│   ├── components/
│   │   ├── ScoreRing.jsx   ← Cerchio SVG score (0–10)
│   │   ├── Sparkline.jsx   ← Grafico SVG progressi storici
│   │   └── CopyButton.jsx  ← Copia testo negli appunti
│   ├── screens/
│   │   ├── Home.jsx        ← 5 card di navigazione + link storico
│   │   ├── Upload.jsx      ← Upload foto + toggle analisi/scouting
│   │   ├── Results.jsx     ← Risultati analisi (variante analisi + scouting)
│   │   ├── History.jsx     ← Storico + sparkline + AI recap
│   │   ├── Plan.jsx        ← Pianifica scatto + salva in libreria + readonly
│   │   ├── PlanLibrary.jsx ← Libreria schede scatto (Supabase)
│   │   ├── Drone.jsx       ← Inserimento shot drone
│   │   ├── DroneResults.jsx← Risultati drone + salva in libreria + readonly
│   │   ├── Library.jsx     ← Libreria shot drone (Supabase)
│   │   └── Spots.jsx       ← Migliori spot fotografici geolocalizzati + AI fallback
│   └── lib/
│       ├── supabase.js     ← Client Supabase + layer DB sessioni/recap (device_id, migrate, CRUD)
│       ├── storage.js      ← localStorage: cache sessioni + recap (fallback offline)
│       └── score.js        ← calcVotoGlobale + scoreColor
└── index.html              ← Meta PWA iOS + viewport-fit=cover
```

---

## Design system

Definito via **CSS variables** in `src/index.css`:

```css
--bg:      #F0EDE6   /* sfondo pagina (panna)         */
--primary: #2E5A4E   /* verde foresta (azioni primarie)*/
--text:    #1C1814   /* quasi-nero                    */
--muted:   #A89F92   /* grigio medio (testi secondari) */
--border:  #D8D3CB   /* bordi/separatori              */
--surface: #FFFFFF   /* card/superfici elevate        */

--score-green:  #27AE60
--score-yellow: #F39C12
--score-red:    #C0392B

--font-display: 'Playfair Display', serif   /* titoli */
--font-ui:      'Inter Tight', sans-serif   /* UI      */
--font-mono:    'IBM Plex Mono', monospace  /* valori tecnici */
```

**Principi di stile:**
- Stile inline React (no Tailwind, no CSS Modules)
- `border-radius` uniformi: 10–16px per card, 20px per pill/badge
- Transizioni `0.15s` per hover state
- `max-width: 480–560px` + `margin: 0 auto` per layout mobile-centrico
- `padding-bottom: 80px` su tutti gli screen per safe area mobile

---

## Modalità 1: Analisi foto

**Flusso:**
1. `Home` → `Upload` (card "Analizza foto")
2. Toggle modal: **Analizza foto** (default)
3. Carica JPG/PNG/WEBP (max 4 MB) via drag-drop o file picker
4. POST `/api/analyze` con `{ image: base64, media_type, mode: 'analysis' }`
5. Risposta JSON → `calcVotoGlobale` → `saveSession` (localStorage) → `Results`

**Output Claude:**
```json
{
  "soggetto": "...",
  "categoria": "paesaggio | ritratto | architettura | macro | street | dettaglio-close-up | altro",
  "voti": {
    "composizione": { "voto": 1-10, "giudizio": "..." },
    "tecnica":      { "voto": 1-10, "giudizio": "..." },
    "luce":         { "voto": 1-10, "giudizio": "..." },
    "impatto_visivo":{ "voto": 1-10, "giudizio": "..." }
  },
  "punti_di_forza": ["...", "...", "..."],
  "aree_di_miglioramento": [{ "problema": "...", "soluzione": "..." }, ...],
  "tip_scatto": { "apertura": "...", "iso": "...", "velocita": "...", "focale": "...", "composizione": "..." },
  "tip_postproduzione": { "lightroom": "...", "photoshop": "..." },
  "stile_riferimento": "..."
}
```

**UI Results — sezioni:**
- `ScoreRing` SVG con voto globale (media pesata 4 voti)
- Barre di progresso per ogni sotto-voto colorizzate via `scoreColor()`
- Punti di forza (pill verdi)
- Aree di miglioramento con `problema + soluzione`
- Impostazioni consigliate (griglia tech pill)
- Post produzione con `CopyButton` per Lightroom e Photoshop
- Ispirazione (citazione fotografo di riferimento)

---

## Modalità 2: Scouting location

**Flusso:**
1. `Upload` → toggle **Scouting location**
2. Stessa UI upload, emoji 🗺 + testo adattato
3. POST `/api/analyze` con `{ image: base64, media_type, mode: 'scouting' }`
4. Risposta JSON → `Results` (variante scouting — **non** salvata in localStorage)

**Output Claude (SCOUTING_PROMPT):**
```json
{
  "soggetto": "...",
  "categoria": "...",
  "potenziale_scena": 1-10,
  "lettura_luce": "analisi luce nella foto iPhone",
  "momento_ideale": "quando tornare per la luce migliore",
  "composizione_consigliata": ["...", "...", "..."],
  "impostazioni_consigliate": { "apertura": "...", "velocita": "...", "iso": "...", "focale": "..." },
  "attrezzatura_utile": ["...", "..."],
  "insidie_da_evitare": ["...", "...", "..."]
}
```

**Discriminazione in Results.jsx:** `if (result.potenziale_scena != null)` → componente `ScoutingResults`

**UI ScoutingResults — sezioni:**
- `ScoreRing` con `potenziale_scena`
- Card "Lettura luce attuale" (bordo verde)
- Card "Momento ideale" (bordo oro)
- Composizione consigliata (tip card)
- Impostazioni (griglia 2×2)
- Attrezzatura utile (pill verdi)
- Insidie da evitare (error pill rossi)

---

## Modalità 3: Pianifica scatto

**Flusso:**
1. `Home` → `Plan` (card "Pianifica scatto")
2. Textarea descrizione scena + toggle fotocamera (Mirrorless/Reflex ↔ Smartphone)
3. POST `/api/plan` con `{ descrizione, tipo_fotocamera }`
4. Risposta JSON → visualizzazione scheda + pulsante "Salva in Libreria"

**Output Claude:**
```json
{
  "soggetto": "...",
  "categoria": "paesaggio | ritratto | architettura | macro | street | dettaglio-close-up | altro",
  "difficolta_scena": 1-5,
  "impostazioni": {
    "apertura": "valore — spiegazione",
    "velocita": "valore — spiegazione",
    "iso":      "valore — spiegazione",
    "focale":   "valore — spiegazione"
  },
  "composizione": ["...", "...", "...", "..."],
  "luce":           ["...", "...", "...", "..."],
  "errori_da_evitare": ["...", "...", "...", "..."],
  "momento_ideale": "...",
  "drill_pre_scatto": "..."
}
```

**Adattamento smartphone:** il prompt indica a Claude di adattare le impostazioni per computational photography, portrait mode, ecc. quando `tipo_fotocamera === 'smartphone'`.

**UI Plan — sezioni:**
- `SettingPill` griglia 2×2: apertura/velocità/ISO/focale (valore `—` spiegazione)
- `DifficultyDots` 5 punti per `difficolta_scena`
- `TipCard` per composizione e luce (bordo sinistro verde)
- Error pill per errori da evitare (rosso)
- Card "Momento ideale" (bordo verde spesso)
- Card "Drill pre-scatto" (bordo oro)
- Pulsanti: **Salva in Libreria** + **Nuovo scatto**

**Readonly mode:** quando aperta da PlanLibrary con `{ readonly: true }`, Plan.jsx:
- Nasconde form di input
- Nasconde pulsanti salva/reset
- Mostra "← Chiudi" che torna a `plan-library`
- Mostra "← Libreria" in alto invece di "← Indietro"

---

## Modalità 4: Drone

**Flusso:**
1. `Home` → `Drone` (card "Drone")
2. Selezione drone: **Avata 1** / **Mini 3** / **Phantom 4**
3. Textarea descrizione shot + foto di riferimento opzionale (drag-drop)
4. POST `/api/drone` con `{ description, drone, image?, media_type? }`
5. Risposta JSON → `DroneResults`

**Drone specs nel sistema:**
| Drone | Descrizione |
|-------|-------------|
| `avata1` | DJI Avata 1 (FPV, no obstacle avoidance, 18 min batteria, grandangolo fisso ~120° FOV) |
| `mini3`  | DJI Mini 3 (C0 <250g, 38 min batteria, obstacle avoidance, versatile) |
| `phantom4` | DJI Phantom 4 (Legacy A3, 28 min batteria, obstacle avoidance, cinematografico stabile) |

**Output Claude:**
```json
{
  "titolo": "...",
  "drone_consigliato": "avata1 | mini3 | phantom4",
  "tipo_shot": "orbita | dolly | reveal | top_down | follow | fpv | hyperlapse | hover | altro",
  "quota": { "min": number, "max": number, "unita": "metri" },
  "movimento": "...",
  "joystick": {
    "stick_sinistro": "direzione e % per altitudine/yaw",
    "stick_destro":   "direzione e % per pitch/roll/traslazione",
    "note": "... o null"
  },
  "modalita_volo": "Normal | Cine | Sport | Manual | Tripod",
  "filtro_nd": "Nessuno | ND8 | ND16 | ND32 | ND64",
  "luce": { "ora_ideale": "...", "direzione": "...", "condizioni": "..." },
  "impostazioni_camera": { "iso": "...", "shutter": "...", "note": "... o null" },
  "difficolta": { "voto": 1-5, "motivazione": "..." },
  "avvertenze": ["...", "..."],
  "esercizio_pratico": "... (max 80 parole)"
}
```

**Foto di riferimento:** se caricata, Claude analizza angolo/luce/composizione e le integra nella scheda senza modificare la struttura JSON.

**UI DroneResults — sezioni:**
- Header con titolo + badge drone + badge tipo shot
- Quota (range min–max in metri)
- Descrizione movimento
- Scheda joystick (stick sinistro / destro)
- Modalità volo + filtro ND (pill)
- Luce (ora ideale, direzione, condizioni)
- Impostazioni camera (ISO, shutter)
- Difficoltà (voto 1–5 + motivazione, colorato)
- Avvertenze (error pill)
- Esercizio pratico (card bordo oro)
- Pulsante "Salva in Libreria"

---

## Storico analisi

**Screen:** `History.jsx`  
**Storage primario:** Supabase (`shotcoach_sessions`) — persistenza cross-device  
**Storage secondario:** localStorage (chiave `shotcoach_sessions`, max 50) — cache offline + fallback

**Migrazione automatica:** al primo avvio dopo il deploy, `migrateFromLocalStorage()` (chiamata in `App.jsx`) legge il localStorage esistente, carica tutto su Supabase e imposta il flag `shotcoach_migrated`. Operazione idempotente.

**device_id:** UUID anonimo generato al primo avvio, salvato in localStorage (`shotcoach_device_id`). Identifica il dispositivo senza login.

**Flusso salvataggio sessione (Upload.jsx):**
```js
const session = { id: String(Date.now()), date, subject, categoria, voto_globale, result }
saveSession(session)               // localStorage sincrono (UI immediata)
dbSaveSession(session).catch(...)  // Supabase asincrono in background
```

**Flusso caricamento (History.jsx):**
```js
// Mostra subito localStorage, poi aggiorna con Supabase
useState(() => getSessions())      // init con cache locale
useEffect(() => {
  dbGetSessions().then(setSessions) // aggiorna con dati remoti
  dbGetRecap().then(setRecap)
}, [])
```

**Contenuto sessione salvata:**
```js
{
  id: string,          // String(Date.now())
  date: string,        // ISO string
  subject: string,
  categoria: string,
  voto_globale: number,
  result: object       // JSON completo
}
```

**AI Recap automatico:**
- Si attiva quando `sessions.length % 5 === 0` e `sessions.length >= 5`
- POST `/api/recap` con ultime 5 sessioni
- Risultato salvato in localStorage (chiave `shotcoach_recap`) con campo `tier`
- Evita ri-calcolo se già esiste un recap per lo stesso numero di sessioni

**Output recap:**
```json
{
  "periodo":                  "Ultime 5 sessioni",
  "punto_di_forza_dominante": "...",
  "area_critica":             "...",
  "trend":                    "in miglioramento | stabile | da lavorare",
  "consiglio_focus":          "esercizio pratico da fare",
  "progressione_voti":        "commento sul trend numerico"
}
```

**Componente RecapCard:** mostra trend con icona (↗/→/↘) + 3 row (forza, critica, trend voti) + "Prossimo esercizio"

**Sparkline SVG:** `src/components/Sparkline.jsx`
- Visibile quando ≥ 2 sessioni con voti
- Toggle **Globale** / **Dettaglio**
- 4 serie: composizione (verde), tecnica (oro), luce (blu), impatto_visivo (viola)
- Dimensioni: W=500 H=130, padding L=28 R=12 T=10 B=28
- Punti interattivi (hover highlight)
- Etichette asse Y (0–10)

**Contact sheet:** griglia `repeat(auto-fill, minmax(130px, 1fr))` con card 1:1, tap → riapertura risultato

---

## Migliori Spot

**Screen:** `Spots.jsx` — accessibile da Home (card "📍 Migliori Spot")

**Flusso:**
1. Apertura schermata → `navigator.geolocation.getCurrentPosition()`
2. Reverse geocoding via Nominatim per ricavare il nome della città (mostrato nel sottotitolo)
3. POST `/api/spots` con `{ lat, lon, radius: 8000 }` — query parallela su OSM + Google Places
4. Lista risultati con filtri per categoria
5. Se risultati < 3 → appare bottone "✦ Chiedi all'AI" → POST `/api/suggest-spots`

**Fonti dati:**

| Fonte | Endpoint | Key | Tipi cercati |
|-------|----------|-----|-------------|
| OSM Overpass | `overpass-api.de/api/interpreter` | Nessuna | viewpoint, peak, waterfall, beach, artwork, castle, ruins, monument, archaeological_site, park, nature_reserve |
| Google Places | `maps.googleapis.com/maps/api/place/nearbysearch/json` | `GOOGLE_PLACES_API_KEY` | `type=tourist_attraction` |
| Claude Haiku (fallback) | `/api/suggest-spots` | `ANTHROPIC_API_KEY` | Suggerimenti AI basati su città rilevata |

**Categorie e icone:**

| Categoria | Icona | Trigger OSM | Trigger Google |
|-----------|-------|-------------|----------------|
| panoramico | 🏔️ | viewpoint, peak, cliff | — |
| natura | 🌿 | waterfall, beach, park, nature_reserve, wood, forest | park, national_park, beach, campground, marina |
| storico | 🏛️ | castle, ruins, monument, archaeological_site | museum, church, historical_landmark |
| arte | 🎨 | artwork, arts_centre | art_gallery, sculpture |
| attrazione | ⭐ | tutto il resto | tutto il resto |

**Deduplicazione:** gli spot OSM e Google con coordinate entro ~11m (`.toFixed(4)`) vengono mergiati.

**AI Fallback (`/api/suggest-spots`):**
- Modello: `claude-haiku-4-5-20251001` (veloce ed economico)
- Input: `{ city, lat, lon }` — usa il nome città se disponibile
- Output: array di 5 suggerimenti con `nome`, `categoria`, `descrizione`, `perche_fotografare`
- Trigger: `spots.length < 3` dopo il caricamento normale
- I risultati AI sono mostrati in una sezione separata "Suggeriti dall'AI" con bordo verde

**Navigazione verso lo spot:** tap sulla card → `https://maps.apple.com/?daddr=LAT,LON&dirflg=d`

---

## Librerie Supabase

### shotcoach_drone_library

Tabella per le schede drone salvate.

| Colonna | Tipo | Note |
|---------|------|------|
| `id` | uuid | PK auto |
| `drone` | text | `avata1 | mini3 | phantom4` |
| `description` | text | testo inserito dall'utente |
| `result` | jsonb | JSON completo della scheda |
| `saved_at` | timestamptz | data salvataggio |

**Operazioni:** INSERT (DroneResults), SELECT ORDER BY saved_at DESC (Library), DELETE (Library)

**UI Library:**
- Filtro pill per drone (Tutti / Avata 1 / Mini 3 / Phantom 4)
- Select per tipo shot (9 tipi + tutti)
- Card: titolo, badge drone, badge tipo, ora ideale, movimento preview
- Delete con conferma inline (Sì/No)
- Tap → `DroneResults` in readonly mode

### shotcoach_plan_library

Tabella per le schede di pianificazione scatto salvate.

| Colonna | Tipo | Note |
|---------|------|------|
| `id` | uuid | PK auto |
| `description` | text | testo inserito dall'utente |
| `tipo_fotocamera` | text | `mirrorless | smartphone` |
| `result` | jsonb | JSON completo della scheda |
| `saved_at` | timestamptz | data salvataggio |

**Operazioni:** INSERT (Plan), SELECT ORDER BY saved_at DESC (PlanLibrary), DELETE (PlanLibrary)

**UI PlanLibrary:**
- Filtro pill per fotocamera (Tutte / Mirrorless·Reflex / Smartphone)
- Card: soggetto, badge camera, badge categoria, preview descrizione, data
- Delete con conferma inline
- Tap → `Plan` in readonly mode

---

## PWA iOS

**manifest.json** (`public/`):
```json
{
  "name": "ShotCoach AI",
  "short_name": "ShotCoach",
  "description": "Il tuo coach fotografico personale",
  "background_color": "#F0EDE6",
  "theme_color": "#2E5A4E",
  "display": "standalone",
  "orientation": "portrait",
  "start_url": "/",
  "scope": "/",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

**Service Worker** (`public/sw.js`):
- Strategia **cache-first** per: `/assets/`, `.png`, `.svg`, `/manifest.json`
- Strategia **network-first** per: HTML
- **Bypass** per: `/api/*` (mai cachati)

**Meta tags iOS** (`index.html`):
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="ShotCoach">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="manifest" href="/manifest.json">
```

**Safe area insets** (`src/index.css`):
```css
body {
  padding-bottom: env(safe-area-inset-bottom);
  min-height: 100dvh;
}
```

**Icon generation:** script Node.js puro (`scripts/gen-icons.mjs`) con encoder PNG manuale (zlib + CRC32) e font bitmap 7×7 pixel per le iniziali "SC". Eseguibile con `npm run gen-icons`.

**SW registration** (`src/main.jsx`):
```js
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
  })
}
```

---

## API Endpoints

Tutti i file in `/api/`, ESM, pattern `export default async function handler(req, res)`.

### POST /api/analyze

| Param | Tipo | Required | Note |
|-------|------|----------|------|
| `image` | string | ✓ | Base64 dell'immagine |
| `media_type` | string | ✓ | `image/jpeg | image/png | image/webp | image/gif` |
| `mode` | string | — | `'analysis'` (default) o `'scouting'` |

- Max tokens: 2048
- Usa Vision (immagine inline)
- Seleziona `SYSTEM_PROMPT` o `SCOUTING_PROMPT` in base al `mode`

### POST /api/plan

| Param | Tipo | Required |
|-------|------|----------|
| `descrizione` | string | ✓ |
| `tipo_fotocamera` | string | ✓ — `'mirrorless' | 'smartphone'` |

- Max tokens: 2048
- Solo testo (nessuna immagine)

### POST /api/drone

| Param | Tipo | Required | Note |
|-------|------|----------|------|
| `description` | string | ✓ | Descrizione dello shot |
| `drone` | string | ✓ | `'avata1' | 'mini3' | 'phantom4'` |
| `image` | string | — | Base64 foto di riferimento |
| `media_type` | string | — | Richiesto se `image` presente |

- Max tokens: 2048
- System prompt dinamico via `buildSystemPrompt(drone)`

### POST /api/recap

| Param | Tipo | Required |
|-------|------|----------|
| `sessions` | array | ✓ — array di oggetti sessione |

- Max tokens: 1024
- Solo testo

**Pattern comune a tutti gli endpoint:**
1. Validazione metodo (solo POST)
2. Validazione parametri obbligatori
3. `client.messages.create()` con `temperature: 0`
4. Strip eventuale fence markdown (`` ```json ... ``` ``)
5. `JSON.parse()` del risultato
6. Gestione errori con log `console.error` e risposta 500

---

## Persistenza dati

| Dati | Storage | Chiave/Tabella | Limite |
|------|---------|----------------|--------|
| Sessioni analisi foto | localStorage | `shotcoach_sessions` | 50 sessioni (FIFO) |
| AI recap sessioni | localStorage | `shotcoach_recap` | 1 oggetto + campo `tier` |
| Schede drone | Supabase | `shotcoach_drone_library` | illimitato |
| Schede pianificazione | Supabase | `shotcoach_plan_library` | illimitato |

**Client Supabase** (`src/lib/supabase.js`):
```js
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```
> ⚠ Il prefisso `VITE_` è obbligatorio per esporre le variabili al browser in Vite.

---

## Equipment utente

Incluso in tutti e 4 i system prompt API come blocco fisso:

```
The user's equipment:
- Drone: DJI Avata 1 (FPV), DJI Mini 3, DJI Phantom 4
- Camera: Canon EOS 760D
- Lenses: Canon EF-S 18-200mm f/3.5-5.6 IS, Canon EF 35mm f/2 IS USM,
          Canon EF 300mm f/4 L IS, Sigma 17-70mm f/2.8-4 DC,
          Sigma 10-20mm f/4-5.6 DC HSM
- Filters: Hoya 58mm kit (UV, PLC, ND), Hoya 77mm kit (UV, PLC, ND)
```

Questo permette a Claude di:
- Consigliare obiettivi specifici nel kit dell'utente
- Adattare i valori di esposizione al sensore APS-C del 760D
- Suggerire filtri ND appropriati per le riprese drone
- Avvisare quando uno shot richiede capacità non disponibili (es. obstacle avoidance su Avata 1)

---

## Routing e navigazione

Sistema di routing **manuale** basato su stato React in `App.jsx`. Nessuna libreria di routing.

```js
const nav = {
  go: (screen, data) => {
    if (data !== undefined) {
      if (screen === 'droneResults') setDroneData(data)
      else if (screen === 'plan')    setPlanData(data)
      else                           setResult(data)
    } else if (screen === 'plan') {
      setPlanData(null)  // reset per evitare stale readonly state
    }
    setScreen(screen)
  }
}
```

**Screens disponibili:**

| Screen | Componente | Dati ricevuti |
|--------|-----------|---------------|
| `home` | `Home` | — |
| `upload` | `Upload` | — |
| `results` | `Results` | `result` (analisi o scouting) |
| `history` | `History` | — |
| `plan` | `Plan` | `planData` (nullable, readonly se `{readonly:true}`) |
| `plan-library` | `PlanLibrary` | — |
| `drone` | `Drone` | — |
| `droneResults` | `DroneResults` | `droneData` |
| `library` | `Library` | — |

**Readonly mode (Plan + DroneResults):**
- Attivato passando `{ result, description, tipo_fotocamera/drone, readonly: true }` via `nav.go()`
- Nasconde form input e pulsanti di azione
- Mostra "← Chiudi" che torna alla libreria di provenienza

---

## Struttura file

```
/
├── api/
│   ├── analyze.js
│   ├── drone.js
│   ├── plan.js
│   └── recap.js
├── public/
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── manifest.json
│   └── sw.js
├── scripts/
│   └── gen-icons.mjs        ← Generatore icone PNG puro Node.js
├── src/
│   ├── App.jsx
│   ├── index.css
│   ├── main.jsx
│   ├── components/
│   │   ├── CopyButton.jsx
│   │   ├── ScoreRing.jsx
│   │   └── Sparkline.jsx
│   ├── lib/
│   │   ├── score.js
│   │   ├── score.test.js
│   │   ├── storage.js
│   │   ├── storage.test.js
│   │   └── supabase.js
│   └── screens/
│       ├── Drone.jsx
│       ├── DroneResults.jsx
│       ├── History.jsx
│       ├── Home.jsx
│       ├── Library.jsx
│       ├── Plan.jsx
│       ├── PlanLibrary.jsx
│       ├── Results.jsx
│       └── Upload.jsx
├── index.html
├── package.json
├── vite.config.js
└── vercel.json
```

---

## Variabili d'ambiente

### Vercel (server-side — API routes)
| Nome | Uso |
|------|-----|
| `ANTHROPIC_API_KEY` | Chiave API Anthropic per tutti e 4 gli endpoint |

### Vercel (client-side — Vite browser)
| Nome | Uso |
|------|-----|
| `VITE_SUPABASE_URL` | URL progetto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Chiave pubblica anonima Supabase |

> ⚠ **Importante:** Le variabili Supabase devono avere il prefisso `VITE_` per essere esposte al browser da Vite. Le versioni senza prefisso (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) sono utilizzabili solo nelle API routes server-side.

### Sviluppo locale
File `.env.local` (gitignored):
```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxx...
```
La variabile `ANTHROPIC_API_KEY` viene iniettata da Vercel durante il deploy; in locale si può aggiungere a `.env.local`.

---

## Build e deploy

**Build locale:**
```bash
npm run build          # Vite build → dist/
npm run dev            # Dev server localhost:5173
npm run test           # Vitest unit tests
npm run gen-icons      # Rigenera icon-192.png e icon-512.png
```

**Deploy:**
```bash
vercel --prod          # Deploy in produzione
vercel                 # Deploy preview
```

**Build output attuale:**
```
✓ 87 modules transformed
dist/assets/index-[hash].js   ~415 kB
dist/index.html
```

**Vercel project config** (`.vercel/project.json`):
```json
{ "projectId": "...", "orgId": "..." }
```

**vercel.json:** configurazione standard Vercel per SPA (rewrites verso `index.html` per client-side routing).

---

## Note e pattern rilevanti

### calcVotoGlobale
```js
// src/lib/score.js
// Pesi: composizione 30%, tecnica 25%, luce 25%, impatto_visivo 20%
export function calcVotoGlobale({ composizione, tecnica, luce, impatto_visivo }) {
  return +(composizione * 0.30 + tecnica * 0.25 + luce * 0.25 + impatto_visivo * 0.20).toFixed(1)
}

export function scoreColor(score) {
  if (score >= 8) return 'var(--score-green)'
  if (score >= 6) return 'var(--score-yellow)'
  return 'var(--score-red)'
}
```

### JSON parsing robusto (tutti gli endpoint)
```js
const cleaned = content.text.replace(/^```json\s*|\s*```$/g, '').trim()
result = JSON.parse(cleaned)
```
Rimuove eventuali fence markdown prima del parse, anche se il system prompt chiede output JSON puro.

### Pattern stato duale (saving/saved)
Usato in Plan.jsx e DroneResults.jsx per il pulsante di salvataggio:
- `saving: true` → "Salvando…" + disabled
- `saved: true` → "✓ Salvato" + reset dopo 2000ms
- `saveError` → messaggio di errore sotto il pulsante

### Stale readonly state prevention
In `App.jsx`, navigare a `'plan'` **senza** dati resetta `planData = null`, evitando che il form si apra in modalità readonly dopo aver visitato la libreria:
```js
} else if (screen === 'plan') {
  setPlanData(null)
}
```
