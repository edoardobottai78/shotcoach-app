const KEY = 'shotcoach_sessions'
const RECAP_KEY = 'shotcoach_recap'

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function saveSession(session) {
  const sessions = getSessions()
  sessions.unshift({ ...session, id: session.id ?? Date.now() })
  localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, 50)))
}

export function getRecap() {
  try {
    return JSON.parse(localStorage.getItem(RECAP_KEY) || 'null')
  } catch {
    return null
  }
}

export function saveRecap(recap) {
  localStorage.setItem(RECAP_KEY, JSON.stringify(recap))
}
