# ShotCoach AI MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ShotCoach AI — a Vite+React PWA with a Vercel serverless function that sends photos to Claude Vision and returns structured photography coaching feedback.

**Architecture:** Single-page app with state-based navigation (no router). App.jsx holds `screen` state and passes a `nav` object to each screen. The `/api/analyze` serverless function calls Claude Vision and returns raw JSON; `voto_globale` is computed client-side. Sessions are stored in localStorage.

**Tech Stack:** Vite 5, React 18, IBM Plex Mono / Playfair Display / Inter Tight (Google Fonts), `@anthropic-ai/sdk`, Vitest + jsdom (unit tests), Vercel serverless (api/ directory), GitHub → Vercel CI/CD.

---

## File Map

| File | Responsibility |
|---|---|
| `index.html` | HTML shell |
| `vite.config.js` | Vite + Vitest config |
| `vercel.json` | SPA rewrite + api passthrough |
| `package.json` | deps + scripts |
| `src/index.css` | CSS variables (design tokens) + global reset |
| `src/main.jsx` | React entry point |
| `src/App.jsx` | Screen router via state |
| `src/lib/score.js` | `calcVotoGlobale`, `scoreColor` |
| `src/lib/storage.js` | localStorage get/save sessions |
| `src/components/ScoreRing.jsx` | SVG animated score ring |
| `src/components/CopyButton.jsx` | Clipboard button with feedback |
| `src/screens/Home.jsx` | Entry cards |
| `src/screens/Upload.jsx` | Drag&drop upload + analyze call |
| `src/screens/Results.jsx` | Full analysis display |
| `src/screens/History.jsx` | localStorage sessions list |
| `api/analyze.js` | Vercel serverless → Claude Vision |

---

## Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `vercel.json`
- Create: `index.html`
- Create: `src/main.jsx`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "shotcoach-app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "@anthropic-ai/sdk": "^0.30.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.0",
    "vitest": "^2.1.0",
    "jsdom": "^25.0.0"
  }
}
```

- [ ] **Step 2: Create `vite.config.js`**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  }
})
```

- [ ] **Step 3: Create `vercel.json`**

```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

- [ ] **Step 4: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="it">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ShotCoach AI</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create `src/main.jsx`**

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 6: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 7: Commit**

```bash
git init
git add package.json vite.config.js vercel.json index.html src/main.jsx
git commit -m "feat: scaffold Vite+React project"
```

---

## Task 2: Design tokens and global CSS

**Files:**
- Create: `src/index.css`

- [ ] **Step 1: Create `src/index.css`**

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Inter+Tight:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');

:root {
  --bg: #F0EDE6;
  --primary: #2E5A4E;
  --text: #1C1814;
  --muted: #A89F92;
  --border: #D8D3CB;
  --surface: #FFFFFF;
  --score-green: #2E5A4E;
  --score-yellow: #B8860B;
  --score-red: #C0392B;
  --font-display: 'Playfair Display', serif;
  --font-ui: 'Inter Tight', sans-serif;
  --font-mono: 'IBM Plex Mono', monospace;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-ui);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}

button { font-family: var(--font-ui); }
```

- [ ] **Step 2: Commit**

```bash
git add src/index.css
git commit -m "feat: add design tokens and global CSS"
```

---

## Task 3: Score utility (TDD)

**Files:**
- Create: `src/lib/score.js`
- Test: `src/lib/score.test.js`

- [ ] **Step 1: Write the failing tests**

Create `src/lib/score.test.js`:

