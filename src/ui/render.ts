import type { GameState, Tile } from '../core'

export const TILE_COLORS: Record<string, string> = {
  wall: '#2a2d3a',
  floor: '#3d4152',
  stairs: '#c9a227',
  door: '#8a5a2b',
  hiddenDoor: '#3d4152',
  hazard: '#7a2e2e',
}

export function tileColor(tile: Tile, visible: boolean, explored: boolean): string {
  if (!explored) return '#101218'
  const base = TILE_COLORS[tile.type] ?? '#3d4152'
  if (!visible) return dim(base)
  return base
}

function dim(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.floor(((n >> 16) & 0xff) * 0.45)
  const g = Math.floor(((n >> 8) & 0xff) * 0.45)
  const b = Math.floor((n & 0xff) * 0.45)
  return `rgb(${r},${g},${b})`
}

export function drawGame(canvas: HTMLCanvasElement, state: GameState): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = state
  const dpr = window.devicePixelRatio || 1
  const cssW = canvas.clientWidth || 640
  const cssH = canvas.clientHeight || 480
  canvas.width = Math.max(1, Math.floor(cssW * dpr))
  canvas.height = Math.max(1, Math.floor(cssH * dpr))
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#14161c'
  ctx.fillRect(0, 0, cssW, cssH)

  const tile = Math.max(4, Math.floor(Math.min(cssW / width, cssH / height)))
  const ox = Math.floor((cssW - tile * width) / 2)
  const oy = Math.floor((cssH - tile * height) / 2)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = state.tiles[y][x]
      ctx.fillStyle = tileColor(t, t.visible, t.explored)
      ctx.fillRect(ox + x * tile, oy + y * tile, tile - 1, tile - 1)
      if (t.type === 'hiddenDoor' && t.explored) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        ctx.fillRect(ox + x * tile + tile / 2 - 1, oy + y * tile + tile / 2 - 1, 2, 2)
      }
      if (t.type === 'stairs' && t.explored) {
        ctx.fillStyle = '#14161c'
        ctx.font = `${Math.floor(tile * 0.7)}px monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('>', ox + x * tile + tile / 2, oy + y * tile + tile / 2 + 1)
      }
    }
  }

  // logs
  for (const log of state.logs) {
    const t = state.tiles[log.pos.y]?.[log.pos.x]
    if (!t || !t.explored) continue
    ctx.fillStyle = log.read ? '#6b7a4a' : '#e0c060'
    const cx = ox + log.pos.x * tile + tile / 2
    const cy = oy + log.pos.y * tile + tile / 2
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(2, tile * 0.22), 0, Math.PI * 2)
    ctx.fill()
  }

  // player
  const p = state.player.pos
  const px = ox + p.x * tile + tile / 2
  const py = oy + p.y * tile + tile / 2
  ctx.fillStyle = '#f2f2f2'
  ctx.beginPath()
  ctx.arc(px, py, Math.max(3, tile * 0.32), 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#14161c'
  ctx.lineWidth = 1
  ctx.stroke()
}
