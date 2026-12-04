import { generateDungeon } from './dungeon'
import { applyFog } from './fov'
import { findPath } from './path'
import { hashSeed } from './rng'
import type { Action, GameState, Tile, Vec2 } from './types'

export const MAX_DEPTH = 5

function buildState(seed: number, depth: number, score: number, steps: number, logsRead: number, damageTaken: number, hp: number): GameState {
  const d = generateDungeon(seed + depth * 7919)
  const tiles = applyFog(d.tiles, d.playerPos)
  return {
    seed,
    width: d.width,
    height: d.height,
    tiles,
    player: { pos: { ...d.playerPos }, hp, maxHp: 10, alive: true },
    logs: d.logs.map((l) => ({ ...l, pos: { ...l.pos } })),
    doors: d.doors.map((door) => ({ ...door, pos: { ...door.pos } })),
    stairs: { ...d.stairs },
    depth,
    score,
    steps,
    status: 'playing',
    logsRead,
    damageTaken,
    message: `You enter the dungeon (depth ${depth}).`,
  }
}

export function createGame(seed: number | string): GameState {
  const numericSeed = typeof seed === 'string' ? hashSeed(seed) : seed
  return buildState(numericSeed, 1, 0, 0, 0, 0, 10)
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
    const path = findPath({ ...state, logs }, state.player.pos, state.stairs)
    message = `You read the log: "${log.text}" The path reroutes (${path.length} steps to the stairs).`
  }
  return { ...state, logs, doors, tiles, logsRead: state.logsRead + 1, message }
}

function applyHazard(state: GameState): GameState {
  const t = tileAt(state, state.player.pos)
  if (t && t.type === 'hazard') {
    const dmg = 2
    const hp = Math.max(0, state.player.hp - dmg)
    const alive = hp > 0
    return {
      ...state,
      player: { ...state.player, hp, alive },
      damageTaken: state.damageTaken + dmg,
      status: alive ? 'playing' : 'dead',
      message: alive ? `A hazard sears you for ${dmg} damage!` : 'You succumb to the hazard.',
    }
  }
  return state
}

export function step(state: GameState, action: Action): GameState {
  if (action.type === 'restart') {
    return createGame(state.seed)
  }
  if (state.status !== 'playing') return { ...state }

  if (action.type === 'wait') {
    let next: GameState = { ...state, steps: state.steps + 1, message: 'You wait.' }
    const log = logAt(next, next.player.pos)
    if (log) next = applyLogEffect(next, log.id)
    next = applyHazard(next)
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
    next = applyHazard(next)
    return next
  }

  if (action.type === 'descend') {
    const onStairs = state.player.pos.x === state.stairs.x && state.player.pos.y === state.stairs.y
    if (!onStairs) return { ...state, message: 'No stairs here.' }
    const score = state.score + 100 * state.depth + state.logsRead * 10
    if (state.depth >= MAX_DEPTH) {
      return {
        ...state,
        score,
        status: 'won',
        message: `You descend to depth ${state.depth + 1}... but the final stairs open the way out! You win!`,
      }
    }
    const next = buildState(state.seed, state.depth + 1, score, state.steps, state.logsRead, state.damageTaken, state.player.hp)
    return { ...next, message: `You descend to depth ${next.depth}. Score: ${score}.` }
  }

  return { ...state }
}

export function getState(state: GameState): GameState {
  return { ...state }
}
