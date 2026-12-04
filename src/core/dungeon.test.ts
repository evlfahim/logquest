import { describe, it, expect } from 'vitest'
import { generateDungeon } from './dungeon'

describe('generateDungeon', () => {
  it('is deterministic for the same seed', () => {
    const a = generateDungeon(42)
    const b = generateDungeon(42)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  it('differs for different seeds', () => {
    const a = generateDungeon(1)
    const b = generateDungeon(2)
    expect(JSON.stringify(a.tiles)).not.toBe(JSON.stringify(b.tiles))
  })

  it('produces a stairs tile and a player position on floor', () => {
    const d = generateDungeon(7)
    expect(d.tiles[d.stairs.y][d.stairs.x].type).toBe('stairs')
    expect(d.tiles[d.playerPos.y][d.playerPos.x].type).not.toBe('wall')
  })

  it('places logs and doors on non-wall tiles', () => {
    const d = generateDungeon(99)
    for (const log of d.logs) {
      expect(d.tiles[log.pos.y][log.pos.x].type).not.toBe('wall')
    }
    for (const door of d.doors) {
      expect(d.tiles[door.pos.y][door.pos.x].type).toBe('hiddenDoor')
    }
  })

  it('places at least one room and connects stairs reachable via floor', () => {
    const d = generateDungeon(1234)
    expect(d.rooms.length).toBeGreaterThan(0)
    // BFS from player to stairs over non-wall tiles (hidden doors count as passable for reachability check)
    const seen = new Set<string>()
    const queue = [d.playerPos]
    seen.add(`${d.playerPos.x},${d.playerPos.y}`)
    let found = false
    while (queue.length) {
      const p = queue.shift()!
      if (p.x === d.stairs.x && p.y === d.stairs.y) { found = true; break }
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
        const nx = p.x + dx, ny = p.y + dy
        if (nx < 0 || ny < 0 || nx >= d.width || ny >= d.height) continue
        const k = `${nx},${ny}`
        if (seen.has(k)) continue
        const t = d.tiles[ny][nx].type
        if (t === 'wall') continue
        seen.add(k)
        queue.push({ x: nx, y: ny })
      }
    }
    expect(found).toBe(true)
  })
})

describe('log encounters', () => {
  it('places logs on tiles reachable from the player', () => {
    for (const seed of [1, 7, 42, 99, 1234, 2024]) {
      const d = generateDungeon(seed)
      const seen = new Set<string>()
      const q = [d.playerPos]
      seen.add(`${d.playerPos.x},${d.playerPos.y}`)
      while (q.length) {
        const p = q.shift()!
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
          const nx = p.x + dx, ny = p.y + dy
          if (nx < 0 || ny < 0 || nx >= d.width || ny >= d.height) continue
          const k = `${nx},${ny}`
          if (seen.has(k)) continue
          const t = d.tiles[ny][nx].type
          if (t === 'wall') continue
          seen.add(k); q.push({ x: nx, y: ny })
        }
      }
      expect(d.logs.length).toBeGreaterThanOrEqual(5)
      for (const log of d.logs) {
        expect(seen.has(`${log.pos.x},${log.pos.y}`)).toBe(true)
      }
    }
  })

  it('encounters at least one log in a random walk for many seeds', () => {
    let encountered = 0
    const total = 20
    for (let seed = 1; seed <= total; seed++) {
      const d = generateDungeon(seed)
      // BFS distance from player to each log; a walk of 60 steps should reach a log if one is within ~30 tiles
      const seen = new Set<string>([`${d.playerPos.x},${d.playerPos.y}`])
      const q: { x: number; y: number; d: number }[] = [{ ...d.playerPos, d: 0 }]
      let minDist = Infinity
      while (q.length) {
        const p = q.shift()!
        for (const log of d.logs) {
          if (log.pos.x === p.x && log.pos.y === p.y) minDist = Math.min(minDist, p.d)
        }
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
          const nx = p.x + dx, ny = p.y + dy
          if (nx < 0 || ny < 0 || nx >= d.width || ny >= d.height) continue
          const k = `${nx},${ny}`
          if (seen.has(k)) continue
          const t = d.tiles[ny][nx].type
          if (t === 'wall') continue
          seen.add(k); q.push({ x: nx, y: ny, d: p.d + 1 })
        }
      }
      if (minDist <= 40) encountered++
    }
    expect(encountered).toBeGreaterThanOrEqual(total - 2)
  })
})
