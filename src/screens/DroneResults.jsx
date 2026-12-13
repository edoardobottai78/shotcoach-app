import { useState } from 'react'
import { supabase } from '../lib/supabase'

const DRONE_LABELS = {
  avata1: 'Avata 1',
  mini3: 'Mini 3',
  phantom4: 'Phantom 4',
}

const TIPO_LABELS = {
  orbita: 'Orbita', dolly: 'Dolly', reveal: 'Reveal',
  top_down: 'Top Down', follow: 'Follow', fpv: 'FPV',
  hyperlapse: 'Hyperlapse', hover: 'Hover', altro: 'Altro',
}

function difficultyColor(v) {
  if (v <= 2) return 'var(--score-green)'
  if (v === 3) return 'var(--score-yellow)'
  return 'var(--score-red)'
}

export default function DroneResults({ data, nav }) {
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  if (!data?.result) {
    nav.go('home')
    return null
  }

  const { result, drone, description, readonly } = data
  const {
    titolo, drone_consigliato, tipo_shot, quota, movimento,
    joystick, modalita_volo, filtro_nd, luce,
    impostazioni_camera, difficolta, avvertenze, esercizio_pratico,
  } = result

  async function handleSave() {
    if (saved || saving) return
    setSaving(true)
    setSaveError(null)
    const { error } = await supabase
      .from('shotcoach_drone_library')
      .insert({ saved_at: new Date().toISOString(), drone, description, result })
    setSaving(false)
    if (error) {
      setSaveError('Salvataggio fallito, riprova')
      return
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 80px' }}>
      <button
        onClick={() => nav.go(readonly ? 'library' : 'drone')}
        style={backBtn}
      >
        ← {readonly ? 'Libreria' : 'Indietro'}
      </button>

      {/* Header */}
      <div style={{ margin: '16px 0 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 600, lineHeight: 1.3, marginBottom: 10 }}>
          {titolo}
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={shotBadge}>{TIPO_LABELS[tipo_shot] || tipo_shot}</span>
          <span style={{ ...droneBadge }}>{DRONE_LABELS[drone_consigliato] || drone_consigliato}</span>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            background: `${difficultyColor(difficolta.voto)}22`,
            color: difficultyColor(difficolta.voto),
            border: `1px solid ${difficultyColor(difficolta.voto)}44`,
            borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 600,
          }}>
            ●&nbsp;{difficolta.voto}/5
          </span>
        </div>
        {difficolta.motivazione && (
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8, lineHeight: 1.5 }}>
            {difficolta.motivazione}
          </p>
        )}
      </div>

      {/* Joystick */}
      <section style={{ background: 'var(--bg)', borderRadius: 14, padding: '16px 18px', marginBottom: 16, border: '1.5px solid var(--border)' }}>
        <h3 style={sectionTitle}>Controlli joystick</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={joystickBlock}>
            <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>
              Stick Sinistro
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.6, color: 'var(--text)' }}>
              {joystick.stick_sinistro}
            </div>
          </div>
          <div style={joystickBlock}>
            <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>
              Stick Destro
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.6, color: 'var(--text)' }}>
              {joystick.stick_destro}
            </div>
          </div>
        </div>
        {joystick.note && (
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10, lineHeight: 1.5, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            {joystick.note}
          </p>
        )}
      </section>

      {/* Quota + Movimento */}
      <section style={{ marginBottom: 16 }}>
        <h3 style={sectionTitle}>Quota e movimento</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <span style={techPill}>
            <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Quota min</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 500 }}>{quota.min} m</span>
          </span>
          <span style={techPill}>
            <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Quota max</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 500 }}>{quota.max} m</span>
          </span>
        </div>
        <div style={{ background: 'var(--surface)', borderRadius: 10, padding: '12px 14px', borderLeft: '3px solid var(--primary)' }}>
          <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text)' }}>{movimento}</p>
        </div>
      </section>

      {/* Volo: modalità + ND + drone */}
      <section style={{ marginBottom: 16 }}>
        <h3 style={sectionTitle}>Configurazione volo</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            ['Modalità', modalita_volo],
            ['Filtro ND', filtro_nd],
            ['Drone', DRONE_LABELS[drone_consigliato] || drone_consigliato],
          ].map(([k, v]) => (
            <div key={k} style={techPill}>
              <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{k}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500 }}>{v}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Luce */}
      <section style={{ marginBottom: 16 }}>
        <h3 style={sectionTitle}>Luce</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            ['Ora ideale', luce.ora_ideale],
            ['Direzione', luce.direzione],
            ['Condizioni', luce.condizioni],
          ].map(([k, v]) => (
            <div key={k} style={{ background: 'var(--surface)', borderRadius: 10, padding: '10px 14px', borderLeft: '3px solid var(--primary)', display: 'flex', gap: 10 }}>
              <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600, letterSpacing: 0.5, flexShrink: 0, marginTop: 1 }}>{k}:</span>
              <span style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text)' }}>{v}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Impostazioni camera */}
      <section style={{ marginBottom: 16 }}>
        <h3 style={sectionTitle}>Impostazioni camera</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: impostazioni_camera.note ? 10 : 0 }}>
          {[
            ['ISO', impostazioni_camera.iso],
            ['Shutter', impostazioni_camera.shutter],
          ].map(([k, v]) => (
            <div key={k} style={techPill}>
              <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{k}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 500 }}>{v}</span>
            </div>
          ))}
        </div>
        {impostazioni_camera.note && (
          <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>{impostazioni_camera.note}</p>
        )}
      </section>

      {/* Avvertenze */}
      {avvertenze?.length > 0 && (
        <section style={{ marginBottom: 16 }}>
          <h3 style={sectionTitle}>Avvertenze</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {avvertenze.map((a, i) => (
              <div key={i} style={errorPill}>
                <span style={{ fontSize: 13, marginRight: 7, flexShrink: 0 }}>⚠</span>
                <span style={{ fontSize: 13, lineHeight: 1.5 }}>{a}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Esercizio pratico */}
      <section style={{ background: 'var(--surface)', borderRadius: 14, padding: '16px 18px', marginBottom: 28, borderLeft: '4px solid #B8860B' }}>
        <h3 style={{ ...sectionTitle, marginBottom: 8 }}>Esercizio pratico</h3>
        <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text)' }}>{esercizio_pratico}</p>
      </section>

      {/* Bottoni */}
      {readonly ? (
        <button onClick={() => nav.go('library')} style={{ ...secondaryBtn, width: '100%' }}>
          ← Chiudi
        </button>
      ) : (
        <>
          {saveError && (
            <p style={{ color: 'var(--score-red)', fontSize: 13, marginBottom: 10 }}>{saveError}</p>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={handleSave}
              disabled={saving || saved}
              style={{ ...secondaryBtn, flex: 1, opacity: saving ? 0.6 : 1 }}
            >
              {saved ? '✓ Salvato' : saving ? 'Salvando…' : 'Salva in Libreria'}
            </button>
            <button onClick={() => nav.go('drone')} style={{ ...primaryBtn, flex: 1 }}>
              Nuovo shot
            </button>
          </div>
        </>
      )}
    </div>
  )
}

const backBtn = { background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, padding: '4px 0' }
const sectionTitle = { fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 12, display: 'block' }
const shotBadge = { display: 'inline-block', background: 'var(--primary)', color: '#fff', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 20 }
const droneBadge = { display: 'inline-block', background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 20 }
const techPill = { display: 'flex', flexDirection: 'column', gap: 3, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', minWidth: 80 }
const joystickBlock = { background: 'var(--surface)', borderRadius: 10, padding: '12px 14px' }
const errorPill = { background: 'rgba(192,57,43,0.08)', border: '1px solid rgba(192,57,43,0.2)', borderRadius: 10, padding: '10px 14px', color: '#8B2420', display: 'flex', alignItems: 'flex-start' }
const primaryBtn = { background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 12, padding: '14px 20px', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }
const secondaryBtn = { background: 'none', border: '1.5px solid var(--border)', borderRadius: 12, padding: '14px 20px', fontSize: 14, cursor: 'pointer', color: 'var(--text)', fontFamily: 'var(--font-ui)' }
