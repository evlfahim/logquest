import type { Tile, Vec2 } from './types'

export const FOV_RADIUS = 8

function lineOfSight(tiles: Tile[][], x0: number, y0: number, x1: number, y1: number): boolean {
  // Bresenham; walls block beyond themselves
  let dx = Math.abs(x1 - x0)
  let dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy
  let x = x0
  let y = y0
  while (!(x === x1 && y === y1)) {
    const e2 = 2 * err
    if (e2 > -dy) { err -= dy; x += sx }
    if (e2 < dx) { err += dx; y += sy }
    if (x === x1 && y === y1) break
    const t = tiles[y]?.[x]
    if (t && t.type === 'wall') return false
  }
  return true
}

/** Compute visible tiles from player position; returns a Set of "x,y" keys. */
export function computeFov(tiles: Tile[][], player: Vec2, radius: number = FOV_RADIUS): Set<string> {
  const h = tiles.length
  const w = tiles[0]?.length ?? 0
  const visible = new Set<string>()
  for (let y = Math.max(0, player.y - radius); y <= Math.min(h - 1, player.y + radius); y++) {
    for (let x = Math.max(0, player.x - radius); x <= Math.min(w - 1, player.x + radius); x++) {
      const d = Math.abs(x - player.x) + Math.abs(y - player.y)
      if (d > radius) continue
      if (x === player.x && y === player.y) { visible.add(`${x},${y}`); continue }
      if (lineOfSight(tiles, player.x, player.y, x, y)) visible.add(`${x},${y}`)
    }
  }
  return visible
}

/** Apply FOV + fog of war to a copy of the tiles grid. */
export function applyFog(tiles: Tile[][], player: Vec2, radius: number = FOV_RADIUS): Tile[][] {
  const visible = computeFov(tiles, player, radius)
  return tiles.map((row, y) =>
    row.map((tile, x) => {
      const isVisible = visible.has(`${x},${y}`)
      return { ...tile, visible: isVisible, explored: tile.explored || isVisible }
    })
  )
}
