import { generateDungeon } from './dungeon'
import { applyFog } from './fov'
import { hashSeed } from './rng'
import type { Action, GameState, Tile, Vec2 } from './types'

export function createGame(seed: number | string): GameState {
  const numericSeed = typeof seed === 'string' ? hashSeed(seed) : seed
  const d = generateDungeon(numericSeed)
  const tiles = applyFog(d.tiles, d.playerPos)
  return {
    seed: numericSeed,
    width: d.width,
    height: d.height,
    tiles,
    player: { pos: { ...d.playerPos }, hp: 10, maxHp: 10, alive: true },
    logs: d.logs.map((l) => ({ ...l, pos: { ...l.pos } })),
    doors: d.doors.map((door) => ({ ...door, pos: { ...door.pos } })),
    stairs: { ...d.stairs },
    depth: 1,
    score: 0,
    steps: 0,
    status: 'playing',
    message: 'You enter the dungeon.',
  }
}

function tileAt(state: GameState, pos: Vec2): Tile | undefined {
  return state.tiles[pos.y]?.[pos.x]
}

function isPassable(tile: Tile | undefined): boolean {
  if (!tile) return false
  if (tile.type === 'wall') return false
  if (tile.type === 'hiddenDoor') return false // hidden until revealed (step 6)
  return true
}

export function step(state: GameState, action: Action): GameState {
  if (state.status !== 'playing') return { ...state }

  if (action.type === 'wait') {
    return { ...state, steps: state.steps + 1, message: 'You wait.' }
  }

  if (action.type === 'move') {
    const nx = state.player.pos.x + action.dx
    const ny = state.player.pos.y + action.dy
    const target = tileAt(state, { x: nx, y: ny })
    if (!isPassable(target)) {
      return { ...state, message: 'Blocked.' }
    }
    const newPlayer = { ...state.player, pos: { x: nx, y: ny } }
    const tiles = applyFog(state.tiles, newPlayer.pos)
    return {
      ...state,
      player: newPlayer,
      tiles,
      steps: state.steps + 1,
      message: '',
    }
  }

  if (action.type === 'descend') {
    const onStairs = state.player.pos.x === state.stairs.x && state.player.pos.y === state.stairs.y
    if (!onStairs) return { ...state, message: 'No stairs here.' }
    // Run loop (step 8) will handle depth/score; for now just report.
    return { ...state, message: 'Stairs reached.' }
  }

  return { ...state }
}

export function getState(state: GameState): GameState {
  return { ...state }
}
