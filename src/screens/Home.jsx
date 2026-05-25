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
