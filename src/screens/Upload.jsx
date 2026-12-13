import { useState, useCallback } from 'react'
import { saveSession } from '../lib/storage'
import { dbSaveSession } from '../lib/supabase'
import { calcVotoGlobale } from '../lib/score'

export default function Upload({ nav, onResult }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [drag, setDrag] = useState(false)
  const [mode, setMode] = useState('analysis')

  function loadFile(f) {
    if (!f || !f.type.startsWith('image/')) {
      setError('Seleziona un file immagine (JPG, PNG, WEBP)')
      return
    }
    if (f.size > 3 * 1024 * 1024) {
      setError('Immagine troppo grande. Massimo 3 MB.')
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
        body: JSON.stringify({ image: base64, media_type: file.type, mode }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Errore server ${res.status}`)
      }
      const data = await res.json()

      if (mode === 'scouting') {
        onResult(data)
      } else {
        const voto_globale = calcVotoGlobale({
          composizione: data.voti.composizione.voto,
          tecnica: data.voti.tecnica.voto,
          luce: data.voti.luce.voto,
          impatto_visivo: data.voti.impatto_visivo.voto,
        })
        const enriched = { ...data, voto_globale }
        const session = {
          id: String(Date.now()),
          date: new Date().toISOString(),
          subject: data.soggetto,
          categoria: data.categoria,
          voto_globale,
          result: enriched,
        }
        saveSession(session)
        dbSaveSession(session).catch(console.error)
        onResult(enriched)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const isScouting = mode === 'scouting'

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Indietro</button>

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 16px', fontWeight: 400 }}>
        {isScouting ? 'Scouting location' : 'Analizza foto'}
      </h2>

      {/* Mode toggle */}
      <div style={{
        display: 'flex',
        background: 'var(--bg)',
        border: '1.5px solid var(--border)',
        borderRadius: 12,
        padding: 3,
        gap: 3,
        marginBottom: 20,
      }}>
        {[
          { key: 'analysis', label: '📷 Analizza foto' },
          { key: 'scouting', label: '🗺 Scouting location' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            style={{
              flex: 1,
              background: mode === key ? 'var(--surface)' : 'none',
              border: mode === key ? '1.5px solid var(--border)' : '1.5px solid transparent',
              borderRadius: 9,
              padding: '9px 12px',
              fontSize: 13,
              fontWeight: mode === key ? 600 : 400,
              color: mode === key ? 'var(--text)' : 'var(--muted)',
              cursor: 'pointer',
              transition: 'all 0.15s',
              fontFamily: 'var(--font-ui)',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </button>
        ))}
      </div>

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
            <div style={{ fontSize: 48, marginBottom: 12 }}>{isScouting ? '🗺' : '📸'}</div>
            <p style={{ color: 'var(--muted)', fontSize: 15 }}>
              {isScouting ? 'Carica una foto della location' : 'Trascina una foto o clicca per sceglierla'}
            </p>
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
            onClick={() => { setFile(null); setPreview(null); setError(null); document.getElementById('sc-file-input').value = '' }}
            style={secondaryBtn}
          >
            Cambia foto
          </button>
          <button onClick={analyze} style={primaryBtn}>
            {isScouting ? 'Fai scouting →' : 'Analizza →'}
          </button>
        </div>
      )}

      {loading && (
        <div style={{ marginTop: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
          <div style={spinner} />
          <p style={{ marginTop: 12 }}>{isScouting ? 'Scouting in corso…' : 'Analisi in corso…'}</p>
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
