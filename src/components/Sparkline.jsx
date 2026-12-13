import { useState } from 'react'

const SERIES = [
  { key: 'composizione', label: 'Comp.', color: '#2E5A4E' },
  { key: 'tecnica', label: 'Tecnica', color: '#B8860B' },
  { key: 'luce', label: 'Luce', color: '#5B8DB8' },
  { key: 'impatto_visivo', label: 'Impatto', color: '#9B59B6' },
]

const W = 500
const H = 130
const PAD = { l: 28, r: 12, t: 10, b: 28 }
const plotW = W - PAD.l - PAD.r
const plotH = H - PAD.t - PAD.b
const Y_LABELS = [2, 4, 6, 8, 10]

export default function Sparkline({ sessions }) {
  const [showAll, setShowAll] = useState(false)

  if (!sessions || sessions.length < 2) return null

  const n = sessions.length

  function xPos(i) {
    return PAD.l + (i / (n - 1)) * plotW
  }

  function yPos(v) {
    return PAD.t + plotH - (v / 10) * plotH
  }

  function buildPath(values) {
    return values
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`)
      .join(' ')
  }

  const globalValues = sessions.map(s => s.voto_globale)

  const seriesData = SERIES.map(s => ({
    ...s,
    values: sessions.map(sess => sess.result?.voti?.[s.key]?.voto ?? 0),
  }))

  return (
    <div style={{ background: 'var(--surface)', borderRadius: 12, padding: '14px 12px 10px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginBottom: 10 }}>
        {[
          { label: 'Globale', active: !showAll, onClick: () => setShowAll(false) },
          { label: 'Dettaglio', active: showAll, onClick: () => setShowAll(true) },
        ].map(({ label, active, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            style={{
              fontSize: 11,
              padding: '3px 10px',
              borderRadius: 20,
              border: '1px solid var(--border)',
              background: active ? 'var(--primary)' : 'none',
              color: active ? '#fff' : 'var(--muted)',
              cursor: 'pointer',
              fontFamily: 'var(--font-ui)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', overflow: 'visible', display: 'block' }}
      >
        {/* Y-axis grid lines */}
        {Y_LABELS.map(v => (
          <g key={v}>
            <line
              x1={PAD.l} y1={yPos(v)}
              x2={W - PAD.r} y2={yPos(v)}
              stroke="var(--border)"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
            <text
              x={PAD.l - 4} y={yPos(v) + 4}
              textAnchor="end"
              fontSize="9"
              fill="#A89F92"
              fontFamily="monospace"
            >
              {v}
            </text>
          </g>
        ))}

        {/* X-axis date labels — show only first and last */}
        {[0, n - 1].map(i => (
          <text
            key={i}
            x={xPos(i)}
            y={H - 4}
            textAnchor={i === 0 ? 'start' : 'end'}
            fontSize="8"
            fill="#A89F92"
            fontFamily="sans-serif"
          >
            {new Date(sessions[i].date).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}
          </text>
        ))}

        {/* Lines */}
        {showAll ? (
          seriesData.map(s => (
            <path
              key={s.key}
              d={buildPath(s.values)}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))
        ) : (
          <path
            d={buildPath(globalValues)}
            fill="none"
            stroke="#2E5A4E"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data points */}
        {showAll ? (
          seriesData.map(s =>
            s.values.map((v, i) => (
              <circle
                key={`${s.key}-${i}`}
                cx={xPos(i)}
                cy={yPos(v)}
                r="3"
                fill={s.color}
              />
            ))
          )
        ) : (
          globalValues.map((v, i) => (
            <circle
              key={i}
              cx={xPos(i)}
              cy={yPos(v)}
              r="3.5"
              fill="#2E5A4E"
            />
          ))
        )}
      </svg>

      {showAll && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6, justifyContent: 'center' }}>
          {SERIES.map(s => (
            <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 14, height: 2, background: s.color, borderRadius: 2 }} />
              <span style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--font-ui)' }}>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
