import { createGame, step } from './game'
import type { Action, GameState } from './types'

/** Serialize a run state to a JSON string. */
export function serializeRun(state: GameState): string {
  return JSON.stringify(state)
}

/** Parse a serialized run state. Throws on malformed input. */
export function deserializeRun(json: string): GameState {
  const raw = JSON.parse(json) as GameState
  if (!raw || typeof raw !== 'object') throw new Error('Invalid run: not an object')
  if (typeof raw.seed !== 'number') throw new Error('Invalid run: missing seed')
  if (!Array.isArray(raw.tiles) || !Array.isArray(raw.logs) || !Array.isArray(raw.doors))
    throw new Error('Invalid run: missing tiles/logs/doors')
  if (!raw.player || typeof raw.player.pos !== 'object') throw new Error('Invalid run: missing player')
  if (!raw.stairs || typeof raw.stairs.x !== 'number') throw new Error('Invalid run: missing stairs')
  return raw
}

/** Encode a run state as a shareable base64url code. */
export function encodeRunCode(state: GameState): string {
  const json = serializeRun(state)
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Decode a shareable run code back into a GameState. */
export function decodeRunCode(code: string): GameState {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/')
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
  const json = decodeURIComponent(escape(atob(padded)))
  return deserializeRun(json)
}

/** Replay a sequence of actions from a seed, returning the final state. */
export function replayRun(seed: number | string, actions: Action[]): GameState {
  let state = createGame(seed)
  for (const a of actions) state = step(state, a)
  return state
}
