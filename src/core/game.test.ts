import { describe, expect, it } from 'vitest'
import { createGame, step } from './game'

describe('movement', () => {
  it('moves the player onto a floor tile and increments steps', () => {
    const g = createGame(42)
    const p = g.player.pos
    // find a passable neighbor
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    let moved = false
    for (const [dx, dy] of dirs) {
      const t = g.tiles[p.y + dy]?.[p.x + dx]
      if (t && t.type !== 'wall' && t.type !== 'hiddenDoor') {
        const next = step(g, { type: 'move', dx, dy })
        expect(next.player.pos).toEqual({ x: p.x + dx, y: p.y + dy })
        expect(next.steps).toBe(g.steps + 1)
        moved = true
        break
      }
    }
    expect(moved).toBe(true)
  })

  it('blocks movement into walls', () => {
    const g = createGame(42)
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    let placed = false
    outer: for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        const t = g.tiles[y][x]
        if (t.type === 'wall') continue
        for (const [dx, dy] of dirs) {
          const nt = g.tiles[y + dy]?.[x + dx]
          if (!nt || nt.type === 'wall') {
            const state = { ...g, player: { ...g.player, pos: { x, y } } }
            const next = step(state, { type: 'move', dx, dy })
            expect(next.player.pos).toEqual({ x, y })
            expect(next.steps).toBe(g.steps)
            expect(next.message).toBe('Blocked.')
            placed = true
            break outer
          }
        }
      }
    }
    expect(placed).toBe(true)
  })

  it('blocks movement into hidden doors', () => {
    const g = createGame(42)
    const door = g.doors.find((d) => d.hidden)
    if (!door) return
    // teleport player adjacent to door via a fresh state
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    let placed = false
    for (const [dx, dy] of dirs) {
      const nx = door.pos.x + dx
      const ny = door.pos.y + dy
      const t = g.tiles[ny]?.[nx]
      if (t && t.type !== 'wall' && t.type !== 'hiddenDoor') {
        const state = { ...g, player: { ...g.player, pos: { x: nx, y: ny } } }
        const next = step(state, { type: 'move', dx: -dx, dy: -dy })
        expect(next.player.pos).toEqual({ x: nx, y: ny })
        expect(next.message).toBe('Blocked.')
        placed = true
        break
      }
    }
    expect(placed).toBe(true)
  })

  it('wait increments steps without moving', () => {
    const g = createGame(42)
    const next = step(g, { type: 'wait' })
    expect(next.player.pos).toEqual(g.player.pos)
    expect(next.steps).toBe(g.steps + 1)
  })

  it('descend reports not on stairs when away', () => {
    const g = createGame(42)
    const next = step(g, { type: 'descend' })
    expect(next.message).toBe('No stairs here.')
  })

  it('descend succeeds on stairs', () => {
    const g = createGame(42)
    const state = { ...g, player: { ...g.player, pos: { ...g.stairs } } }
    const next = step(state, { type: 'descend' })
    expect(next.depth).toBe(2)
    expect(next.score).toBeGreaterThan(0)
  })

  it('does not mutate the input state', () => {
    const g = createGame(42)
    const before = JSON.stringify(g)
    step(g, { type: 'wait' })
    expect(JSON.stringify(g)).toBe(before)
  })
})
