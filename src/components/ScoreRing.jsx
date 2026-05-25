import { scoreColor } from '../lib/score'

const SIZE = 180
const STROKE = 10
const R = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * R

export default function ScoreRing({ score }) {
  if (score == null || isNaN(score)) return null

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
