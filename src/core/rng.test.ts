import { describe, it, expect } from 'vitest'
import { createRng, hashSeed, int, pick } from './rng'

describe('seeded rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42), b = createRng(42)
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })
  it('differs across seeds', () => {
    const a = createRng(1), b = createRng(2)
    const seqA = Array.from({ length: 10 }, () => a())
    const seqB = Array.from({ length: 10 }, () => b())
    expect(seqA).not.toEqual(seqB)
  })
  it('produces values in [0,1)', () => {
    const r = createRng(7)
    for (let i = 0; i < 1000; i++) {
      const v = r()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
  it('int is inclusive and bounded', () => {
    const r = createRng(99)
    for (let i = 0; i < 500; i++) {
      const v = int(r, 3, 6)
      expect(v).toBeGreaterThanOrEqual(3)
      expect(v).toBeLessThanOrEqual(6)
      expect(Number.isInteger(v)).toBe(true)
    }
  })
  it('pick returns an element of the array', () => {
    const r = createRng(5)
    const arr = ['a', 'b', 'c'] as const
    for (let i = 0; i < 100; i++) expect(arr).toContain(pick(r, arr))
  })
  it('hashSeed is stable and string-based', () => {
    expect(hashSeed('logquest')).toBe(hashSeed('logquest'))
    expect(hashSeed('a')).not.toBe(hashSeed('b'))
  })
})
