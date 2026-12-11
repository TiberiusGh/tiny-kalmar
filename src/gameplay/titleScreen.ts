import { t } from '../i18n'
import { createCreditsButton } from './credits'
import { createElement } from './dom'

const OUTLINE = '#2b2a33'
const FADE_MS = 600

const TITLE_STYLES = `
html.intro .tp-gameplay > :not(.tp-author-links):not(.tp-dialog),
html.intro .outfit-toggle, html.intro .outfit-panel, html.intro .tp-online-pill, html.intro .tp-touch { visibility: hidden; }

.tp-title { position: fixed; inset: 0; z-index: 9; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; padding: 24px; box-sizing: border-box; text-align: center; color: #fffaf0; transition: opacity ${FADE_MS}ms ease;
  font-family: 'Lilita One', 'Trebuchet MS', system-ui, sans-serif; }
.tp-title.leaving { opacity: 0; pointer-events: none; }
.tp-title-name { margin: 0; line-height: 0.9; font-weight: 400; letter-spacing: 0.02em;
  text-shadow: 3px 3px 0 ${OUTLINE}, -3px 3px 0 ${OUTLINE}, 3px -3px 0 ${OUTLINE}, -3px -3px 0 ${OUTLINE}, 0 3px 0 ${OUTLINE}, 0 -3px 0 ${OUTLINE},
    3px 0 0 ${OUTLINE}, -3px 0 0 ${OUTLINE}, 0 9px 0 ${OUTLINE}; }
.tp-title-small { display: block; font-size: clamp(34px, min(8vw, 12svh), 64px); }
.tp-title-big { display: block; font-size: clamp(64px, min(17vw, 26svh), 150px); }
.tp-title-tagline { margin: 0; padding: 6px 16px; font: 700 clamp(14px, 3.6vw, 18px) 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif;
  color: ${OUTLINE}; background: #fffaf0; border: 3px solid ${OUTLINE}; border-radius: 999px; box-shadow: 0 3px 0 ${OUTLINE}; }
.tp-title-begin { margin-top: 8px; padding: 10px 40px 12px; font: 400 clamp(24px, 6vw, 32px) 'Lilita One', 'Trebuchet MS', system-ui, sans-serif;
  letter-spacing: 0.04em; color: ${OUTLINE}; background: #ffd23f; border: 3px solid ${OUTLINE}; border-radius: 16px; box-shadow: 0 5px 0 ${OUTLINE};
  cursor: pointer; -webkit-tap-highlight-color: transparent; animation: tp-title-bob 1.6s ease-in-out infinite; }
.tp-title-begin:hover { background: #ffdc66; }
.tp-title-begin:active { transform: translateY(4px); box-shadow: 0 1px 0 ${OUTLINE}; animation: none; }
@keyframes tp-title-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
`

function injectTitleStyles() {
  const style = document.createElement('style')
  style.textContent = TITLE_STYLES
  document.head.appendChild(style)
}

export function createTitleScreen(options: { isReturningPlayer: boolean; onBegin: () => void }) {
  injectTitleStyles()
  document.documentElement.classList.add('intro')
  const root = createElement('div', 'tp-title', document.body)
  const name = createElement('h1', 'tp-title-name', root)
  createElement('span', 'tp-title-small', name, 'Tiny')
  createElement('span', 'tp-title-big', name, 'Kalmar')
  createElement('p', 'tp-title-tagline', root, t('intro.tagline'))
  const beginButton = createElement('button', 'tp-title-begin', root, t(options.isReturningPlayer ? 'intro.continue' : 'intro.begin'))
  const credits = createCreditsButton(root)

  let hasBegun = false

  function begin() {
    if (hasBegun) return
    hasBegun = true
    window.removeEventListener('keydown', handleKeyDown)
    credits.remove()
    root.classList.add('leaving')
    window.setTimeout(() => root.remove(), FADE_MS)
    options.onBegin()
  }

  function isAnotherButtonFocused(event: KeyboardEvent) {
    return event.target instanceof HTMLButtonElement && event.target !== beginButton
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.code !== 'Enter' && event.code !== 'Space') return
    if (credits.isOpen() || isAnotherButtonFocused(event)) return
    event.preventDefault()
    begin()
  }

  function revealGame() {
    document.documentElement.classList.remove('intro')
  }

  beginButton.addEventListener('click', begin)
  window.addEventListener('keydown', handleKeyDown)

  return { revealGame }
}
