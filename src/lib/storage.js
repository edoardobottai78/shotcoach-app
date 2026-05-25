const KEY = 'shotcoach_sessions'

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function saveSession(session) {
  const sessions = getSessions()
  sessions.unshift({ ...session, id: Date.now() })
  localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, 50)))
}
