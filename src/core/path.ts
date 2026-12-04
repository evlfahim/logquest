import type { GameState, Tile, Vec2 } from './types'

function passable(tile: Tile | undefined): boolean {
  if (!tile) return false
  if (tile.type === 'wall') return false
  if (tile.type === 'hiddenDoor') return false
  return true
}

/** BFS shortest path from `from` to `to` over passable tiles. Returns [] if unreachable. */
export function findPath(state: GameState, from: Vec2, to: Vec2): Vec2[] {
  if (from.x === to.x && from.y === to.y) return [{ ...from }]
  const key = (x: number, y: number) => `${x},${y}`
  const prev = new Map<string, string | null>()
  const queue: Vec2[] = [{ ...from }]
  prev.set(key(from.x, from.y), null)
  while (queue.length > 0) {
    const cur = queue.shift()!
    if (cur.x === to.x && cur.y === to.y) break
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cur.x + dx
      const ny = cur.y + dy
      const k = key(nx, ny)
      if (prev.has(k)) continue
      const t = state.tiles[ny]?.[nx]
      if (!passable(t)) continue
      prev.set(k, key(cur.x, cur.y))
      queue.push({ x: nx, y: ny })
    }
  }
  const targetKey = key(to.x, to.y)
  if (!prev.has(targetKey)) return []
  const path: Vec2[] = []
  let cur: string | null = targetKey
  while (cur) {
    const [x, y] = cur.split(',').map(Number)
    path.unshift({ x, y })
    cur = prev.get(cur) ?? null
  }
  return path
}
