export interface Vec2 { x: number; y: number }

export type TileType = 'wall' | 'floor' | 'stairs' | 'door' | 'hiddenDoor' | 'hazard'

export interface Tile {
  type: TileType
  /** true if currently visible to the player (FOV) */
  visible: boolean
  /** true if seen at least once (fog of war) */
  explored: boolean
}

export interface Log {
  id: number
  pos: Vec2
  read: boolean
  /** what reading this log does */
  effect: 'revealDoor' | 'reroute'
  /** door id revealed when effect is revealDoor */
  doorId?: number
  /** short flavor text shown when read */
  text: string
}

export interface Door {
  id: number
  pos: Vec2
  /** hidden doors are not passable until revealed */
  hidden: boolean
}

export interface Player {
  pos: Vec2
  hp: number
  maxHp: number
  alive: boolean
}

export interface GameState {
  seed: number
  width: number
  height: number
  tiles: Tile[][]
  player: Player
  logs: Log[]
  doors: Door[]
  stairs: Vec2
  depth: number
  score: number
  steps: number
  status: 'playing' | 'dead' | 'won'
  /** number of logs read this run */
  logsRead: number
  /** total damage taken this run */
  damageTaken: number
  /** last event message for UI display */
  message: string
}

export type Action =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'wait' }
  | { type: 'descend' }
  | { type: 'restart' }

export interface GameApi {
  createGame(seed: number | string): GameState
  step(state: GameState, action: Action): GameState
  getState(state: GameState): GameState
}
