import { useEffect } from 'react'
import ScoreRing from '../components/ScoreRing'
import CopyButton from '../components/CopyButton'
import { scoreColor } from '../lib/score'

const CATEGORY_LABELS = {
  'paesaggio': 'Paesaggio',
  'ritratto': 'Ritratto',
  'architettura': 'Architettura',
  'macro': 'Macro',
  'street': 'Street',
  'dettaglio-close-up': 'Dettaglio / Close-up',
  'altro': 'Altro',
}

export default function Results({ result, nav }) {
  useEffect(() => {
    if (!result) {
      nav.go('home')
    }
  }, [result, nav])

  if (!result) return null

  const {
    soggetto, categoria, voti, voto_globale,
    punti_di_forza, aree_di_miglioramento,
    tip_scatto, tip_postproduzione, stile_riferimento,
  } = result

  const lrText = `Ottimizzazioni Lightroom per "${soggetto}":\n${tip_postproduzione.lightroom}`
  const psText = `Ottimizzazioni Photoshop per "${soggetto}":\n${tip_postproduzione.photoshop}`

  const subScores = [
    { label: 'Composizione', data: voti.composizione },
    { label: 'Tecnica', data: voti.tecnica },
    { label: 'Luce', data: voti.luce },
    { label: 'Impatto visivo', data: voti.impatto_visivo },
  ]

  const techEntries = [
    ['Apertura', tip_scatto.apertura],
    ['ISO', tip_scatto.iso],
    ['Velocità', tip_scatto.velocita],
    ['Focale', tip_scatto.focale],
    ['Composizione', tip_scatto.composizione],
  ]

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtn}>← Indietro</button>

      <div style={{ margin: '16px 0 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 600, lineHeight: 1.3 }}>
          {soggetto}
        </h2>
        <span style={categoryBadge}>{CATEGORY_LABELS[categoria] || categoria}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', margin: '28px 0 32px' }}>
        <ScoreRing score={voto_globale} />
      </div>

      <section style={card}>
        <h3 style={sectionTitle}>Valutazione dettagliata</h3>
        {subScores.map(({ label, data }) => (
          <div key={label} style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 14 }}>{label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: scoreColor(data.voto) }}>
                {data.voto}/10
              </span>
            </div>
            <div style={{ background: 'var(--bg)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
              <div style={{
                width: `${data.voto * 10}%`, height: '100%',
                background: scoreColor(data.voto), borderRadius: 4,
                transition: 'width 0.6s ease',
              }} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 5, lineHeight: 1.5 }}>{data.giudizio}</p>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 20 }}>
        <h3 style={sectionTitle}>Punti di forza</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {punti_di_forza.map((p, i) => (
            <span key={i} style={strengthPill}>{p}</span>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 20 }}>
        <h3 style={sectionTitle}>Aree di miglioramento</h3>
        {aree_di_miglioramento.map((a, i) => (
          <div key={i} style={improvementCard}>
            <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{a.problema}</p>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>{a.soluzione}</p>
          </div>
        ))}
      </section>

      <section style={card}>
        <h3 style={sectionTitle}>Impostazioni consigliate</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {techEntries.map(([k, v]) => (
            <div key={k} style={techPill}>
              <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 }}>
                {k}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{v}</span>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 20 }}>
        <h3 style={sectionTitle}>Post produzione</h3>
        {[
          { label: 'Lightroom', content: tip_postproduzione.lightroom, copyText: lrText },
          { label: 'Photoshop', content: tip_postproduzione.photoshop, copyText: psText },
        ].map(({ label, content, copyText }) => (
          <div key={label} style={{ background: 'var(--surface)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{label}</span>
              <CopyButton text={copyText} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>{content}</p>
          </div>
        ))}
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 16, padding: 20, borderLeft: '4px solid var(--primary)', marginBottom: 32 }}>
        <h3 style={{ ...sectionTitle, marginBottom: 10 }}>Ispirazione</h3>
        <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 16, lineHeight: 1.7, color: 'var(--text)' }}>
          "{stile_riferimento}"
        </p>
      </section>

      <button onClick={() => nav.go('home')} style={{ ...primaryBtn, width: '100%' }}>
        Nuova analisi
      </button>
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const card = { background: 'var(--surface)', borderRadius: 16, padding: 20, marginBottom: 20 }
const sectionTitle = { fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 14 }
const categoryBadge = { display: 'inline-block', background: 'var(--primary)', color: '#fff', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 20, marginTop: 8 }
const strengthPill = { background: 'rgba(46,90,78,0.12)', color: 'var(--primary)', fontSize: 13, padding: '6px 14px', borderRadius: 20 }
const improvementCard = { background: 'var(--surface)', borderRadius: 12, padding: '14px 16px', marginBottom: 10, borderLeft: '3px solid var(--primary)' }
const techPill = { display: 'flex', flexDirection: 'column', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', minWidth: 80 }
const primaryBtn = { background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '14px 24px', fontSize: 16, cursor: 'pointer', fontWeight: 600 }
