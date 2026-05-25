import { getSessions } from '../lib/storage'
import { scoreColor } from '../lib/score'

export default function History({ nav }) {
  const sessions = getSessions()

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Home</button>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 24px', fontWeight: 400 }}>
        Storico analisi
      </h2>

      {sessions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
          <div style={{ fontSize: 52, marginBottom: 16 }}>📂</div>
          <p style={{ fontSize: 15 }}>Nessuna analisi ancora</p>
          <p style={{ fontSize: 13, marginTop: 6 }}>Carica la tua prima foto per iniziare</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sessions.map(s => (
            <div key={s.id} style={sessionCard}>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{s.subject}</p>
                <p style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {new Date(s.date).toLocaleDateString('it-IT', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 24,
                  fontWeight: 500,
                  color: scoreColor(s.voto_globale),
                }}>
                  {s.voto_globale.toFixed(1)}
                </span>
                <p style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: 1 }}>/10</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const sessionCard = {
  background: 'var(--surface)',
  borderRadius: 12,
  padding: '16px 20px',
  border: '1px solid var(--border)',
  display: 'flex',
  alignItems: 'center',
  gap: 16,
}
