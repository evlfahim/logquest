import { createRng, int, pick } from './rng'
import type { Door, Log, Tile, TileType, Vec2 } from './types'

export interface DungeonOptions {
  width?: number
  height?: number
  roomCount?: number
  logCount?: number
  doorCount?: number
}

export interface Dungeon {
  width: number
  height: number
  tiles: Tile[][]
  rooms: { x: number; y: number; w: number; h: number }[]
  stairs: Vec2
  playerPos: Vec2
  logs: Log[]
  doors: Door[]
}

const LOG_TEXTS = [
  'A mossy log hums with old words: "The path bends where it must."',
  'Carved into the bark: "A hidden way opens for the curious."',
  'The log whispers: "Follow the rerouted trail."',
  'Ink-stained bark reads: "The door was never locked."',
  'A faded inscription: "The path remembers what you forget."',
]

function key(x: number, y: number): string {
  return `${x},${y}`
}

export function generateDungeon(seed: number, opts: DungeonOptions = {}): Dungeon {
  const width = opts.width ?? 40
  const height = opts.height ?? 28
  const roomCount = opts.roomCount ?? 9
  const logCount = opts.logCount ?? 7
  const doorCount = opts.doorCount ?? 5
  const rng = createRng(seed)

  const tiles: Tile[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ type: 'wall' as TileType, visible: false, explored: false }))
  )

  // Place non-overlapping rooms
  const rooms: { x: number; y: number; w: number; h: number }[] = []
  let attempts = 0
  while (rooms.length < roomCount && attempts < 300) {
    attempts++
    const w = int(rng, 4, 8)
    const h = int(rng, 3, 6)
    const x = int(rng, 1, width - w - 2)
    const y = int(rng, 1, height - h - 2)
    const overlap = rooms.some(
      (r) => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y
    )
    if (overlap) continue
    rooms.push({ x, y, w, h })
  }

  const center = (r: { x: number; y: number; w: number; h: number }): Vec2 => ({
    x: r.x + Math.floor(r.w / 2),
    y: r.y + Math.floor(r.h / 2),
  })

  // Carve rooms
  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        tiles[y][x].type = 'floor'
      }
    }
  }

  // Connect rooms with L-shaped corridors (chain through room order)
  const carveCorridor = (a: Vec2, b: Vec2) => {
    let { x, y } = a
    const horizontalFirst = rng() < 0.5
    const carve = (cx: number, cy: number) => {
      if (tiles[cy][cx].type === 'wall') tiles[cy][cx].type = 'floor'
    }
    const walkX = () => { while (x !== b.x) { x += Math.sign(b.x - x); carve(x, y) } }
    const walkY = () => { while (y !== b.y) { y += Math.sign(b.y - y); carve(x, y) } }
    if (horizontalFirst) { walkX(); walkY() } else { walkY(); walkX() }
  }
  for (let i = 1; i < rooms.length; i++) {
    carveCorridor(center(rooms[i - 1]), center(rooms[i]))
  }

  // Stairs in the last room, player in the first room
  const stairs = center(rooms[rooms.length - 1])
  const playerPos = center(rooms[0])
  tiles[stairs.y][stairs.x].type = 'stairs'

  // Collect floor tiles eligible for logs/doors, restricted to tiles reachable from the player
  const occupied = new Set<string>([key(playerPos.x, playerPos.y), key(stairs.x, stairs.y)])
  const reachable = new Set<string>()
  const queue: Vec2[] = [playerPos]
  reachable.add(key(playerPos.x, playerPos.y))
  while (queue.length) {
    const p = queue.shift()!
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
      const nx = p.x + dx, ny = p.y + dy
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const k = key(nx, ny)
      if (reachable.has(k)) continue
      const t = tiles[ny][nx].type
      if (t === 'wall') continue
      reachable.add(k)
      queue.push({ x: nx, y: ny })
    }
  }
  const floorTiles: Vec2[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x].type === 'floor' && !occupied.has(key(x, y)) && reachable.has(key(x, y))) {
        floorTiles.push({ x, y })
      }
    }
  }

  // Shuffle floor tiles deterministically
  for (let i = floorTiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[floorTiles[i], floorTiles[j]] = [floorTiles[j], floorTiles[i]]
  }

  // Place hidden doors on corridor/floor tiles
  const doors: Door[] = []
  const doorCountActual = Math.min(doorCount, Math.floor(floorTiles.length / 3))
  for (let i = 0; i < doorCountActual; i++) {
    const pos = floorTiles[i]
    occupied.add(key(pos.x, pos.y))
    tiles[pos.y][pos.x].type = 'hiddenDoor'
    doors.push({ id: i, pos: { ...pos }, hidden: true })
  }

  // Place logs on remaining floor tiles
  const logs: Log[] = []
  const logCountActual = Math.min(logCount, floorTiles.length - doorCountActual)
  for (let i = 0; i < logCountActual; i++) {
    const pos = floorTiles[doorCountActual + i]
    occupied.add(key(pos.x, pos.y))
    const effect = rng() < 0.5 ? 'revealDoor' : 'reroute'
    const doorId = effect === 'revealDoor' ? Math.floor(rng() * Math.max(1, doors.length)) : undefined
    logs.push({
      id: i,
      pos: { ...pos },
      read: false,
      effect,
      doorId: doorId !== undefined && doors[doorId] ? doorId : undefined,
      text: pick(rng, LOG_TEXTS),
    })
  }

  // Place hazard tiles on remaining floor tiles
  const hazardCount = Math.min(5, floorTiles.length - doorCountActual - logCountActual)
  for (let i = 0; i < hazardCount; i++) {
    const pos = floorTiles[doorCountActual + logCountActual + i]
    if (!pos) break
    tiles[pos.y][pos.x].type = 'hazard'
  }

  return { width, height, tiles, rooms, stairs, playerPos, logs, doors }
}