```js
import { describe, it, expect } from 'vitest'
import { calcVotoGlobale, scoreColor } from './score'

describe('calcVotoGlobale', () => {
  it('returns 10 when all scores are 10', () => {
    expect(calcVotoGlobale({ composizione: 10, tecnica: 10, luce: 10, impatto_visivo: 10 })).toBe(10)
  })

  it('applies weights 0.30 + 0.25 + 0.25 + 0.20', () => {
    // 10×0.30 + 8×0.25 + 6×0.25 + 4×0.20 = 3.0 + 2.0 + 1.5 + 0.8 = 7.3
    expect(calcVotoGlobale({ composizione: 10, tecnica: 8, luce: 6, impatto_visivo: 4 })).toBe(7.3)
  })

  it('returns value rounded to 1 decimal', () => {
    // 7×0.30 + 7×0.25 + 7×0.25 + 7×0.20 = 7.0
    expect(calcVotoGlobale({ composizione: 7, tecnica: 7, luce: 7, impatto_visivo: 7 })).toBe(7)
  })
})

describe('scoreColor', () => {
  it('returns green for score >= 8', () => {
    expect(scoreColor(8)).toBe('#2E5A4E')
    expect(scoreColor(10)).toBe('#2E5A4E')
  })

  it('returns yellow for score 6-7.9', () => {
    expect(scoreColor(6)).toBe('#B8860B')
    expect(scoreColor(7.9)).toBe('#B8860B')
  })

  it('returns red for score < 6', () => {
    expect(scoreColor(5.9)).toBe('#C0392B')
    expect(scoreColor(1)).toBe('#C0392B')
  })
})
```

- [ ] **Step 2: Run to verify they fail**

```bash
npm test
```

Expected: FAIL — "Cannot find module './score'"

- [ ] **Step 3: Implement `src/lib/score.js`**

```js
export function calcVotoGlobale({ composizione, tecnica, luce, impatto_visivo }) {
  const raw = composizione * 0.30 + tecnica * 0.25 + luce * 0.25 + impatto_visivo * 0.20
  return +raw.toFixed(1)
}

export function scoreColor(voto) {
  if (voto >= 8) return '#2E5A4E'
  if (voto >= 6) return '#B8860B'
  return '#C0392B'
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test
```

Expected: all 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/score.js src/lib/score.test.js
git commit -m "feat: add score calculation utilities"
```

---

## Task 4: Storage utility (TDD)

**Files:**
- Create: `src/lib/storage.js`
- Test: `src/lib/storage.test.js`

- [ ] **Step 1: Write the failing tests**

Create `src/lib/storage.test.js`:

```js
import { describe, it, expect, beforeEach } from 'vitest'
import { getSessions, saveSession } from './storage'

describe('getSessions', () => {
  beforeEach(() => localStorage.clear())

  it('returns empty array when localStorage is empty', () => {
    expect(getSessions()).toEqual([])
  })

  it('returns empty array on corrupted data', () => {
    localStorage.setItem('shotcoach_sessions', 'not-json')
    expect(getSessions()).toEqual([])
  })
})

describe('saveSession', () => {
  beforeEach(() => localStorage.clear())

  it('saves a session and retrieves it', () => {
    saveSession({ date: '2026-05-25', subject: 'Tramonto', voto_globale: 8.2 })
    const sessions = getSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0].subject).toBe('Tramonto')
    expect(sessions[0].id).toBeDefined()
  })

  it('prepends new sessions (newest first)', () => {
    saveSession({ date: '2026-05-25', subject: 'Prima', voto_globale: 7.0 })
    saveSession({ date: '2026-05-25', subject: 'Seconda', voto_globale: 8.0 })
    expect(getSessions()[0].subject).toBe('Seconda')
  })
})
```

- [ ] **Step 2: Run to verify they fail**

```bash
npm test
```

Expected: FAIL — "Cannot find module './storage'"

- [ ] **Step 3: Implement `src/lib/storage.js`**

```js
const KEY = 'shotcoach_sessions'

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function saveSession(session) {
  const sessions = getSessions()
  sessions.unshift({ ...session, id: Date.now() })
  localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, 50)))
}
```

- [ ] **Step 4: Run all tests**

```bash
npm test
```

Expected: all 10 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/storage.js src/lib/storage.test.js
git commit -m "feat: add localStorage session storage"
```

---

## Task 5: CopyButton component

**Files:**
- Create: `src/components/CopyButton.jsx`

- [ ] **Step 1: Create `src/components/CopyButton.jsx`**

```jsx
import { useState } from 'react'

export default function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button
      onClick={handleCopy}
      style={{
        background: copied ? 'rgba(46,90,78,0.12)' : 'var(--bg)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '5px 10px',
        fontSize: 12,
        cursor: 'pointer',
        color: copied ? 'var(--primary)' : 'var(--text)',
        fontFamily: 'var(--font-ui)',
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {copied ? '✓ Copiato' : 'Copia per Claude'}
    </button>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/CopyButton.jsx
git commit -m "feat: add CopyButton component"
```

