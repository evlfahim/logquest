import { describe, expect, it } from 'vitest'
import { createGame, step, MAX_DEPTH } from './game'
import type { GameState } from './types'

function teleportToStairs(g: GameState): GameState {
  return { ...g, player: { ...g.player, pos: { ...g.stairs } } }
}

describe('run loop', () => {
  it('descend increases depth and score', () => {
    const g = createGame(42)
    const next = step(teleportToStairs(g), { type: 'descend' })
    expect(next.depth).toBe(2)
    expect(next.score).toBeGreaterThan(0)
    expect(next.status).toBe('playing')
  })

  it('descend at max depth wins the run', () => {
    let g = createGame(42)
    for (let i = 0; i < MAX_DEPTH - 1; i++) {
      g = step(teleportToStairs(g), { type: 'descend' })
    }
    expect(g.depth).toBe(MAX_DEPTH)
    const won = step(teleportToStairs(g), { type: 'descend' })
    expect(won.status).toBe('won')
    expect(won.score).toBeGreaterThan(0)
  })

  it('hazards deal damage and can kill the player', () => {
    const g = createGame(42)
    // find a hazard tile
    let hazardPos: { x: number; y: number } | null = null
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        if (g.tiles[y][x].type === 'hazard') { hazardPos = { x, y }; break }
      }
      if (hazardPos) break
    }
    expect(hazardPos).not.toBeNull()
    // teleport player onto hazard and step onto it via wait (hazard applies on wait)
    const state = { ...g, player: { ...g.player, pos: { ...hazardPos! }, hp: 2 } }
    const next = step(state, { type: 'wait' })
    expect(next.player.hp).toBe(0)
    expect(next.status).toBe('dead')
    expect(next.damageTaken).toBe(2)
  })

  it('dead state ignores further actions', () => {
    const g = createGame(42)
    const dead = { ...g, player: { ...g.player, hp: 0, alive: false }, status: 'dead' as const }
    const next = step(dead, { type: 'wait' })
    expect(next.steps).toBe(dead.steps)
    expect(next.status).toBe('dead')
  })

  it('restart resets to a fresh run with same seed', () => {
    const g = createGame(42)
    const dead = { ...g, status: 'dead' as const, steps: 50, score: 500 }
    const next = step(dead, { type: 'restart' })
    expect(next.status).toBe('playing')
    expect(next.steps).toBe(0)
    expect(next.score).toBe(0)
    expect(next.depth).toBe(1)
    expect(next.seed).toBe(g.seed)
  })

  it('logs read count accumulates across depths', () => {
    const g = createGame(42)
    const log = g.logs[0]
    const state = { ...g, player: { ...g.player, pos: { ...log.pos } } }
    const read = step(state, { type: 'wait' })
    expect(read.logsRead).toBe(1)
    const descended = step(teleportToStairs({ ...read, player: { ...read.player, pos: { ...read.stairs } } }), { type: 'descend' })
    expect(descended.logsRead).toBe(1)
  })
})
