# LogQuest

A browser roguelike where every log you find is a clue: reading it reveals hidden doors and rewrites the path ahead of you.

> No screenshots yet — the UI is a Canvas shell; run `npm run dev` to play.

## Why LogQuest is different

| | Generic roguelikes | Engine-heavy samples (e.g. ActionRoguelike) | Demo-only repos | **LogQuest** |
|---|---|---|---|---|
| Logs as a mechanic | Decoration | Decoration | Decoration | **First-class tiles that reveal doors / reroute the path** |
| Engine required | None | Full engine | None | **Zero-dependency pure TS core** |
| Playable loop | Yes | Yes | Often missing | **Stairs, score, death, restart, depth 5 win** |
| Seeded replay | Rare | Rare | Rare | **Built-in seeded runs + shareable run codes** |
| Plugin boundary | No | No | No | **`src/core` is DOM-free and importable** |

## Features

- Procedural dungeon generation with seeded runs
- Turn-based movement with FOV and fog of war
- Logs as first-class tiles: stepping on or reading one reveals a hidden door or reroutes the shortest path
- Path rerouting: BFS/A* path to the exit recalculates when logs are read
- Roguelike run loop: stairs down, score, death, restart
- Seeded replay and shareable run codes (base64url)
- Keyboard and on-screen controls, responsive canvas rendering
- Pure-TypeScript core with zero DOM dependencies, fully unit-tested
- JSON export/import of run state

## Install and run

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`). Pass `?seed=<string>` in the URL to start a specific run.

## How to play

- Move with **arrow keys / WASD** (or the on-screen D-pad).
- **Space** to wait, **Enter** to descend, **R** to restart.
- Logs are first-class tiles: stepping on or reading one reveals a hidden door or reroutes the shortest path to the exit.
- Descend the stairs to reach depth 5 and win. Hazard tiles deal damage; at 0 HP the run ends.
- Use the **run code** field to copy your run and share it, or paste one to load it.

## Tests

```bash
npm test        # Vitest suite (pure core, no DOM needed)
npm run build   # type-check (tsc) + production build
```

## Project layout

- `src/core/` — pure, DOM-free TypeScript game logic
- `src/ui/` — thin Canvas shell (renderer + on-screen controls)
- `src/main.ts` — wires the core to the UI

## Core API (plugin boundary)

The core is a pure module with zero DOM dependencies. Import it anywhere:

```ts
import { createGame, step, getState, encodeRunCode, decodeRunCode, replayRun } from './src/core'

let state = createGame('my-seed')          // seeded run
state = step(state, { type: 'move', dx: 0, dy: -1 })
state = step(state, { type: 'wait' })
const code = encodeRunCode(state)          // shareable run code (base64url)
const restored = decodeRunCode(code)       // load it back into a GameState
const final = replayRun('my-seed', [{ type: 'move', dx: 0, dy: -1 }, { type: 'wait' }])
```

Key exports:

- `createGame(seed)` / `step(state, action)` / `getState(state)` — the game loop (`seed` is a string or number)
- `serializeRun(state)` / `deserializeRun(json)` — JSON export/import
- `encodeRunCode(state)` / `decodeRunCode(code)` — URL-safe shareable run codes (base64url)
- `replayRun(seed, actions)` — deterministic replay of an `Action[]` from a seed
- `findPath(state, from, to)` / `findPathAStar(state, from, to)` / `getPathToExit(state)` — BFS/A* path-to-exit
- `generateDungeon(seed, opts?)` — seeded dungeon generation
- `computeFov(tiles, player, radius?)` / `applyFog(tiles, player, radius?)` — FOV and fog of war
- `createRng(seed)` / `hashSeed(str)` / `int(rng, min, max)` / `pick(rng, arr)` — seeded RNG helpers

## Wrapping the core as a plugin

The core has no DOM or browser globals beyond `btoa`/`atob` in the replay helpers (which you can polyfill or avoid by using `serializeRun`/`deserializeRun`). To wrap it:

1. **npm package** — publish `src/core` as a library (e.g. via `tsup`/`tsc` with `"main"`/`"module"` pointing at the built output). Consumers `import { createGame, step } from 'logquest-core'`.
2. **Embedded browser game** — drop the Canvas UI (`src/ui` + `src/main.ts`) into any page; it renders core state and handles input.
3. **Browser extension / VS Code-style plugin** — import the core in the extension host, render `state.tiles`/`state.player`/`state.logs` into your own view, and forward key events as `step(state, { type: 'move', dx, dy })`.

Because state is plain JSON (see `GameState` in `src/core/types.ts`), any renderer can consume it and any host can persist or sync it.

## Seeded runs

Pass `?seed=<string>` in the URL to start a specific run. The same seed always produces the same dungeon and path.
