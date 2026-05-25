import { describe, it, expect } from 'vitest'
import { calcVotoGlobale, scoreColor } from './score'

describe('calcVotoGlobale', () => {
  it('returns 10 when all scores are 10', () => {
    expect(calcVotoGlobale({ composizione: 10, tecnica: 10, luce: 10, impatto_visivo: 10 })).toBe(10)
  })

  it('applies weights 0.30 + 0.25 + 0.25 + 0.20', () => {
    // 10×0.30 + 8×0.25 + 6×0.25 + 4×0.20 = 3.0 + 2.0 + 1.5 + 0.8 = 7.3
    expect(calcVotoGlobale({ composizione: 10, tecnica: 8, luce: 6, impatto_visivo: 4 })).toBe(7.3)
  })

  it('returns value rounded to 1 decimal', () => {
    expect(calcVotoGlobale({ composizione: 7, tecnica: 7, luce: 7, impatto_visivo: 7 })).toBe(7)
  })
})

describe('scoreColor', () => {
  it('returns green for score >= 8', () => {
    expect(scoreColor(8)).toBe('#2E5A4E')
    expect(scoreColor(10)).toBe('#2E5A4E')
  })

  it('returns yellow for score 6-7.9', () => {
    expect(scoreColor(6)).toBe('#B8860B')
    expect(scoreColor(7.9)).toBe('#B8860B')
  })

  it('returns red for score < 6', () => {
    expect(scoreColor(5.9)).toBe('#C0392B')
    expect(scoreColor(1)).toBe('#C0392B')
  })
})
