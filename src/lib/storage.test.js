import { describe, it, expect, beforeEach } from 'vitest'
import { getSessions, saveSession } from './storage'

describe('getSessions', () => {
  beforeEach(() => localStorage.clear())

  it('returns empty array when localStorage is empty', () => {
    expect(getSessions()).toEqual([])
  })

  it('returns empty array on corrupted data', () => {
    localStorage.setItem('shotcoach_sessions', 'not-json')
    expect(getSessions()).toEqual([])
  })
})

describe('saveSession', () => {
  beforeEach(() => localStorage.clear())

  it('saves a session and retrieves it', () => {
    saveSession({ date: '2026-05-25', subject: 'Tramonto', voto_globale: 8.2 })
    const sessions = getSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0].subject).toBe('Tramonto')
    expect(sessions[0].id).toBeDefined()
  })

  it('prepends new sessions (newest first)', () => {
    saveSession({ date: '2026-05-25', subject: 'Prima', voto_globale: 7.0 })
    saveSession({ date: '2026-05-25', subject: 'Seconda', voto_globale: 8.0 })
    expect(getSessions()[0].subject).toBe('Seconda')
  })
})
