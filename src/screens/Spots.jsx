import { useState, useEffect } from 'react'

const CATEGORIES = [
  { key: null, label: 'Tutti' },
  { key: 'panoramico', label: '🏔️ Panoramici' },
  { key: 'natura', label: '🌿 Natura' },
  { key: 'storico', label: '🏛️ Storici' },
  { key: 'arte', label: '🎨 Arte' },
  { key: 'attrazione', label: '⭐ Attrazioni' },
]

const CAT_ICONS = {
  panoramico: '🏔️',
  natura: '🌿',
  storico: '🏛️',
  arte: '🎨',
  attrazione: '⭐',
}

const SOURCE_COLORS = { osm: '#4A90A4', google: '#4285F4' }

function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(1)} km`
}

function SpotCard({ spot }) {
  const icon = CAT_ICONS[spot.category] || '📍'

  function openMaps() {
    window.open(`https://maps.apple.com/?daddr=${spot.lat},${spot.lon}&dirflg=d`, '_blank')
  }

  return (
    <div onClick={openMaps} style={{
      background: 'var(--surface)',
      borderRadius: 14,
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      cursor: 'pointer',
    }}>
      <div style={{ fontSize: 26, flexShrink: 0, width: 34, textAlign: 'center' }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 4,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {spot.name}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{formatDistance(spot.distance)}</span>
          {spot.sources.map(s => (
            <span key={s} style={{
              fontSize: 10, fontWeight: 700, color: '#fff',
              background: SOURCE_COLORS[s] || '#666',
              borderRadius: 4, padding: '1px 5px',
              textTransform: 'uppercase', letterSpacing: 0.3,
            }}>{s}</span>
          ))}
          {spot.rating && (
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>★ {spot.rating.toFixed(1)}</span>
          )}
        </div>
      </div>
      <span style={{ color: 'var(--muted)', fontSize: 20, flexShrink: 0 }}>›</span>
    </div>
  )
}

function AiSuggestionCard({ suggestion, index }) {
  return (
    <div style={{
      background: 'var(--surface)',
      borderRadius: 14,
      padding: '14px 16px',
      borderLeft: `3px solid var(--primary)`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
        <span style={{ fontSize: 22 }}>{CAT_ICONS[suggestion.categoria] || '📍'}</span>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>{suggestion.nome}</span>
        <span style={{
          marginLeft: 'auto', fontSize: 10, fontWeight: 700, color: '#fff',
          background: 'var(--primary)', borderRadius: 4, padding: '1px 6px',
          textTransform: 'uppercase', letterSpacing: 0.3, flexShrink: 0,
        }}>AI</span>
      </div>
      <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: 0 }}>
        {suggestion.perche_fotografare}
      </p>
    </div>
  )
}

export default function Spots({ nav }) {
  const [status, setStatus] = useState('idle')
  const [spots, setSpots] = useState([])
  const [filter, setFilter] = useState(null)
  const [coords, setCoords] = useState(null)
  const [error, setError] = useState(null)

  const [aiStatus, setAiStatus] = useState('idle') // idle | loading | done | error
  const [aiSuggestions, setAiSuggestions] = useState([])
  const [cityName, setCityName] = useState(null)

  useEffect(() => { locate() }, [])

  function locate() {
    setStatus('locating')
    setError(null)
    if (!navigator.geolocation) {
      setError('Geolocalizzazione non supportata su questo dispositivo.')
      setStatus('error')
      return
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords
        setCoords({ lat: latitude, lon: longitude })
        reverseGeocode(latitude, longitude)
        loadSpots(latitude, longitude)
      },
      () => {
        setError('Permesso posizione negato. Abilitalo nelle impostazioni.')
        setStatus('error')
      },
      { timeout: 10000, maximumAge: 60000 }
    )
  }

  async function reverseGeocode(lat, lon) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`)
      const data = await res.json()
      const city = data.address?.city || data.address?.town || data.address?.village || data.address?.county
      if (city) setCityName(city)
    } catch {}
  }

  async function loadSpots(lat, lon) {
    setStatus('loading')
    setFilter(null)
    setAiStatus('idle')
    setAiSuggestions([])
    try {
      const res = await fetch('/api/spots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lon, radius: 8000 }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setSpots(data.spots || [])
      setStatus('done')
    } catch {
      setError('Impossibile caricare gli spot. Controlla la connessione e riprova.')
      setStatus('error')
    }
  }

  async function askAI() {
    setAiStatus('loading')
    try {
      const res = await fetch('/api/suggest-spots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: cityName, lat: coords?.lat, lon: coords?.lon }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setAiSuggestions(data.suggestions || [])
      setAiStatus('done')
    } catch {
      setAiStatus('error')
    }
  }

  const visibleCategories = CATEGORIES.filter(c => c.key === null || spots.some(s => s.category === c.key))
  const filtered = filter ? spots.filter(s => s.category === filter) : spots
  const showAiButton = status === 'done' && spots.length < 3 && aiStatus === 'idle'

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 6px', fontWeight: 400 }}>
        Migliori Spot
      </h2>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 28 }}>
        Spot fotografici vicino a te{cityName ? ` — ${cityName}` : ''}
      </p>

      {(status === 'locating' || status === 'loading') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 14 }}>
          <div style={spinner} />
          {status === 'locating' ? 'Rilevamento posizione…' : 'Carico spot vicini…'}
        </div>
      )}

      {status === 'error' && (
        <div style={{ background: 'var(--surface)', borderRadius: 14, padding: 20 }}>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>{error}</p>
          <button onClick={locate} style={primaryBtn}>Riprova</button>
        </div>
      )}

      {status === 'done' && (
        <>
          {spots.length > 0 && (
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, marginBottom: 20 }}>
              {visibleCategories.map(c => (
                <button
                  key={String(c.key)}
                  onClick={() => setFilter(c.key)}
                  style={{
                    background: filter === c.key ? 'var(--primary)' : 'var(--surface)',
                    color: filter === c.key ? '#fff' : 'var(--text)',
                    border: `1px solid ${filter === c.key ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 20, padding: '6px 14px',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    whiteSpace: 'nowrap', flexShrink: 0,
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}

          {filtered.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              {filtered.map(spot => <SpotCard key={spot.id} spot={spot} />)}
            </div>
          )}

          {showAiButton && (
            <div style={{ background: 'var(--surface)', borderRadius: 14, padding: 20, textAlign: 'center', marginBottom: 16 }}>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>
                Pochi risultati in questa zona. Vuoi che l'AI suggerisca i migliori spot fotografici?
              </p>
              <button onClick={askAI} style={primaryBtn}>
                ✦ Chiedi all'AI
              </button>
            </div>
          )}

          {aiStatus === 'loading' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 14, marginBottom: 16 }}>
              <div style={spinner} />
              L'AI sta cercando i migliori spot…
            </div>
          )}

          {aiStatus === 'done' && aiSuggestions.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 12 }}>
                Suggeriti dall'AI
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {aiSuggestions.map((s, i) => <AiSuggestionCard key={i} suggestion={s} index={i} />)}
              </div>
            </div>
          )}

          {aiStatus === 'error' && (
            <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 16 }}>AI non disponibile al momento.</p>
          )}

          <button
            onClick={() => coords && loadSpots(coords.lat, coords.lon)}
            style={{ ...primaryBtn, width: '100%', background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)' }}
          >
            Aggiorna
          </button>
        </>
      )}
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const primaryBtn = { background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }
const spinner = { width: 16, height: 16, border: '2px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }
