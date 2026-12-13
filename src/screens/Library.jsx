import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const DRONE_LABELS = { avata1: 'Avata 1', mini3: 'Mini 3', phantom4: 'Phantom 4' }
const TIPO_LABELS = {
  orbita: 'Orbita', dolly: 'Dolly', reveal: 'Reveal',
  top_down: 'Top Down', follow: 'Follow', fpv: 'FPV',
  hyperlapse: 'Hyperlapse', hover: 'Hover', altro: 'Altro',
}
const TIPO_OPTIONS = ['tutti', 'orbita', 'dolly', 'reveal', 'top_down', 'follow', 'fpv', 'hyperlapse', 'hover', 'altro']

function difficultyColor(v) {
  if (v <= 2) return 'var(--score-green)'
  if (v === 3) return 'var(--score-yellow)'
  return 'var(--score-red)'
}

export default function Library({ nav }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [filterDrone, setFilterDrone] = useState('tutti')
  const [filterTipo, setFilterTipo] = useState('tutti')
  const [confirmDelete, setConfirmDelete] = useState(null)

  useEffect(() => {
    async function fetch() {
      setLoading(true)
      setFetchError(null)
      const { data, error } = await supabase
        .from('shotcoach_drone_library')
        .select('*')
        .order('saved_at', { ascending: false })
      setLoading(false)
      if (error) { setFetchError('Impossibile caricare la libreria. Riprova.'); return }
      setItems(data || [])
    }
    fetch()
  }, [])

  async function handleDelete(id) {
    const { error } = await supabase
      .from('shotcoach_drone_library')
      .delete()
      .eq('id', id)
    if (!error) setItems(prev => prev.filter(i => i.id !== id))
    setConfirmDelete(null)
  }

  const filtered = items.filter(item => {
    const droneMatch = filterDrone === 'tutti' || item.drone === filterDrone
    const tipoMatch = filterTipo === 'tutti' || item.result?.tipo_shot === filterTipo
    return droneMatch && tipoMatch
  })

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 16px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 24px', fontWeight: 400 }}>
        Libreria shot
      </h2>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
          <div style={spinner} />
          <p style={{ marginTop: 12, fontSize: 14 }}>Caricamento libreria…</p>
        </div>
      ) : fetchError ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <p style={{ color: 'var(--score-red)', fontSize: 14, marginBottom: 12 }}>{fetchError}</p>
          <button
            onClick={() => { setFetchError(null); setLoading(true); supabase.from('shotcoach_drone_library').select('*').order('saved_at', { ascending: false }).then(({ data, error }) => { setLoading(false); if (error) setFetchError('Impossibile caricare la libreria. Riprova.'); else setItems(data || []) }) }}
            style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
          >
            Riprova
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState nav={nav} />
      ) : (
        <>
          {/* Filtri */}
          <div style={{ marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Drone filter pills */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['tutti', 'avata1', 'mini3', 'phantom4'].map(d => (
                <button
                  key={d}
                  onClick={() => setFilterDrone(d)}
                  style={{
                    fontSize: 12,
                    padding: '5px 12px',
                    borderRadius: 20,
                    border: '1px solid var(--border)',
                    background: filterDrone === d ? 'var(--primary)' : 'var(--surface)',
                    color: filterDrone === d ? '#fff' : 'var(--muted)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-ui)',
                    transition: 'all 0.12s',
                  }}
                >
                  {d === 'tutti' ? 'Tutti i droni' : DRONE_LABELS[d]}
                </button>
              ))}
            </div>
            {/* Tipo shot select */}
            <select
              value={filterTipo}
              onChange={e => setFilterTipo(e.target.value)}
              style={{
                background: 'var(--surface)',
                border: '1.5px solid var(--border)',
                borderRadius: 10,
                padding: '8px 12px',
                fontSize: 13,
                color: 'var(--text)',
                fontFamily: 'var(--font-ui)',
                cursor: 'pointer',
                alignSelf: 'flex-start',
              }}
            >
              {TIPO_OPTIONS.map(t => (
                <option key={t} value={t}>
                  {t === 'tutti' ? 'Tutti i tipi' : TIPO_LABELS[t] || t}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--muted)' }}>
              <p style={{ fontSize: 15 }}>Nessun risultato per i filtri selezionati</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map(item => (
                <ShotCard
                  key={item.id}
                  item={item}
                  isConfirmingDelete={confirmDelete === item.id}
                  onOpen={() => nav.go('droneResults', {
                    result: item.result,
                    drone: item.drone,
                    description: item.description,
                    readonly: true,
                  })}
                  onDeleteRequest={() => setConfirmDelete(item.id)}
                  onDeleteConfirm={() => handleDelete(item.id)}
                  onDeleteCancel={() => setConfirmDelete(null)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function ShotCard({ item, isConfirmingDelete, onOpen, onDeleteRequest, onDeleteConfirm, onDeleteCancel }) {
  const { result, drone } = item
  const diff = result?.difficolta?.voto
  const movimento = result?.movimento || ''
  const preview = movimento.length > 100 ? movimento.slice(0, 100) + '…' : movimento

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      padding: '16px 18px',
      position: 'relative',
    }}>
      {/* Delete area */}
      <div style={{ position: 'absolute', top: 12, right: 14 }}>
        {isConfirmingDelete ? (
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Eliminare?</span>
            <button onClick={onDeleteConfirm} style={confirmBtn('#C0392B', '#fff')}>Sì</button>
            <button onClick={onDeleteCancel} style={confirmBtn('var(--border)', 'var(--text)')}>No</button>
          </div>
        ) : (
          <button
            onClick={e => { e.stopPropagation(); onDeleteRequest() }}
            style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 16, padding: '2px 6px', lineHeight: 1 }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Clickable content */}
      <div onClick={onOpen} style={{ cursor: 'pointer', paddingRight: 40 }}>
        <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 8, color: 'var(--text)' }}>
          {result?.titolo || 'Shot senza titolo'}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8, alignItems: 'center' }}>
          <span style={smallBadge('var(--primary)', '#fff')}>
            {DRONE_LABELS[drone] || drone}
          </span>
          <span style={smallBadge('var(--bg)', 'var(--text)')}>
            {TIPO_LABELS[result?.tipo_shot] || result?.tipo_shot}
          </span>
          {diff && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, color: difficultyColor(diff), fontWeight: 600 }}>
              ● {diff}/5
            </span>
          )}
        </div>
        {result?.luce?.ora_ideale && (
          <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
            🕐 {result.luce.ora_ideale}
          </p>
        )}
        <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>{preview}</p>
      </div>
    </div>
  )
}

function EmptyState({ nav }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>🚁</div>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>
        Nessuno shot salvato
      </p>
      <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>
        Genera la tua prima scheda drone<br />e salvala qui per averla sempre a portata di mano
      </p>
      <button
        onClick={() => nav.go('drone')}
        style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
      >
        Genera la tua prima scheda →
      </button>
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const spinner = { width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto', animation: 'spin 0.8s linear infinite' }
const smallBadge = (bg, color) => ({
  display: 'inline-block', background: bg, color,
  border: `1px solid ${bg === 'var(--bg)' ? 'var(--border)' : bg}`,
  fontSize: 10, letterSpacing: 1, textTransform: 'uppercase',
  padding: '2px 8px', borderRadius: 20,
})
const confirmBtn = (bg, color) => ({
  background: bg, color, border: 'none', borderRadius: 6,
  padding: '3px 8px', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-ui)',
})
