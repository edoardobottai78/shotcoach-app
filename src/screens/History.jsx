import { useState, useEffect } from 'react'
import { getSessions, getRecap, saveRecap } from '../lib/storage'
import { dbGetSessions, dbGetRecap, dbSaveRecap } from '../lib/supabase'
import { scoreColor } from '../lib/score'
import Sparkline from '../components/Sparkline'

const TREND_CONFIG = {
  'in miglioramento': { icon: '↗', color: '#2E5A4E' },
  'stabile': { icon: '→', color: '#B8860B' },
  'da lavorare': { icon: '↘', color: '#C0392B' },
}

function gradientForScore(score) {
  if (score >= 8) return 'linear-gradient(135deg, #1A3830 0%, #2E5A4E 100%)'
  if (score >= 6) return 'linear-gradient(135deg, #4A3210 0%, #7A5A1A 100%)'
  return 'linear-gradient(135deg, #3D1A1A 0%, #7A2A2A 100%)'
}

function SessionCard({ session, onClick }) {
  const [hover, setHover] = useState(false)
  const subject = session.subject || session.result?.soggetto || 'Scatto'
  const score = session.voto_globale
  const color = scoreColor(score)
  const date = new Date(session.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        borderRadius: 10,
        overflow: 'hidden',
        cursor: session.result ? 'pointer' : 'default',
        border: `2px solid ${hover && session.result ? color : 'transparent'}`,
        transition: 'border-color 0.15s, transform 0.15s',
        transform: hover && session.result ? 'translateY(-2px)' : 'none',
      }}
    >
      <div style={{ position: 'relative', paddingBottom: '100%' }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          background: session.imageDataUrl
            ? `url(${session.imageDataUrl}) center/cover no-repeat`
            : gradientForScore(score),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {!session.imageDataUrl && (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 32,
                fontWeight: 500,
                color,
                lineHeight: 1,
              }}>
                {score.toFixed(1)}
              </div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>/10</div>
            </div>
          )}

          {session.imageDataUrl && (
            <div style={{
              position: 'absolute',
              top: 6,
              right: 6,
              background: 'rgba(0,0,0,0.55)',
              borderRadius: 6,
              padding: '3px 7px',
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              fontWeight: 500,
              color,
            }}>
              {score.toFixed(1)}
            </div>
          )}

          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'linear-gradient(transparent, rgba(0,0,0,0.75))',
            padding: '20px 8px 8px',
          }}>
            <div style={{
              fontSize: 11,
              fontWeight: 600,
              color: '#fff',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              marginBottom: 1,
            }}>
              {subject}
            </div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.55)' }}>{date}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function RecapCard({ recap }) {
  const trend = TREND_CONFIG[recap.trend] || TREND_CONFIG['stabile']

  return (
    <div style={{
      background: 'var(--surface)',
      borderRadius: 16,
      padding: 20,
      marginBottom: 24,
      borderLeft: '4px solid var(--primary)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <div style={sectionTitle}>Il tuo coach dice</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{recap.periodo}</div>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          background: 'var(--bg)',
          borderRadius: 20,
          padding: '4px 10px',
          fontSize: 12,
          fontWeight: 600,
          color: trend.color,
          flexShrink: 0,
          marginLeft: 12,
        }}>
          <span>{trend.icon}</span>
          <span>{recap.trend}</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <RecapRow icon="✓" iconColor="#2E5A4E" label="Punto di forza" value={recap.punto_di_forza_dominante} />
        <RecapRow icon="△" iconColor="#B8860B" label="Area critica" value={recap.area_critica} />
        <RecapRow icon="◎" iconColor="#5B8DB8" label="Trend voti" value={recap.progressione_voti} />
      </div>

      <div style={{
        marginTop: 14,
        background: 'var(--bg)',
        borderRadius: 10,
        padding: '12px 14px',
      }}>
        <div style={{ ...sectionTitle, marginBottom: 6 }}>Prossimo esercizio</div>
        <p style={{ fontSize: 13, lineHeight: 1.65, color: 'var(--text)' }}>{recap.consiglio_focus}</p>
      </div>
    </div>
  )
}

function RecapRow({ icon, iconColor, label, value }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      <span style={{ fontSize: 13, color: iconColor, flexShrink: 0, marginTop: 1, width: 14 }}>{icon}</span>
      <div style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text)' }}>
        <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: 11, letterSpacing: 0.5 }}>{label}: </span>
        {value}
      </div>
    </div>
  )
}

export default function History({ nav }) {
  const [sessions, setSessions] = useState(() => getSessions())
  const [recap, setRecap] = useState(() => getRecap())
  const [loadingRecap, setLoadingRecap] = useState(false)

  useEffect(() => {
    dbGetSessions()
      .then(data => { if (data.length > 0) setSessions(data) })
      .catch(() => {})

    dbGetRecap()
      .then(data => { if (data) setRecap(data) })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (sessions.length < 5 || sessions.length % 5 !== 0) return
    const tier = sessions.length
    if (recap?.tier === tier) return
    triggerRecap(tier)
  }, [sessions])

  async function triggerRecap(tier) {
    setLoadingRecap(true)
    const last5 = sessions.slice(0, 5)
    try {
      const res = await fetch('/api/recap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessions: last5 }),
      })
      if (res.ok) {
        const data = await res.json()
        const full = { ...data, tier }
        saveRecap(full)
        dbSaveRecap(full).catch(console.error)
        setRecap(full)
      }
    } catch (e) {
      console.error('Recap error:', e)
    } finally {
      setLoadingRecap(false)
    }
  }

  const sparkSessions = sessions.filter(s => s.result?.voti).slice().reverse()

  if (sessions.length === 0) {
    return (
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px' }}>
        <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 48px', fontWeight: 400 }}>
          Storico analisi
        </h2>
        <div style={{ textAlign: 'center', color: 'var(--muted)' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>📷</div>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>
            Nessuna analisi ancora
          </p>
          <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 28 }}>
            Carica la tua prima foto per iniziare<br />a costruire il tuo storico
          </p>
          <button
            onClick={() => nav.go('upload')}
            style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
          >
            Analizza la prima foto
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 16px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 24px', fontWeight: 400 }}>
        Storico analisi
      </h2>

      {loadingRecap && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, color: 'var(--muted)', fontSize: 13 }}>
          <div style={spinner} />
          Il tuo coach sta preparando il recap…
        </div>
      )}

      {recap && !loadingRecap && <RecapCard recap={recap} />}

      {sparkSessions.length >= 2 && (
        <div style={{ marginBottom: 24 }}>
          <div style={sectionTitle}>Progressione</div>
          <Sparkline sessions={sparkSessions} />
        </div>
      )}

      <div style={{ ...sectionTitle, marginBottom: 12 }}>
        Sessioni ({sessions.length})
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
        gap: 10,
      }}>
        {sessions.map(s => (
          <SessionCard
            key={s.id}
            session={s}
            onClick={() => s.result && nav.go('results', s.result)}
          />
        ))}
      </div>
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const sectionTitle = { fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 10, display: 'block' }
const spinner = { width: 18, height: 18, border: '2px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }
