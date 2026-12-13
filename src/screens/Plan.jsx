import { useState } from 'react'
import { supabase } from '../lib/supabase'

const CATEGORY_LABELS = {
  'paesaggio': 'Paesaggio',
  'ritratto': 'Ritratto',
  'architettura': 'Architettura',
  'macro': 'Macro',
  'street': 'Street',
  'dettaglio-close-up': 'Dettaglio / Close-up',
  'altro': 'Altro',
}

function DifficultyDots({ value }) {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: i <= value ? 'var(--primary)' : 'var(--border)',
          }}
        />
      ))}
    </div>
  )
}

function CameraToggle({ value, onChange }) {
  return (
    <div style={{
      display: 'flex',
      background: 'var(--bg)',
      border: '1.5px solid var(--border)',
      borderRadius: 12,
      padding: 3,
      gap: 3,
    }}>
      {[
        { key: 'mirrorless', label: '📷 Mirrorless / Reflex' },
        { key: 'smartphone', label: '📱 Smartphone' },
      ].map(({ key, label }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          style={{
            flex: 1,
            background: value === key ? 'var(--surface)' : 'none',
            border: value === key ? '1.5px solid var(--border)' : '1.5px solid transparent',
            borderRadius: 9,
            padding: '10px 14px',
            fontSize: 13,
            fontWeight: value === key ? 600 : 400,
            color: value === key ? 'var(--text)' : 'var(--muted)',
            cursor: 'pointer',
            transition: 'all 0.15s',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function TipCard({ text }) {
  return (
    <div style={{
      background: 'var(--surface)',
      borderRadius: 10,
      padding: '12px 14px',
      borderLeft: '3px solid var(--primary)',
      fontSize: 13,
      lineHeight: 1.6,
      color: 'var(--text)',
    }}>
      {text}
    </div>
  )
}

function SettingPill({ label, value }) {
  const [valuePart, ...rest] = value.split(' — ')
  const explanation = rest.join(' — ')
  return (
    <div style={{
      background: 'var(--bg)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '10px 14px',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
    }}>
      <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1.2 }}>
        {label}
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--text)', fontWeight: 500 }}>
        {valuePart || value}
      </span>
      {explanation && (
        <span style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
          {explanation}
        </span>
      )}
    </div>
  )
}

export default function Plan({ nav, data: externalData }) {
  const readonly = externalData?.readonly || false
  const [descrizione, setDescrizione] = useState(externalData?.description || '')
  const [tipoCam, setTipoCam] = useState(externalData?.tipo_fotocamera || 'mirrorless')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(externalData?.result || null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(null)

  async function generate() {
    if (!descrizione.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descrizione: descrizione.trim(), tipo_fotocamera: tipoCam }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Errore server ${res.status}`)
      }
      const data = await res.json()
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setResult(null)
    setDescrizione('')
    setError(null)
    setSaved(false)
    setSaveError(null)
  }

  async function handleSave() {
    if (saving || saved) return
    setSaving(true)
    setSaveError(null)
    const { error: dbErr } = await supabase
      .from('shotcoach_plan_library')
      .insert({
        description: descrizione,
        tipo_fotocamera: tipoCam,
        result,
        saved_at: new Date().toISOString(),
      })
    setSaving(false)
    if (dbErr) { setSaveError('Salvataggio fallito, riprova'); return }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 16px 80px' }}>
      <button onClick={() => nav.go(readonly ? 'plan-library' : 'home')} style={backBtn}>
        ← {readonly ? 'Libreria' : 'Indietro'}
      </button>

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 8px', fontWeight: 400 }}>
        Pianifica scatto
      </h2>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 28, lineHeight: 1.5 }}>
        Descrivi la scena e ricevi una scheda tecnica completa
      </p>

      {!result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={labelStyle}>Descrivi la scena che vuoi fotografare</label>
            <textarea
              value={descrizione}
              onChange={e => setDescrizione(e.target.value)}
              placeholder="Es. Tramonto sul mare con onde in primo piano, voglio catturare il movimento dell'acqua e i colori caldi del cielo…"
              rows={5}
              style={{
                width: '100%',
                background: 'var(--surface)',
                border: '1.5px solid var(--border)',
                borderRadius: 12,
                padding: '14px 16px',
                fontSize: 14,
                fontFamily: 'var(--font-ui)',
                color: 'var(--text)',
                lineHeight: 1.6,
                resize: 'vertical',
                outline: 'none',
              }}
              onFocus={e => { e.target.style.borderColor = 'var(--primary)' }}
              onBlur={e => { e.target.style.borderColor = 'var(--border)' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Tipo di fotocamera</label>
            <CameraToggle value={tipoCam} onChange={setTipoCam} />
          </div>

          {error && (
            <p style={{ color: 'var(--score-red)', fontSize: 14 }}>{error}</p>
          )}

          <button
            onClick={generate}
            disabled={!descrizione.trim() || loading}
            style={{
              ...primaryBtn,
              opacity: !descrizione.trim() || loading ? 0.5 : 1,
              cursor: !descrizione.trim() || loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Generazione in corso…' : 'Genera scheda tecnica →'}
          </button>

          {loading && (
            <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
              <div style={spinner} />
              <p style={{ marginTop: 10 }}>Sto elaborando la tua scena…</p>
            </div>
          )}
        </div>
      )}

      {result && (
        <div>
          {/* Header */}
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 600, lineHeight: 1.3, marginBottom: 10 }}>
              {result.soggetto}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={categoryBadge}>
                {CATEGORY_LABELS[result.categoria] || result.categoria}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
                  Difficoltà
                </span>
                <DifficultyDots value={result.difficolta_scena} />
              </div>
            </div>
          </div>

          {/* Impostazioni */}
          <section style={{ marginBottom: 20 }}>
            <h4 style={sectionTitle}>Impostazioni consigliate</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <SettingPill label="Apertura" value={result.impostazioni.apertura} />
              <SettingPill label="Velocità" value={result.impostazioni.velocita} />
              <SettingPill label="ISO" value={result.impostazioni.iso} />
              <SettingPill label="Focale" value={result.impostazioni.focale} />
            </div>
          </section>

          {/* Composizione */}
          <section style={{ marginBottom: 20 }}>
            <h4 style={sectionTitle}>Composizione</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.composizione.map((tip, i) => (
                <TipCard key={i} text={tip} />
              ))}
            </div>
          </section>

          {/* Luce */}
          <section style={{ marginBottom: 20 }}>
            <h4 style={sectionTitle}>Luce</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.luce.map((tip, i) => (
                <TipCard key={i} text={tip} />
              ))}
            </div>
          </section>

          {/* Errori da evitare */}
          <section style={{ marginBottom: 20 }}>
            <h4 style={sectionTitle}>Errori da evitare</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.errori_da_evitare.map((err, i) => (
                <div key={i} style={errorPill}>
                  <span style={{ fontSize: 12, marginRight: 6 }}>⚠</span>
                  {err}
                </div>
              ))}
            </div>
          </section>

          {/* Momento ideale */}
          <section style={{ background: 'var(--surface)', borderRadius: 14, padding: 18, marginBottom: 12, borderLeft: '4px solid var(--primary)' }}>
            <h4 style={{ ...sectionTitle, marginBottom: 8 }}>Momento ideale</h4>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text)' }}>{result.momento_ideale}</p>
          </section>

          {/* Drill pre-scatto */}
          <section style={{ background: 'var(--surface)', borderRadius: 14, padding: 18, marginBottom: 28, borderLeft: '4px solid #B8860B' }}>
            <h4 style={{ ...sectionTitle, marginBottom: 8 }}>Drill pre-scatto</h4>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text)' }}>{result.drill_pre_scatto}</p>
          </section>

          {!readonly && (
            <>
              {saveError && (
                <p style={{ color: 'var(--score-red)', fontSize: 13, marginBottom: 10 }}>{saveError}</p>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={handleSave}
                  disabled={saving || saved}
                  style={{
                    flex: 1, background: 'none', border: '1.5px solid var(--border)',
                    borderRadius: 12, padding: '14px 20px', fontSize: 14,
                    cursor: saving || saved ? 'not-allowed' : 'pointer',
                    color: 'var(--text)', fontFamily: 'var(--font-ui)',
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saved ? '✓ Salvato' : saving ? 'Salvando…' : 'Salva in Libreria'}
                </button>
                <button onClick={reset} style={{ ...primaryBtn, flex: 1 }}>
                  Nuovo scatto
                </button>
              </div>
            </>
          )}
          {readonly && (
            <button onClick={() => nav.go('plan-library')} style={{ ...primaryBtn, width: '100%', background: 'none', border: '1.5px solid var(--border)', color: 'var(--text)' }}>
              ← Chiudi
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const labelStyle = { display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }
const primaryBtn = { background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '14px 24px', fontSize: 15, fontWeight: 600, width: '100%' }
const sectionTitle = { fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 12 }
const categoryBadge = { display: 'inline-block', background: 'var(--primary)', color: '#fff', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 20 }
const errorPill = { background: 'rgba(192,57,43,0.08)', border: '1px solid rgba(192,57,43,0.2)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#8B2420', lineHeight: 1.5, display: 'flex', alignItems: 'flex-start' }
const spinner = { width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto', animation: 'spin 0.8s linear infinite' }
