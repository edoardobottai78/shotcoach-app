import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

const DEVICE_KEY = 'shotcoach_device_id'
const MIGRATED_KEY = 'shotcoach_migrated'

export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export async function dbSaveSession(session) {
  const device_id = getDeviceId()
  const { error } = await supabase.from('shotcoach_sessions').insert({
    id: String(session.id),
    device_id,
    saved_at: session.date,
    subject: session.subject,
    categoria: session.categoria || null,
    voto_globale: session.voto_globale,
    date: session.date,
    result: session.result || null,
  })
  if (error) throw error
}

export async function dbGetSessions() {
  const device_id = getDeviceId()
  const { data, error } = await supabase
    .from('shotcoach_sessions')
    .select('id, date, saved_at, subject, categoria, voto_globale, result')
    .eq('device_id', device_id)
    .order('saved_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return data.map(row => ({
    id: row.id,
    date: row.date || row.saved_at,
    subject: row.subject,
    categoria: row.categoria,
    voto_globale: row.voto_globale,
    result: row.result,
  }))
}

export async function dbSaveRecap(recap) {
  const device_id = getDeviceId()
  const { error } = await supabase
    .from('shotcoach_recap')
    .upsert({ device_id, recap, updated_at: new Date().toISOString() }, { onConflict: 'device_id' })
  if (error) throw error
}

export async function dbGetRecap() {
  const device_id = getDeviceId()
  const { data, error } = await supabase
    .from('shotcoach_recap')
    .select('recap')
    .eq('device_id', device_id)
    .maybeSingle()
  if (error) throw error
  return data?.recap || null
}

export async function migrateFromLocalStorage() {
  if (localStorage.getItem(MIGRATED_KEY)) return

  let local = []
  try {
    local = JSON.parse(localStorage.getItem('shotcoach_sessions') || '[]')
  } catch {
    localStorage.setItem(MIGRATED_KEY, '1')
    return
  }

  if (local.length === 0) {
    localStorage.setItem(MIGRATED_KEY, '1')
    return
  }

  const device_id = getDeviceId()
  const rows = local.map(s => ({
    id: String(s.id || `ls-${Date.now()}-${Math.random().toString(36).slice(2)}`),
    device_id,
    saved_at: s.date || new Date().toISOString(),
    subject: s.subject || s.result?.soggetto || 'Scatto',
    categoria: s.categoria || null,
    voto_globale: s.voto_globale ?? null,
    date: s.date || new Date().toISOString(),
    result: s.result || null,
  }))

  const { error } = await supabase
    .from('shotcoach_sessions')
    .upsert(rows, { onConflict: 'id' })

  if (!error) {
    localStorage.setItem(MIGRATED_KEY, '1')

    const localRecap = (() => {
      try { return JSON.parse(localStorage.getItem('shotcoach_recap') || 'null') } catch { return null }
    })()
    if (localRecap) {
      await supabase
        .from('shotcoach_recap')
        .upsert({ device_id, recap: localRecap, updated_at: new Date().toISOString() }, { onConflict: 'device_id' })
        .then(() => {})
    }
  }
}
