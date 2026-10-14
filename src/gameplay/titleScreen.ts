import type { PerspectiveCamera } from 'three'
import { t } from '../i18n'
import { createElement } from './dom'
import { createTitleModel } from './titleModel'

const FADE_MS = 600

const TITLE_STYLES = `
html.intro .tp-gameplay > :not(.tp-breadcrumb):not(.tp-dialog),
html.intro .outfit-toggle, html.intro .outfit-panel, html.intro .tp-online-pill, html.intro .tp-touch { visibility: hidden; }

.tp-title { position: fixed; inset: 0; z-index: 9; transition: opacity ${FADE_MS}ms ease; }
.tp-title.leaving { pointer-events: none; }
.tp-title-name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.tp-title-begin { position: absolute; padding: 0; border: 0; background: transparent; color: transparent; cursor: pointer;
  -webkit-tap-highlight-color: transparent; }
`

function injectTitleStyles() {
  const style = document.createElement('style')
  style.textContent = TITLE_STYLES
  document.head.appendChild(style)
}

export function createTitleScreen(options: { camera: PerspectiveCamera; isReturningPlayer: boolean; onBegin: () => void }) {
  injectTitleStyles()
  document.documentElement.classList.add('intro')
  const buttonLabel = t(options.isReturningPlayer ? 'intro.continue' : 'intro.begin')
  const model = createTitleModel({ camera: options.camera, buttonLabel })
  const root = createElement('div', 'tp-title', document.body)
  createElement('h1', 'tp-title-name', root, 'Kalmar')
  const beginButton = createElement('button', 'tp-title-begin', root, buttonLabel)

  let hasBegun = false

  function begin() {
    if (hasBegun) return
    hasBegun = true
    window.removeEventListener('keydown', handleKeyDown)
    root.classList.add('leaving')
    window.setTimeout(() => root.remove(), FADE_MS)
    model.playOut()
    options.onBegin()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.code !== 'Enter' && event.code !== 'Space') return
    event.preventDefault()
    begin()
  }

  function placeHitArea() {
    const rect = model.buttonScreenRect()
    Object.assign(beginButton.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` })
  }

  function update(deltaSeconds: number) {
    model.update(deltaSeconds)
    if (!hasBegun) placeHitArea()
  }

  function revealGame() {
    document.documentElement.classList.remove('intro')
  }

  beginButton.addEventListener('click', begin)
  window.addEventListener('keydown', handleKeyDown)

  return { update, revealGame }
}
