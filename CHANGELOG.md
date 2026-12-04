# Changelog

## 0.1.0

First playable release.

- Procedural dungeon generation with seeded runs
- Turn-based movement with FOV and fog of war
- Logs as first-class tiles: reading one reveals a hidden door or reroutes the shortest path
- BFS/A* path-to-exit with reroute-on-log-read
- Run loop: stairs down, score, death, restart (win at depth 5)
- Seeded replay and shareable run codes (base64url)
- Keyboard and on-screen controls, responsive canvas rendering
- Pure-TypeScript DOM-free core with unit tests
- JSON export/import of run state
