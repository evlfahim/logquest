import { generateDungeon } from './dungeon'
import { applyFog } from './fov'
import { findPath } from './path'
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
  if (tile.type === 'hiddenDoor') return false
  return true
}

function logAt(state: GameState, pos: Vec2) {
  return state.logs.find((l) => !l.read && l.pos.x === pos.x && l.pos.y === pos.y)
}

/** Apply the effect of a freshly-read log. Returns a new state (tiles/logs/doors updated). */
function applyLogEffect(state: GameState, logId: number): GameState {
  const log = state.logs.find((l) => l.id === logId)
  if (!log) return state
  const logs = state.logs.map((l) => (l.id === logId ? { ...l, read: true } : l))
  let doors = state.doors
  let tiles = state.tiles
  let message = ''
  if (log.effect === 'revealDoor' && log.doorId !== undefined) {
    const door = state.doors.find((d) => d.id === log.doorId)
    if (door && door.hidden) {
      doors = state.doors.map((d) => (d.id === door.id ? { ...d, hidden: false } : d))
      tiles = state.tiles.map((row, y) =>
        row.map((t, x) =>
          x === door.pos.x && y === door.pos.y && t.type === 'hiddenDoor'
            ? { ...t, type: 'door' as const }
            : t
        )
      )
      message = `You read the log: "${log.text}" A hidden door opens!`
    } else {
      message = `You read the log: "${log.text}"`
    }
  } else {
    // reroute: recompute path to stairs; the path is derived from the grid, so
    // reading the log re-evaluates it and reports the new length.
    const path = findPath({ ...state, logs }, state.player.pos, state.stairs)
    message = `You read the log: "${log.text}" The path reroutes (${path.length} steps to the stairs).`
  }
  return { ...state, logs, doors, tiles, message }
}

export function step(state: GameState, action: Action): GameState {
  if (state.status !== 'playing') return { ...state }

  if (action.type === 'wait') {
    let next: GameState = { ...state, steps: state.steps + 1, message: 'You wait.' }
    const log = logAt(next, next.player.pos)
    if (log) next = applyLogEffect(next, log.id)
    return next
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
    let next: GameState = {
      ...state,
      player: newPlayer,
      tiles,
      steps: state.steps + 1,
      message: '',
    }
    const log = logAt(next, newPlayer.pos)
    if (log) next = applyLogEffect(next, log.id)
    return next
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
