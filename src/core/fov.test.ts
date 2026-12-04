import { describe, it, expect } from 'vitest'
import { computeFov, applyFog } from './fov'
import { generateDungeon } from './dungeon'
import type { Tile } from './types'

function openRoom(w: number, h: number): Tile[][] {
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => ({
      type: x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 'wall' as const : 'floor' as const,
      visible: false,
      explored: false,
    }))
  )
}

describe('computeFov', () => {
  it('sees the player tile and adjacent floor', () => {
    const tiles = openRoom(9, 9)
    const vis = computeFov(tiles, { x: 4, y: 4 }, 5)
    expect(vis.has('4,4')).toBe(true)
    expect(vis.has('4,3')).toBe(true)
    expect(vis.has('3,4')).toBe(true)
  })

  it('does not see through walls', () => {
    const tiles = openRoom(9, 9)
    // wall column at x=6
    for (let y = 1; y < 8; y++) tiles[y][6].type = 'wall'
    const vis = computeFov(tiles, { x: 4, y: 4 }, 5)
    expect(vis.has('5,4')).toBe(true)
    expect(vis.has('6,4')).toBe(true) // wall itself visible
    expect(vis.has('7,4')).toBe(false) // beyond wall
  })

  it('respects radius', () => {
    const tiles = openRoom(20, 20)
    const vis = computeFov(tiles, { x: 10, y: 10 }, 3)
    expect(vis.has('10,13')).toBe(true)
    expect(vis.has('10,14')).toBe(false)
  })

  it('sees in a real generated dungeon', () => {
    const d = generateDungeon(42)
    const vis = computeFov(d.tiles, d.playerPos, 8)
    expect(vis.size).toBeGreaterThan(5)
    expect(vis.has(`${d.playerPos.x},${d.playerPos.y}`)).toBe(true)
  })
})

describe('applyFog', () => {
  it('marks visible tiles and accumulates explored', () => {
    const tiles = openRoom(9, 9)
    const out = applyFog(tiles, { x: 4, y: 4 }, 3)
    expect(out[4][4].visible).toBe(true)
    expect(out[4][4].explored).toBe(true)
    // far tile not visible but not explored either
    expect(out[1][1].visible).toBe(false)
    // second pass keeps explored
    const out2 = applyFog(out, { x: 4, y: 4 }, 1)
    expect(out2[4][4].explored).toBe(true)
  })
})
