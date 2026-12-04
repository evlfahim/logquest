import type { GameState, Tile, Vec2 } from './types'

function passable(tile: Tile | undefined): boolean {
  if (!tile) return false
  if (tile.type === 'wall') return false
  if (tile.type === 'hiddenDoor') return false
  return true
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const key = (x: number, y: number) => `${x},${y}`

function reconstruct(prev: Map<string, string | null>, to: Vec2): Vec2[] {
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

/** BFS shortest path from `from` to `to` over passable tiles. Returns [] if unreachable. */
export function findPath(state: GameState, from: Vec2, to: Vec2): Vec2[] {
  if (from.x === to.x && from.y === to.y) return [{ ...from }]
  const prev = new Map<string, string | null>()
  const queue: Vec2[] = [{ ...from }]
  prev.set(key(from.x, from.y), null)
  while (queue.length > 0) {
    const cur = queue.shift()!
    if (cur.x === to.x && cur.y === to.y) break
    for (const [dx, dy] of DIRS) {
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
  return reconstruct(prev, to)
}

/** A* shortest path with Manhattan heuristic. Same result length as BFS. */
export function findPathAStar(state: GameState, from: Vec2, to: Vec2): Vec2[] {
  if (from.x === to.x && from.y === to.y) return [{ ...from }]
  const h = (x: number, y: number) => Math.abs(x - to.x) + Math.abs(y - to.y)
  const open = new Map<string, { x: number; y: number; f: number; g: number }>()
  const gScore = new Map<string, number>()
  const startKey = key(from.x, from.y)
  gScore.set(startKey, 0)
  open.set(startKey, { x: from.x, y: from.y, f: h(from.x, from.y), g: 0 })
  const prev = new Map<string, string | null>()
  prev.set(startKey, null)
  while (open.size > 0) {
    let bestKey: string | null = null
    let bestF = Infinity
    for (const [k, node] of open) {
      if (node.f < bestF) { bestF = node.f; bestKey = k }
    }
    if (bestKey === null) break
    const cur = open.get(bestKey)!
    open.delete(bestKey)
    if (cur.x === to.x && cur.y === to.y) return reconstruct(prev, to)
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx
      const ny = cur.y + dy
      const k = key(nx, ny)
      const t = state.tiles[ny]?.[nx]
      if (!passable(t)) continue
      const g = cur.g + 1
      if (g < (gScore.get(k) ?? Infinity)) {
        gScore.set(k, g)
        prev.set(k, bestKey)
        open.set(k, { x: nx, y: ny, f: g + h(nx, ny), g })
      }
    }
  }
  return []
}

/** Shortest path from the player to the stairs (exit). */
export function getPathToExit(state: GameState): Vec2[] {
  return findPath(state, state.player.pos, state.stairs)
}
