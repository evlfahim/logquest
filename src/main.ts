import './style.css'
import { createGame, step, getState, encodeRunCode, decodeRunCode } from './core'
import type { GameState } from './core'
import { drawGame } from './ui/render'
import { buildControls, actionFromKey } from './ui/controls'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('#app not found')

app.innerHTML = `
  <header class="topbar"><h1>LogQuest</h1></header>
  <main class="layout">
    <div class="canvas-wrap"><canvas id="game"></canvas></div>
    <aside id="controls"></aside>
  </main>
`

const canvas = document.getElementById('game') as HTMLCanvasElement
const controlsHost = document.getElementById('controls')!

const seed = new URLSearchParams(location.search).get('seed') ?? 'logquest'
let state: GameState = createGame(seed)

const controls = buildControls((action) => {
  state = step(state, action)
  render()
}, (code) => {
  try {
    state = decodeRunCode(code)
    controls.setImportStatus('Run loaded.')
    render()
  } catch {
    controls.setImportStatus('Invalid run code.')
  }
})
controlsHost.appendChild(controls.root)

function hudText(s: GameState): string {
  return `Depth ${s.depth} · HP ${s.player.hp}/${s.player.maxHp} · Score ${s.score} · Logs ${s.logsRead} · Steps ${s.steps}`
}

function render(): void {
  const s = getState(state)
  drawGame(canvas, s)
  controls.setHud(hudText(s))
  controls.setMessage(s.message)
  controls.setStatus(s.status === 'playing' ? '' : s.status === 'won' ? 'You win! Press R to restart.' : 'You died. Press R to restart.')
  controls.setRunCode(encodeRunCode(s))
}

function isEditableTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false
  if (t.isContentEditable) return true
  const tag = t.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null
  if (isEditableTarget(target)) return // let inputs handle their own keys
  // Let focused buttons handle Space/Enter (they fire click) to avoid double-firing
  if (target instanceof HTMLElement && target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return
  const action = actionFromKey(e.key)
  if (!action) return
  e.preventDefault()
  state = step(state, action)
  render()
})

window.addEventListener('resize', render)
render()
