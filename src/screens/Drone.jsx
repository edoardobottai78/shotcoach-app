import { useState, useCallback } from 'react'

const DRONES = [
  { key: 'avata1', label: 'Avata 1', sub: 'FPV · 18 min' },
  { key: 'mini3', label: 'Mini 3', sub: '<250g · 38 min' },
  { key: 'phantom4', label: 'Phantom 4', sub: 'Cine · 28 min' },
]

export default function Drone({ nav }) {
  const [drone, setDrone] = useState('mini3')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [drag, setDrag] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  function loadFile(f) {
    if (!f || !f.type.startsWith('image/')) {
      setError('Seleziona un file immagine (JPG, PNG, WEBP)')
      return
    }
    if (f.size > 4 * 1024 * 1024) {
      setError('Immagine troppo grande. Massimo 4 MB.')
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

  function removeImage() {
    setFile(null)
    setPreview(null)
    const inp = document.getElementById('drone-file-input')
    if (inp) inp.value = ''
  }

  async function generate() {
    if (!description.trim()) return
    setLoading(true)
    setError(null)
    try {
      const body = { description: description.trim(), drone }
      if (preview) {
        body.image = preview.split(',')[1]
        body.media_type = file.type
      }
      const res = await fetch('/api/drone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const b = await res.json().catch(() => ({}))
        throw new Error(b.error || `Errore server ${res.status}`)
      }
      const data = await res.json()
      nav.go('droneResults', { result: data, drone, description: description.trim() })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Indietro</button>

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 6px', fontWeight: 400 }}>
        Drone
      </h2>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 28, lineHeight: 1.5 }}>
        Pianifica uno shot con scheda joystick completa
      </p>

      {/* Drone selector */}
      <div style={{ marginBottom: 22 }}>
        <label style={labelStyle}>Seleziona drone</label>
        <div style={{ display: 'flex', gap: 8 }}>
          {DRONES.map(d => (
            <button
              key={d.key}
              onClick={() => setDrone(d.key)}
              style={{
                flex: 1,
                background: drone === d.key ? 'var(--primary)' : 'var(--surface)',
                border: `1.5px solid ${drone === d.key ? 'var(--primary)' : 'var(--border)'}`,
                borderRadius: 12,
                padding: '12px 8px',
                cursor: 'pointer',
                transition: 'all 0.15s',
                textAlign: 'center',
              }}
            >
              <div style={{
                fontSize: 13,
                fontWeight: 600,
                color: drone === d.key ? '#fff' : 'var(--text)',
                marginBottom: 2,
                fontFamily: 'var(--font-ui)',
              }}>
                {d.label}
              </div>
              <div style={{
                fontSize: 10,
                color: drone === d.key ? 'rgba(255,255,255,0.7)' : 'var(--muted)',
                letterSpacing: 0.3,
                fontFamily: 'var(--font-ui)',
              }}>
                {d.sub}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>Descrivi lo shot che vuoi eseguire</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Es. Orbita lenta sulla Rocca di Angera al tramonto, voglio vedere il lago sullo sfondo mentre il sole scende dietro le colline…"
          rows={5}
          style={{
            width: '100%',
            background: 'var(--surface)',
            border: '1.5px solid var(--border)',
            borderRadius: 12,
            padding: '14px 16px',
            fontSize: 14,
            fontFamily: 'var(--font-ui)',
            color: 'var(--text)',
            lineHeight: 1.6,
            resize: 'vertical',
            outline: 'none',
          }}
          onFocus={e => { e.target.style.borderColor = 'var(--primary)' }}
          onBlur={e => { e.target.style.borderColor = 'var(--border)' }}
        />
      </div>

      {/* Optional image */}
      <div style={{ marginBottom: 24 }}>
        <label style={labelStyle}>Foto di riferimento (opzionale)</label>
        {preview ? (
          <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
            <img
              src={preview}
              alt="Riferimento"
              style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 12, display: 'block' }}
            />
            <button
              onClick={removeImage}
              style={{
                position: 'absolute', top: 8, right: 8,
                background: 'rgba(0,0,0,0.55)', border: 'none',
                borderRadius: 20, padding: '4px 10px',
                color: '#fff', fontSize: 12, cursor: 'pointer',
                fontFamily: 'var(--font-ui)',
              }}
            >
              Rimuovi
            </button>
          </div>
        ) : (
          <div
            onDragOver={e => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => document.getElementById('drone-file-input').click()}
            style={{
              border: `2px dashed ${drag ? 'var(--primary)' : 'var(--border)'}`,
              borderRadius: 12,
              padding: '20px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              background: drag ? 'rgba(46,90,78,0.04)' : 'var(--surface)',
              transition: 'all 0.15s',
            }}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>📎</div>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>Trascina o clicca per aggiungere una foto</p>
            <p style={{ color: 'var(--muted)', fontSize: 11, marginTop: 3 }}>JPG · PNG · WEBP — max 4 MB</p>
          </div>
        )}
        <input
          id="drone-file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={e => loadFile(e.target.files[0])}
        />
      </div>

      {error && <p style={{ color: 'var(--score-red)', fontSize: 14, marginBottom: 12 }}>{error}</p>}

      <button
        onClick={generate}
        disabled={!description.trim() || loading}
        style={{
          width: '100%',
          background: 'var(--primary)',
          color: '#fff',
          border: 'none',
          borderRadius: 12,
          padding: '14px 24px',
          fontSize: 15,
          fontWeight: 600,
          cursor: !description.trim() || loading ? 'not-allowed' : 'pointer',
          opacity: !description.trim() || loading ? 0.5 : 1,
          fontFamily: 'var(--font-ui)',
          transition: 'opacity 0.15s',
        }}
      >
        {loading ? 'Generazione in corso…' : 'Genera scheda tecnica →'}
      </button>

      {loading && (
        <div style={{ textAlign: 'center', marginTop: 20, color: 'var(--muted)', fontSize: 13 }}>
          <div style={spinner} />
          <p style={{ marginTop: 10 }}>Sto elaborando la scheda…</p>
        </div>
      )}
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const labelStyle = { display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }
const spinner = { width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto', animation: 'spin 0.8s linear infinite' }
