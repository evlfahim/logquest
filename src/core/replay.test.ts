import { describe, it, expect } from 'vitest'
import { createGame, step } from './game'
import { serializeRun, deserializeRun, encodeRunCode, decodeRunCode, replayRun } from './replay'
import type { Action } from './types'

describe('run export/import', () => {
  it('round-trips a serialized state', () => {
    const s = createGame('test-seed')
    const restored = deserializeRun(serializeRun(s))
    expect(restored).toEqual(s)
  })

  it('round-trips a run code', () => {
    const s = createGame(42)
    const restored = decodeRunCode(encodeRunCode(s))
    expect(restored).toEqual(s)
  })

  it('run code is URL-safe (no +, /, =)', () => {
    const s = createGame('another-seed')
    expect(encodeRunCode(s)).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('rejects malformed JSON', () => {
    expect(() => deserializeRun('not json')).toThrow()
    expect(() => deserializeRun('{"foo":1}')).toThrow()
  })

  it('replay reproduces the same state as live stepping', () => {
    const actions: Action[] = [
      { type: 'move', dx: 1, dy: 0 },
      { type: 'move', dx: 0, dy: 1 },
      { type: 'wait' },
      { type: 'move', dx: -1, dy: 0 },
    ]
    let live = createGame('replay-seed')
    for (const a of actions) live = step(live, a)
    const replayed = replayRun('replay-seed', actions)
    expect(replayed).toEqual(live)
  })

  it('replay from a run code seed matches live run', () => {
    const actions: Action[] = [{ type: 'wait' }, { type: 'wait' }]
    const live = replayRun('code-seed', actions)
    const code = encodeRunCode(live)
    const restored = decodeRunCode(code)
    expect(restored.seed).toBe(live.seed)
    expect(restored.steps).toBe(live.steps)
  })
})
