import { describe, expect, it } from 'vitest'
import { createGame } from './game'
import { findPath, findPathAStar, getPathToExit } from './path'

describe('pathfinding', () => {
  it('A* and BFS agree on path length', () => {
    const g = createGame(7)
    const revealed = {
      ...g,
      tiles: g.tiles.map((row) => row.map((t) => (t.type === 'hiddenDoor' ? { ...t, type: 'door' as const } : t))),
    }
    const bfs = findPath(revealed, revealed.player.pos, revealed.stairs)
    const astar = findPathAStar(revealed, revealed.player.pos, revealed.stairs)
    expect(astar.length).toBe(bfs.length)
    expect(astar[0]).toEqual(revealed.player.pos)
    expect(astar[astar.length - 1]).toEqual(revealed.stairs)
  })

  it('getPathToExit returns a valid path from player to stairs', () => {
    const g = createGame(7)
    const revealed = {
      ...g,
      tiles: g.tiles.map((row) => row.map((t) => (t.type === 'hiddenDoor' ? { ...t, type: 'door' as const } : t))),
    }
    const path = getPathToExit(revealed)
    expect(path.length).toBeGreaterThan(0)
    for (let i = 1; i < path.length; i++) {
      const d = Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y)
      expect(d).toBe(1)
    }
  })

  it('hidden doors block the path until revealed', () => {
    const g = createGame(7)
    const blocked = findPath(g, g.player.pos, g.stairs)
    const revealed = {
      ...g,
      tiles: g.tiles.map((row) => row.map((t) => (t.type === 'hiddenDoor' ? { ...t, type: 'door' as const } : t))),
    }
    const open = findPath(revealed, revealed.player.pos, revealed.stairs)
    expect(open.length).toBeGreaterThan(0)
    if (blocked.length > 0) expect(open.length).toBeLessThanOrEqual(blocked.length)
  })

  it('path length shrinks after a revealDoor log opens its door', () => {
    const g = createGame(7)
    const log = g.logs.find((l) => l.effect === 'revealDoor' && l.doorId !== undefined)
    expect(log).toBeDefined()
    const door = g.doors.find((d) => d.id === log!.doorId)!
    const before = findPath(g, g.player.pos, g.stairs)
    const after = {
      ...g,
      tiles: g.tiles.map((row, y) => row.map((t, x) => (x === door.pos.x && y === door.pos.y ? { ...t, type: 'door' as const } : t))),
    }
    const afterPath = findPath(after, after.player.pos, after.stairs)
    if (before.length > 0) expect(afterPath.length).toBeLessThanOrEqual(before.length)
  })
})