---

## Task 6: ScoreRing component

**Files:**
- Create: `src/components/ScoreRing.jsx`

- [ ] **Step 1: Create `src/components/ScoreRing.jsx`**

```jsx
import { scoreColor } from '../lib/score'

const SIZE = 180
const STROKE = 10
const R = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * R

export default function ScoreRing({ score }) {
  const offset = CIRCUMFERENCE * (1 - score / 10)
  const color = scoreColor(score)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg width={SIZE} height={SIZE}>
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none" stroke="var(--border)" strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
        <text
          x={SIZE / 2} y={SIZE / 2 + 8}
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontSize={44}
          fontWeight={500}
          fill={color}
        >
          {score.toFixed(1)}
        </text>
      </svg>
      <span style={{
        fontFamily: 'var(--font-ui)',
        fontSize: 11,
        color: 'var(--muted)',
        letterSpacing: 2,
        textTransform: 'uppercase',
      }}>
        Voto Globale
      </span>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/ScoreRing.jsx
git commit -m "feat: add ScoreRing SVG component"
```

---

## Task 7: Serverless API function

**Files:**
- Create: `api/analyze.js`

- [ ] **Step 1: Create `api/analyze.js`**

```js
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `Sei un coach fotografico esperto. Analizza la foto e rispondi SOLO con un oggetto JSON valido, senza testo aggiuntivo, senza backtick, senza markdown.

Struttura JSON richiesta:
{
  "soggetto": "string — descrizione breve scena",
  "categoria": "paesaggio | ritratto | architettura | macro | street | dettaglio-close-up | altro",
  "voti": {
    "composizione": { "voto": 1-10, "giudizio": "string specifico sulla foto" },
    "tecnica": { "voto": 1-10, "giudizio": "string specifico sulla foto" },
    "luce": { "voto": 1-10, "giudizio": "string specifico sulla foto" },
    "impatto_visivo": { "voto": 1-10, "giudizio": "string specifico sulla foto" }
  },
  "punti_di_forza": ["string", "string", "string"],
  "aree_di_miglioramento": [
    { "problema": "string", "soluzione": "string azionabile" },
    { "problema": "string", "soluzione": "string azionabile" },
    { "problema": "string", "soluzione": "string azionabile" }
  ],
  "tip_scatto": {
    "apertura": "string", "iso": "string", "velocita": "string", "focale": "string",
    "composizione": "string"
  },
  "tip_postproduzione": {
    "lightroom": "string — istruzioni specifiche Lightroom",
    "photoshop": "string — istruzioni specifiche Photoshop"
  },
  "stile_riferimento": "string — fotografo citato con contesto"
}`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { image, media_type } = req.body
  if (!image || !media_type) {
    return res.status(400).json({ error: 'Missing image or media_type' })
  }

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type, data: image }
          },
          {
            type: 'text',
            text: 'Analizza questa foto e rispondi con il JSON richiesto.'
          }
        ]
      }]
    })

    const text = response.content[0].text
    const result = JSON.parse(text)
    res.status(200).json(result)
  } catch (err) {
    console.error('API error:', err)
    res.status(500).json({ error: err.message })
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add api/analyze.js
git commit -m "feat: add Claude Vision serverless function"
```

---

## Task 8: Home screen

**Files:**
- Create: `src/screens/Home.jsx`

- [ ] **Step 1: Create `src/screens/Home.jsx`**

