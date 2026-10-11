import { createElement } from './dom'

export interface EmoteChoice {
  icon: string
  caption?: string
  onChoose: () => void
}

const OUTLINE = '#2b2a33'
const SCREEN_EDGE_MARGIN = 8

const EMOTE_MENU_STYLES = `
.tp-emote-menu { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
.tp-emote-panel { position: absolute; left: 0; bottom: 112px; display: flex; flex-direction: column; align-items: center; gap: 8px;
  transform: translateX(calc(-50% + var(--edge-shift, 0px))); visibility: hidden; }
.tp-emote-menu.open .tp-emote-panel { visibility: visible; }
.tp-emote-row { display: flex; align-items: center; gap: 2px; padding: 5px 8px; background: #fffaf0; border: 3px solid ${OUTLINE};
  border-radius: 999px; box-shadow: 0 4px 0 ${OUTLINE}; pointer-events: auto; transform: translateY(12px) scale(0.6); opacity: 0;
  transition: transform 0.24s cubic-bezier(0.3, 1.5, 0.5, 1), opacity 0.15s; }
.tp-emote-row.gestures { gap: 6px; padding: 5px 6px; transition-delay: 0.05s; }
.tp-emote-menu.open .tp-emote-row { transform: translateY(0) scale(1); opacity: 1; }
.tp-emote-reaction { width: 44px; height: 44px; padding: 0; border: none; background: none; font: inherit; font-size: 28px; line-height: 1;
  cursor: pointer; -webkit-tap-highlight-color: transparent; transform-origin: 50% 80%; transform: scale(0.3); opacity: 0;
  transition: transform 0.2s cubic-bezier(0.3, 1.6, 0.5, 1), opacity 0.15s; transition-delay: calc(var(--index) * 30ms); }
.tp-emote-menu.open .tp-emote-reaction { transform: scale(1); opacity: 1; }
.tp-emote-menu.open .tp-emote-reaction:hover, .tp-emote-menu.open .tp-emote-reaction:focus-visible { transform: translateY(-8px) scale(1.4); transition-delay: 0s; outline: none; }
.tp-emote-menu.open .tp-emote-reaction:active { transform: translateY(-4px) scale(1.2); transition-delay: 0s; }
.tp-emote-gesture { display: flex; align-items: center; gap: 4px; padding: 5px 10px 5px 7px; font: inherit; font-size: 13px; font-weight: 700;
  color: ${OUTLINE}; background: #ffd23f; border: 2px solid ${OUTLINE}; border-radius: 999px; cursor: pointer; white-space: nowrap;
  -webkit-tap-highlight-color: transparent; transition: transform 0.15s cubic-bezier(0.3, 1.6, 0.5, 1); }
.tp-emote-gesture:hover, .tp-emote-gesture:focus-visible { transform: translateY(-2px) scale(1.06); outline: none; }
.tp-emote-gesture:active { transform: translateY(1px); }
.tp-emote-gesture-icon { font-size: 18px; line-height: 1; }
`

function injectEmoteMenuStyles() {
  const style = document.createElement('style')
  style.textContent = EMOTE_MENU_STYLES
  document.head.appendChild(style)
}

function edgeShift(screenX: number, panelWidth: number) {
  const halfWidth = panelWidth / 2
  const leftOverflow = SCREEN_EDGE_MARGIN - (screenX - halfWidth)
  if (leftOverflow > 0) return leftOverflow
  const rightOverflow = screenX + halfWidth - (window.innerWidth - SCREEN_EDGE_MARGIN)
  if (rightOverflow > 0) return -rightOverflow
  return 0
}

export function createEmoteMenu(parent: HTMLElement, choices: EmoteChoice[]) {
  injectEmoteMenuStyles()
  const menu = createElement('div', 'tp-emote-menu', parent)
  const panel = createElement('div', 'tp-emote-panel', menu)
  const reactionRow = createElement('div', 'tp-emote-row reactions', panel)
  const gestureRow = createElement('div', 'tp-emote-row gestures', panel)
  let isOpen = false

  function close() {
    isOpen = false
    menu.classList.remove('open')
  }

  function choiceButton(choice: EmoteChoice) {
    if (!choice.caption) return createElement('button', 'tp-emote-reaction', reactionRow, choice.icon)
    const button = createElement('button', 'tp-emote-gesture', gestureRow)
    createElement('span', 'tp-emote-gesture-icon', button, choice.icon)
    createElement('span', 'tp-emote-caption', button, choice.caption)
    return button
  }

  choices.forEach((choice, index) => {
    const button = choiceButton(choice)
    button.style.setProperty('--index', String(index))
    button.addEventListener('click', () => {
      choice.onChoose()
      close()
    })
  })

  function open() {
    isOpen = true
    menu.classList.add('open')
  }

  function moveTo(screenX: number, screenY: number) {
    menu.style.transform = `translate(${screenX}px, ${screenY}px)`
    panel.style.setProperty('--edge-shift', `${edgeShift(screenX, panel.offsetWidth)}px`)
  }

  return { open, close, moveTo, isOpen: () => isOpen }
}
