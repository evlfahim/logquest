import type { Action } from '../core'

export interface Controls {
  root: HTMLElement
  setMessage(text: string): void
  setHud(text: string): void
  setStatus(text: string): void
  setRunCode(code: string): void
  setImportStatus(text: string): void
}

export function buildControls(onAction: (a: Action) => void, onImport?: (code: string) => void): Controls {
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
  const up = btn('↑', { type: 'move', dx: 0, dy: -1 }); up.classList.add('pad-up')
  const left = btn('←', { type: 'move', dx: -1, dy: 0 }); left.classList.add('pad-left')
  const down = btn('↓', { type: 'move', dx: 0, dy: 1 }); down.classList.add('pad-down')
  const right = btn('→', { type: 'move', dx: 1, dy: 0 }); right.classList.add('pad-right')
  pad.appendChild(up); pad.appendChild(left); pad.appendChild(down); pad.appendChild(right)

  const actions = document.createElement('div')
  actions.className = 'actions'
  actions.appendChild(btn('Wait', { type: 'wait' }))
  actions.appendChild(btn('Descend', { type: 'descend' }))
  actions.appendChild(btn('Restart', { type: 'restart' }))

  const share = document.createElement('div')
  share.className = 'share'
  const codeOut = document.createElement('input')
  codeOut.className = 'run-code'
  codeOut.readOnly = true
  codeOut.placeholder = 'run code'
  const copyBtn = document.createElement('button')
  copyBtn.textContent = 'Copy code'
  copyBtn.className = 'pad-btn'
  const importRow = document.createElement('div')
  importRow.className = 'import-row'
  const importInput = document.createElement('input')
  importInput.className = 'import-input'
  importInput.placeholder = 'paste run code'
  const importBtn = document.createElement('button')
  importBtn.textContent = 'Load'
  importBtn.className = 'pad-btn'
  const importStatus = document.createElement('div')
  importStatus.className = 'import-status'
  let copyTimer: ReturnType<typeof setTimeout> | undefined
  const flash = (text: string) => {
    copyBtn.textContent = text
    copyBtn.classList.add('copied')
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copyBtn.textContent = 'Copy code'
      copyBtn.classList.remove('copied')
    }, 1500)
  }
  const legacyCopy = (): boolean => {
    const prev = document.activeElement
    codeOut.focus()
    codeOut.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    if (prev instanceof HTMLElement) prev.focus()
    return ok
  }
  copyBtn.addEventListener('click', async () => {
    const text = codeOut.value
    if (!text) { flash('No code'); return }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text)
        flash('Copied!')
        return
      } catch { /* fall through to legacy */ }
    }
    flash(legacyCopy() ? 'Copied!' : 'Select & copy')
  })
  importBtn.addEventListener('click', () => {
    if (onImport && importInput.value.trim()) onImport(importInput.value.trim())
  })
  importInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && onImport && importInput.value.trim()) onImport(importInput.value.trim())
  })
  share.appendChild(codeOut)
  share.appendChild(copyBtn)
  importRow.appendChild(importInput)
  importRow.appendChild(importBtn)
  share.appendChild(importRow)
  share.appendChild(importStatus)

  root.appendChild(hud)
  root.appendChild(message)
  root.appendChild(status)
  root.appendChild(pad)
  root.appendChild(actions)
  root.appendChild(share)

  return {
    root,
    setHud: (t) => { hud.textContent = t },
    setMessage: (t) => { message.textContent = t },
    setStatus: (t) => { status.textContent = t },
    setRunCode: (c) => { codeOut.value = c },
    setImportStatus: (t) => { importStatus.textContent = t },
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