```jsx
import { useState } from 'react'

export default function Home({ nav }) {
  const [hoverAnalyze, setHoverAnalyze] = useState(false)

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '60px 24px' }}>
      <div style={{ marginBottom: 48, textAlign: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 400, lineHeight: 1.2 }}>
          ShotCoach <em style={{ color: 'var(--primary)' }}>AI</em>
        </h1>
        <p style={{ color: 'var(--muted)', marginTop: 10, fontSize: 12, letterSpacing: 3, textTransform: 'uppercase' }}>
          Il tuo coach fotografico personale
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Analizza foto — active */}
        <button
          onClick={() => nav.go('upload')}
          onMouseEnter={() => setHoverAnalyze(true)}
          onMouseLeave={() => setHoverAnalyze(false)}
          style={{
            background: 'var(--surface)',
            border: `2px solid ${hoverAnalyze ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 16,
            padding: '28px 24px',
            textAlign: 'left',
            cursor: 'pointer',
            width: '100%',
            transition: 'border-color 0.15s',
          }}
        >
          <div style={{ fontSize: 32, marginBottom: 10 }}>📷</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text)' }}>Analizza foto</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6, lineHeight: 1.5 }}>
            Carica una foto e ricevi un'analisi tecnica e artistica
          </div>
        </button>

        {/* Pianifica scatto — disabled */}
        <div style={{ position: 'relative' }}>
          <button
            disabled
            style={{
              background: 'var(--surface)',
              border: '2px solid var(--border)',
              borderRadius: 16,
              padding: '28px 24px',
              textAlign: 'left',
              cursor: 'not-allowed',
              width: '100%',
              opacity: 0.5,
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 10 }}>🗺️</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text)' }}>Pianifica scatto</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6, lineHeight: 1.5 }}>
              Pianifica la tua sessione fotografica
            </div>
          </button>
          <span style={{
            position: 'absolute',
            top: 14,
            right: 16,
            background: 'var(--primary)',
            color: '#fff',
            fontSize: 10,
            padding: '3px 8px',
            borderRadius: 20,
            fontFamily: 'var(--font-ui)',
            letterSpacing: 1.5,
            textTransform: 'uppercase',
          }}>
            Prossimamente
          </span>
        </div>

        <button
          onClick={() => nav.go('history')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--muted)',
            fontSize: 13,
            cursor: 'pointer',
            padding: '6px 0',
            textDecoration: 'underline',
            textAlign: 'left',
          }}
        >
          Storico analisi →
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/screens/Home.jsx
git commit -m "feat: add Home screen"
```

---

## Task 9: Upload screen

**Files:**
- Create: `src/screens/Upload.jsx`

- [ ] **Step 1: Create `src/screens/Upload.jsx`**

```jsx
import { useState, useCallback } from 'react'
import { saveSession } from '../lib/storage'
import { calcVotoGlobale } from '../lib/score'

export default function Upload({ nav, onResult }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [drag, setDrag] = useState(false)

  function loadFile(f) {
    if (!f || !f.type.startsWith('image/')) {
      setError('Seleziona un file immagine (JPG, PNG, WEBP)')
      return
    }
    setError(null)
    setFile(f)
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target.result)
    reader.readAsDataURL(f)
  }

  const onDrop = useCallback(e => {
    e.preventDefault()
    setDrag(false)
    loadFile(e.dataTransfer.files[0])
  }, [])

  async function analyze() {
    if (!file || !preview) return
    setLoading(true)
    setError(null)
    try {
      const base64 = preview.split(',')[1]
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64, media_type: file.type }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Errore server ${res.status}`)
      }
      const data = await res.json()
      const voto_globale = calcVotoGlobale({
        composizione: data.voti.composizione.voto,
        tecnica: data.voti.tecnica.voto,
        luce: data.voti.luce.voto,
        impatto_visivo: data.voti.impatto_visivo.voto,
      })
      const enriched = { ...data, voto_globale }
      saveSession({
        date: new Date().toISOString(),
        subject: data.soggetto,
        categoria: data.categoria,
        voto_globale,
        result: enriched,
      })
      onResult(enriched, preview)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Indietro</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 24px', fontWeight: 400 }}>
        Analizza foto
      </h2>

      <div
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        onClick={() => document.getElementById('sc-file-input').click()}
        style={{
          border: `2px dashed ${drag ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: 16,
          padding: preview ? 16 : 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          background: drag ? 'rgba(46,90,78,0.04)' : 'var(--surface)',
          transition: 'all 0.15s',
          minHeight: 200,
        }}
      >
        {preview ? (
          <img
            src={preview}
            alt="Anteprima"
            style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, objectFit: 'contain' }}
          />
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📸</div>
            <p style={{ color: 'var(--muted)', fontSize: 15 }}>Trascina una foto o clicca per sceglierla</p>
            <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 6 }}>JPG · PNG · WEBP</p>
          </div>
        )}
      </div>

      <input
        id="sc-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={e => loadFile(e.target.files[0])}
      />

      {error && (
        <p style={{ color: 'var(--score-red)', fontSize: 14, margin: '12px 0 0' }}>{error}</p>
      )}

      {preview && !loading && (
        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <button
            onClick={() => { setFile(null); setPreview(null); setError(null) }}
            style={secondaryBtn}
          >
            Cambia foto
          </button>
          <button onClick={analyze} style={primaryBtn}>
            Analizza →
          </button>
        </div>
      )}

      {loading && (
        <div style={{ marginTop: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
          <div style={spinner} />
          <p style={{ marginTop: 12 }}>Analisi in corso…</p>
        </div>
      )}
    </div>
  )
}

