import { useState } from 'react'

const CARDS = [
  {
    key: 'upload',
    emoji: '📷',
    title: 'Analizza foto',
    desc: "Carica una foto e ricevi un'analisi tecnica e artistica",
  },
  {
    key: 'plan',
    emoji: '🗺️',
    title: 'Pianifica scatto',
    desc: 'Descrivi la scena e ricevi una scheda tecnica completa',
  },
  {
    key: 'drone',
    emoji: '🚁',
    title: 'Drone',
    desc: 'Pianifica uno shot drone con scheda joystick completa',
  },
  {
    key: 'drone-guide',
    emoji: '🎬',
    title: 'Tecniche Ripresa Drone',
    desc: '20 movimenti cinematografici con diagramma joystick Mode 2',
  },
  {
    key: 'spots',
    emoji: '📍',
    title: 'Migliori Spot',
    desc: 'Spot fotografici e per droni vicino a te, geolocalizzati',
  },
  {
    key: 'library',
    emoji: '📚',
    title: 'Libreria Drone',
    desc: 'Le tue schede drone salvate, sempre a portata di mano',
  },
  {
    key: 'plan-library',
    emoji: '📋',
    title: 'Libreria Scatti',
    desc: 'Le tue schede di pianificazione scatto salvate',
  },
]

export default function Home({ nav }) {
  const [hovered, setHovered] = useState(null)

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
        {CARDS.map(card => (
          <button
            key={card.key}
            onClick={() => nav.go(card.key)}
            onMouseEnter={() => setHovered(card.key)}
            onMouseLeave={() => setHovered(null)}
            style={{
              background: 'var(--surface)',
              border: `2px solid ${hovered === card.key ? 'var(--primary)' : 'var(--border)'}`,
              borderRadius: 16,
              padding: '28px 24px',
              textAlign: 'left',
              cursor: 'pointer',
              width: '100%',
              transition: 'border-color 0.15s',
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 10 }}>{card.emoji}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text)' }}>{card.title}</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6, lineHeight: 1.5 }}>{card.desc}</div>
          </button>
        ))}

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
