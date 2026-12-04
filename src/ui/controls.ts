import type { Action } from '../core'

export interface Controls {
  root: HTMLElement
  setMessage(text: string): void
  setHud(text: string): void
  setStatus(text: string): void
}

export function buildControls(onAction: (a: Action) => void): Controls {
  const root = document.createElement('div')
  root.className = 'controls'

  const hud = document.createElement('div')
  hud.className = 'hud'
  const status = document.createElement('div')
  status.className = 'status'
  const message = document.createElement('div')
  message.className = 'message'

  const pad = document.createElement('div')
  pad.className = 'pad'
  const btn = (label: string, action: Action, cls = '') => {
    const b = document.createElement('button')
    b.textContent = label
    b.className = `pad-btn ${cls}`
    b.addEventListener('click', () => onAction(action))
    return b
  }
  pad.appendChild(btn('↑', { type: 'move', dx: 0, dy: -1 }))
  pad.appendChild(btn('←', { type: 'move', dx: -1, dy: 0 }))
  pad.appendChild(btn('↓', { type: 'move', dx: 0, dy: 1 }))
  pad.appendChild(btn('→', { type: 'move', dx: 1, dy: 0 }))

  const actions = document.createElement('div')
  actions.className = 'actions'
  actions.appendChild(btn('Wait', { type: 'wait' }))
  actions.appendChild(btn('Descend', { type: 'descend' }))
  actions.appendChild(btn('Restart', { type: 'restart' }))

  root.appendChild(hud)
  root.appendChild(message)
  root.appendChild(status)
  root.appendChild(pad)
  root.appendChild(actions)

  return {
    root,
    setHud: (t) => { hud.textContent = t },
    setMessage: (t) => { message.textContent = t },
    setStatus: (t) => { status.textContent = t },
  }
}

export function actionFromKey(key: string): Action | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return { type: 'move', dx: 0, dy: -1 }
    case 'ArrowDown': case 's': case 'S': return { type: 'move', dx: 0, dy: 1 }
    case 'ArrowLeft': case 'a': case 'A': return { type: 'move', dx: -1, dy: 0 }
    case 'ArrowRight': case 'd': case 'D': return { type: 'move', dx: 1, dy: 0 }
    case ' ': case '.': return { type: 'wait' }
    case 'Enter': case '>': return { type: 'descend' }
    case 'r': case 'R': return { type: 'restart' }
    default: return null
  }
}