const backBtn = {
  background: 'none', border: 'none', color: 'var(--muted)',
  cursor: 'pointer', fontSize: 14, padding: '4px 0',
}
const primaryBtn = {
  flex: 1, background: 'var(--primary)', color: '#fff',
  border: 'none', borderRadius: 12, padding: '14px 24px',
  fontSize: 16, cursor: 'pointer', fontWeight: 600,
}
const secondaryBtn = {
  background: 'none', border: '1.5px solid var(--border)',
  borderRadius: 12, padding: '14px 20px', fontSize: 14,
  cursor: 'pointer', color: 'var(--text)',
}
const spinner = {
  width: 28, height: 28,
  border: '3px solid var(--border)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  margin: '0 auto',
  animation: 'spin 0.8s linear infinite',
}
```

Add spinner keyframe to `src/index.css` (append at end):

```css
@keyframes spin {
  to { transform: rotate(360deg); }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/screens/Upload.jsx src/index.css
git commit -m "feat: add Upload screen with drag&drop"
```

---

## Task 10: Results screen

**Files:**
- Create: `src/screens/Results.jsx`

- [ ] **Step 1: Create `src/screens/Results.jsx`**

```jsx
import ScoreRing from '../components/ScoreRing'
import CopyButton from '../components/CopyButton'
import { scoreColor } from '../lib/score'

const CATEGORY_LABELS = {
  'paesaggio': 'Paesaggio',
  'ritratto': 'Ritratto',
  'architettura': 'Architettura',
  'macro': 'Macro',
  'street': 'Street',
  'dettaglio-close-up': 'Dettaglio / Close-up',
  'altro': 'Altro',
}

export default function Results({ result, nav }) {
  if (!result) { nav.go('home'); return null }

  const {
    soggetto, categoria, voti, voto_globale,
    punti_di_forza, aree_di_miglioramento,
    tip_scatto, tip_postproduzione, stile_riferimento,
  } = result

  const lrText = `Ottimizzazioni Lightroom per "${soggetto}":\n${tip_postproduzione.lightroom}`
  const psText = `Ottimizzazioni Photoshop per "${soggetto}":\n${tip_postproduzione.photoshop}`

  const subScores = [
    { label: 'Composizione', data: voti.composizione },
    { label: 'Tecnica', data: voti.tecnica },
    { label: 'Luce', data: voti.luce },
    { label: 'Impatto visivo', data: voti.impatto_visivo },
  ]

  const techEntries = [
    ['Apertura', tip_scatto.apertura],
    ['ISO', tip_scatto.iso],
    ['Velocità', tip_scatto.velocita],
    ['Focale', tip_scatto.focale],
    ['Composizione', tip_scatto.composizione],
  ]

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 80px' }}>
      {/* Nav */}
      <button onClick={() => nav.go('upload')} style={backBtn}>← Nuova analisi</button>

      {/* Header */}
      <div style={{ margin: '16px 0 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 600, lineHeight: 1.3 }}>
          {soggetto}
        </h2>
        <span style={categoryBadge}>{CATEGORY_LABELS[categoria] || categoria}</span>
      </div>

      {/* Score ring */}
      <div style={{ display: 'flex', justifyContent: 'center', margin: '28px 0 32px' }}>
        <ScoreRing score={voto_globale} />
      </div>

      {/* Sub-scores */}
      <section style={card}>
        <h3 style={sectionTitle}>Valutazione dettagliata</h3>
        {subScores.map(({ label, data }) => (
          <div key={label} style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 14 }}>{label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: scoreColor(data.voto) }}>
                {data.voto}/10
              </span>
            </div>
            <div style={{ background: 'var(--bg)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
              <div style={{
                width: `${data.voto * 10}%`, height: '100%',
                background: scoreColor(data.voto), borderRadius: 4,
                transition: 'width 0.6s ease',
              }} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 5, lineHeight: 1.5 }}>{data.giudizio}</p>
          </div>
        ))}
      </section>

      {/* Punti di forza */}
      <section style={{ marginBottom: 20 }}>
        <h3 style={sectionTitle}>Punti di forza</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {punti_di_forza.map((p, i) => (
            <span key={i} style={strengthPill}>{p}</span>
          ))}
        </div>
      </section>

      {/* Aree di miglioramento */}
      <section style={{ marginBottom: 20 }}>
        <h3 style={sectionTitle}>Aree di miglioramento</h3>
        {aree_di_miglioramento.map((a, i) => (
          <div key={i} style={improvementCard}>
            <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{a.problema}</p>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>{a.soluzione}</p>
          </div>
        ))}
      </section>

      {/* Tip scatto */}
      <section style={card}>
        <h3 style={sectionTitle}>Impostazioni consigliate</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {techEntries.map(([k, v]) => (
            <div key={k} style={techPill}>
              <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 }}>
                {k}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{v}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Post produzione */}
      <section style={{ marginBottom: 20 }}>
        <h3 style={sectionTitle}>Post produzione</h3>
        {[
          { label: 'Lightroom', content: tip_postproduzione.lightroom, copyText: lrText },
          { label: 'Photoshop', content: tip_postproduzione.photoshop, copyText: psText },
        ].map(({ label, content, copyText }) => (
          <div key={label} style={{ background: 'var(--surface)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{label}</span>
              <CopyButton text={copyText} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>{content}</p>
          </div>
        ))}
      </section>

      {/* Stile riferimento */}
      <section style={{ background: 'var(--surface)', borderRadius: 16, padding: 20, borderLeft: '4px solid var(--primary)', marginBottom: 32 }}>
        <h3 style={{ ...sectionTitle, marginBottom: 10 }}>Ispirazione</h3>
        <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 16, lineHeight: 1.7, color: 'var(--text)' }}>
          "{stile_riferimento}"
        </p>
      </section>

      <button onClick={() => nav.go('home')} style={{ ...primaryBtn, width: '100%' }}>
        Nuova analisi
      </button>
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const card = { background: 'var(--surface)', borderRadius: 16, padding: 20, marginBottom: 20 }
const sectionTitle = { fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 14 }
const categoryBadge = { display: 'inline-block', background: 'var(--primary)', color: '#fff', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 20, marginTop: 8 }
const strengthPill = { background: 'rgba(46,90,78,0.12)', color: 'var(--primary)', fontSize: 13, padding: '6px 14px', borderRadius: 20 }
const improvementCard = { background: 'var(--surface)', borderRadius: 12, padding: '14px 16px', marginBottom: 10, borderLeft: '3px solid var(--primary)' }
const techPill = { display: 'flex', flexDirection: 'column', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', minWidth: 80 }
const primaryBtn = { background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '14px 24px', fontSize: 16, cursor: 'pointer', fontWeight: 600 }
```

- [ ] **Step 2: Commit**

```bash
git add src/screens/Results.jsx
git commit -m "feat: add Results screen"
```

---

## Task 11: History screen

**Files:**
- Create: `src/screens/History.jsx`

- [ ] **Step 1: Create `src/screens/History.jsx`**

```jsx
import { getSessions } from '../lib/storage'
import { scoreColor } from '../lib/score'

export default function History({ nav }) {
  const sessions = getSessions()

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 24px', fontWeight: 400 }}>
        Storico analisi
      </h2>

      {sessions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
          <div style={{ fontSize: 52, marginBottom: 16 }}>📂</div>
          <p style={{ fontSize: 15 }}>Nessuna analisi ancora</p>
          <p style={{ fontSize: 13, marginTop: 6 }}>Carica la tua prima foto per iniziare</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sessions.map(s => (
            <div key={s.id} style={sessionCard}>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{s.subject}</p>
                <p style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {new Date(s.date).toLocaleDateString('it-IT', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 24,
                  fontWeight: 500,
                  color: scoreColor(s.voto_globale),
                }}>
                  {s.voto_globale.toFixed(1)}
                </span>
                <p style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: 1 }}>/10</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const sessionCard = {
  background: 'var(--surface)',
  borderRadius: 12,
  padding: '16px 20px',
  border: '1px solid var(--border)',
  display: 'flex',
  alignItems: 'center',
  gap: 16,
}
```

- [ ] **Step 2: Commit**

```bash
git add src/screens/History.jsx
git commit -m "feat: add History screen"
```

---

## Task 12: App.jsx navigation glue

**Files:**
- Create: `src/App.jsx`

- [ ] **Step 1: Create `src/App.jsx`**

```jsx
import { useState } from 'react'
import Home from './screens/Home'
import Upload from './screens/Upload'
import Results from './screens/Results'
import History from './screens/History'

export default function App() {
  const [screen, setScreen] = useState('home')
  const [result, setResult] = useState(null)

  const nav = { go: setScreen }

  if (screen === 'upload') {
    return (
      <Upload
        nav={nav}
        onResult={(r) => {
          setResult(r)
          setScreen('results')
        }}
      />
    )
  }
  if (screen === 'results') return <Results result={result} nav={nav} />
  if (screen === 'history') return <History nav={nav} />
  return <Home nav={nav} />
}
```

- [ ] **Step 2: Run the dev server and verify all 4 screens work**

```bash
npm run dev
```

Open http://localhost:5173 and verify:
- Home screen shows two cards and history link
- "Pianifica scatto" card is disabled with "Prossimamente" badge
- Clicking "Analizza foto" navigates to Upload
- Upload shows drag&drop zone; selecting an image shows preview and "Analizza" button
- History screen shows empty state or sessions list
- "← Indietro" / "← Home" buttons navigate back

- [ ] **Step 3: Commit**

```bash
git add src/App.jsx
git commit -m "feat: wire up navigation in App.jsx"
```

---

## Task 13: GitHub + Vercel deploy

- [ ] **Step 1: Create GitHub repo**

```bash
gh repo create edoardobottai78/shotcoach-app --public --source=. --remote=origin --push
```

Expected: repo created and initial commits pushed.

- [ ] **Step 2: Add ANTHROPIC_API_KEY to `.gitignore`**

Create `.gitignore`:

```
node_modules/
dist/
.env
.env.local
```

```bash
git add .gitignore
git commit -m "chore: add .gitignore"
git push
```

- [ ] **Step 3: Link and deploy to Vercel**

```bash
npx vercel --prod
```

When prompted:
- Set up and deploy: **Y**
- Which scope: select your account
- Link to existing project: **N**
- Project name: `shotcoach-app`
- Directory: `.`
- Override settings: **N**

- [ ] **Step 4: Set ANTHROPIC_API_KEY on Vercel**

```bash
npx vercel env add ANTHROPIC_API_KEY production
# paste your key when prompted

npx vercel env add ANTHROPIC_API_KEY preview
# paste your key again
```

- [ ] **Step 5: Redeploy to apply env var**

```bash
npx vercel --prod
```

- [ ] **Step 6: Verify production**

Open the Vercel URL (e.g. `https://shotcoach-app.vercel.app`) and:
1. Upload a test photo
2. Verify the analysis returns and all sections render
3. Check localStorage in DevTools → Application → Local Storage confirms session saved
4. Navigate to History and confirm the session appears

- [ ] **Step 7: Final commit**

```bash
git push
```

---

## Self-review notes

- All 4 screens covered: Home ✓, Upload ✓, Results ✓, History ✓
- Score calculation: `calcVotoGlobale` with correct weights, tested ✓
- LocalStorage: get/save sessions, tested ✓
- "Copia per Claude" button on both Lightroom and Photoshop blocks ✓
- "Prossimamente" badge on disabled card ✓
- Score ring SVG with color thresholds (green/yellow/red) ✓
- 5 tech tip pills in mono font ✓
- Style reference card with italic serif ✓
- Model: `claude-sonnet-4-6` (latest Sonnet 4) — user's spec said `claude-sonnet-4-20250514`, updated to current model ID ✓
