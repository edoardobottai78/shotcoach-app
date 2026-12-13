import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const CAM_LABELS = { mirrorless: 'Mirrorless / Reflex', smartphone: 'Smartphone' }
const CAM_FILTER_OPTIONS = ['tutti', 'mirrorless', 'smartphone']

export default function PlanLibrary({ nav }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [filterCam, setFilterCam] = useState('tutti')
  const [confirmDelete, setConfirmDelete] = useState(null)

  useEffect(() => { fetchItems() }, [])

  async function fetchItems() {
    setLoading(true)
    setFetchError(null)
    const { data, error } = await supabase
      .from('shotcoach_plan_library')
      .select('*')
      .order('saved_at', { ascending: false })
    setLoading(false)
    if (error) { setFetchError('Impossibile caricare la libreria. Riprova.'); return }
    setItems(data || [])
  }

  async function handleDelete(id) {
    const { error } = await supabase
      .from('shotcoach_plan_library')
      .delete()
      .eq('id', id)
    if (!error) setItems(prev => prev.filter(i => i.id !== id))
    setConfirmDelete(null)
  }

  const filtered = items.filter(item =>
    filterCam === 'tutti' || item.tipo_fotocamera === filterCam
  )

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 16px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 24px', fontWeight: 400 }}>
        Libreria scatti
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
            onClick={fetchItems}
            style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
          >
            Riprova
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState nav={nav} />
      ) : (
        <>
          {/* Filtro fotocamera */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
            {CAM_FILTER_OPTIONS.map(c => (
              <button
                key={c}
                onClick={() => setFilterCam(c)}
                style={{
                  fontSize: 12,
                  padding: '5px 12px',
                  borderRadius: 20,
                  border: '1px solid var(--border)',
                  background: filterCam === c ? 'var(--primary)' : 'var(--surface)',
                  color: filterCam === c ? '#fff' : 'var(--muted)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-ui)',
                  transition: 'all 0.12s',
                }}
              >
                {c === 'tutti' ? 'Tutte le fotocamere' : CAM_LABELS[c]}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--muted)' }}>
              <p style={{ fontSize: 15 }}>Nessun risultato per il filtro selezionato</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map(item => (
                <PlanCard
                  key={item.id}
                  item={item}
                  isConfirmingDelete={confirmDelete === item.id}
                  onOpen={() => nav.go('plan', {
                    result: item.result,
                    description: item.description,
                    tipo_fotocamera: item.tipo_fotocamera,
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

function PlanCard({ item, isConfirmingDelete, onOpen, onDeleteRequest, onDeleteConfirm, onDeleteCancel }) {
  const desc = item.description || ''
  const preview = desc.length > 90 ? desc.slice(0, 90) + '…' : desc
  const date = item.saved_at
    ? new Date(item.saved_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })
    : ''

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      padding: '16px 18px',
      position: 'relative',
    }}>
      {/* Delete */}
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

      {/* Content */}
      <div onClick={onOpen} style={{ cursor: 'pointer', paddingRight: 40 }}>
        <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 8, color: 'var(--text)', lineHeight: 1.4 }}>
          {item.result?.soggetto || preview}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8, alignItems: 'center' }}>
          <span style={camBadge(item.tipo_fotocamera)}>
            {item.tipo_fotocamera === 'smartphone' ? '📱' : '📷'} {CAM_LABELS[item.tipo_fotocamera] || item.tipo_fotocamera}
          </span>
          {item.result?.categoria && (
            <span style={categoryBadge}>{item.result.categoria}</span>
          )}
        </div>
        <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, marginBottom: date ? 6 : 0 }}>{preview}</p>
        {date && <p style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: 0.3 }}>{date}</p>}
      </div>
    </div>
  )
}

function EmptyState({ nav }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>📋</div>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>
        Nessuno scatto salvato
      </p>
      <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>
        Pianifica il tuo primo scatto e salvalo<br />per averlo sempre a portata di mano
      </p>
      <button
        onClick={() => nav.go('plan')}
        style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
      >
        Pianifica il tuo primo scatto →
      </button>
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const spinner = { width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto', animation: 'spin 0.8s linear infinite' }
const camBadge = (cam) => ({
  display: 'inline-block',
  background: cam === 'smartphone' ? 'rgba(91,141,184,0.12)' : 'rgba(46,90,78,0.12)',
  color: cam === 'smartphone' ? '#5B8DB8' : 'var(--primary)',
  fontSize: 11, letterSpacing: 0.5, padding: '3px 10px', borderRadius: 20,
  fontFamily: 'var(--font-ui)',
})
const categoryBadge = {
  display: 'inline-block', background: 'var(--bg)', border: '1px solid var(--border)',
  color: 'var(--muted)', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase',
  padding: '2px 8px', borderRadius: 20,
}
const confirmBtn = (bg, color) => ({
  background: bg, color, border: 'none', borderRadius: 6,
  padding: '3px 8px', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-ui)',
})
