# LogQuest

> A browser roguelike where every log you find is a clue: reading it reveals hidden doors and rewrites the path ahead of you.

Task: LogQuest: browser roguelike where logs reveal hidden doors and reroute the path; better than generic roguelikes by making logs the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic roguelikes that treat logs/items as decoration instead of a mechanic
- Engine-heavy samples (e.g. ActionRoguelike) that need a full engine and do not expose a reusable core
- Demo-only repos (e.g. sol-prog/roguelike, AndyStobirski/RogueLike) with no playable loop, tests, or plugin boundary
- Python/Arcade demos that are hard to embed in a browser

## Features
- Procedural dungeon generation with seeded runs
- Turn-based movement with FOV and fog of war
- Logs as first-class tiles: stepping on or reading one reveals a hidden door or reroutes the shortest path
- Path rerouting: BFS/A* path to the exit recalculates when logs are read
- Roguelike run loop: stairs down, score, death, restart
- Seeded replay and shareable run codes
- Keyboard and on-screen controls, responsive canvas rendering
- Pure-TypeScript core with zero DOM dependencies, fully unit-tested
- Export/import run state as JSON

## Stack
TypeScript + Vite + Vitest, plain HTML/Canvas UI, no paid services

## Becoming a plugin
Core logic lives in src/core as a pure, DOM-free module (createGame(seed), step(action), getState()); the Canvas UI in src/ui is a thin shell. It can be wrapped as an npm package, an embedded browser game, or a browser extension/VS Code-style plugin by importing the core and rendering its state.

## Steps
- [x] 1. Scaffold Vite + TypeScript project and add Vitest; run `npm test` to confirm the harness passes
- [x] 2. Define core types (GameState, Tile, Log, Door, Player) and a seeded RNG in src/core
- [x] 3. Implement seeded dungeon generation (rooms, corridors, stairs) with unit tests for determinism
- [x] 4. Implement FOV/fog-of-war and unit tests for visibility
- [x] 5. Implement turn-based movement and collision with tests
- [x] 6. Implement logs: reading a log reveals a hidden door or reroutes the path; unit-test both outcomes
- [x] 7. Implement BFS/A* path-to-exit and reroute-on-log-read with tests
- [x] 8. Implement run loop: descend stairs, score, death, restart with tests
- [x] 9. Add Canvas UI shell (src/ui) rendering core state; wire keyboard and on-screen controls
- [x] 10. Add seeded replay/shareable run code and JSON export/import with tests
- [x] 11. Add responsive layout and basic styling; verify in browser
- [x] 12. Write README with how to run locally (`npm install && npm run dev`), how to test, and how to wrap the core as a plugin
- [x] 13. Guard the global keyboard handler so mapped keys are ignored while focus is in the run-code input (and stop Enter/Space from double-firing).
- [x] 14. Fix the README core-API list to match actual exports (createRng, not mulberry32) and clarify encode/decode/replayRun usage.
- [x] 15. Add a clipboard fallback and user feedback for the copy button when navigator.clipboard is unavailable.
- [x] 16. Increase log/hazard/stair density or tune placement and add a reachability/encounter test so logs are reliably encountered in normal play.
