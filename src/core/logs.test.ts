import { describe, expect, it } from 'vitest'
import { createGame, step } from './game'
import { findPath } from './path'

function teleportTo(state: ReturnType<typeof createGame>, x: number, y: number) {
  return { ...state, player: { ...state.player, pos: { x, y } } }
}

describe('logs', () => {
  it('reading a revealDoor log opens its hidden door', () => {
    const g = createGame(42)
    const log = g.logs.find((l) => l.effect === 'revealDoor' && l.doorId !== undefined)
    expect(log).toBeDefined()
    const door = g.doors.find((d) => d.id === log!.doorId)!
    expect(door.hidden).toBe(true)
    // read by stepping onto it from an adjacent tile
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    let placed = false
    for (const [dx, dy] of dirs) {
      const nx = log!.pos.x + dx
      const ny = log!.pos.y + dy
      const t = g.tiles[ny]?.[nx]
      if (t && t.type !== 'wall' && t.type !== 'hiddenDoor') {
        const s = teleportTo(g, nx, ny)
        const next = step(s, { type: 'move', dx: -dx, dy: -dy })
        expect(next.logs.find((l) => l.id === log!.id)!.read).toBe(true)
        const newDoor = next.doors.find((d) => d.id === door.id)!
        expect(newDoor.hidden).toBe(false)
        const tile = next.tiles[door.pos.y][door.pos.x]
        expect(tile.type).toBe('door')
        placed = true
        break
      }
    }
    expect(placed).toBe(true)
  })

  it('reading a reroute log reports the recomputed path length', () => {
    const g = createGame(42)
    const log = g.logs.find((l) => l.effect === 'reroute')
    expect(log).toBeDefined()
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    let placed = false
    for (const [dx, dy] of dirs) {
      const nx = log!.pos.x + dx
      const ny = log!.pos.y + dy
      const t = g.tiles[ny]?.[nx]
      if (t && t.type !== 'wall' && t.type !== 'hiddenDoor') {
        const s = teleportTo(g, nx, ny)
        const next = step(s, { type: 'move', dx: -dx, dy: -dy })
        expect(next.logs.find((l) => l.id === log!.id)!.read).toBe(true)
        expect(next.message).toContain('reroutes')
        const path = findPath(next, next.player.pos, next.stairs)
        expect(next.message).toContain(`${path.length} steps`)
        placed = true
        break
      }
    }
    expect(placed).toBe(true)
  })

  it('a log is read only once', () => {
    const g = createGame(42)
    const log = g.logs[0]
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    for (const [dx, dy] of dirs) {
      const nx = log.pos.x + dx
      const ny = log.pos.y + dy
      const t = g.tiles[ny]?.[nx]
      if (t && t.type !== 'wall' && t.type !== 'hiddenDoor') {
        const s = teleportTo(g, nx, ny)
        const next = step(s, { type: 'move', dx: -dx, dy: -dy })
        const again = step(next, { type: 'wait' })
        // wait on the log tile should not re-trigger (already read)
        expect(again.logs.find((l) => l.id === log.id)!.read).toBe(true)
        expect(again.message).not.toContain('reroutes')
        return
      }
    }
    throw new Error('no adjacent tile found')
  })

  it('findPath returns a valid path to the stairs', () => {
    const g = createGame(42)
    // hidden doors block the path until revealed
    const revealed = {
      ...g,
      tiles: g.tiles.map((row) => row.map((t) => (t.type === 'hiddenDoor' ? { ...t, type: 'door' as const } : t))),
    }
    const path = findPath(revealed, revealed.player.pos, revealed.stairs)
    expect(path.length).toBeGreaterThan(0)
    expect(path[0]).toEqual(g.player.pos)
    expect(path[path.length - 1]).toEqual(g.stairs)
    for (let i = 1; i < path.length; i++) {
      const d = Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y)
      expect(d).toBe(1)
    }
  })
})
