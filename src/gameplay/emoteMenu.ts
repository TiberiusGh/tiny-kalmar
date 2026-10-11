import { createElement } from './dom'

export interface EmoteChoice {
  icon: string
  caption?: string
  onChoose: () => void
}

const OUTLINE = '#2b2a33'
const MENU_RADIUS_PIXELS = 96
const COMPACT_MENU_RADIUS_PIXELS = 82
const COMPACT_SCREEN_WIDTH = 520

const EMOTE_MENU_STYLES = `
.tp-emote-menu { position: absolute; left: 0; top: 0; width: 0; height: 0; display: none; }
.tp-emote-menu.open { display: block; }
.tp-emote-choice { position: absolute; left: -28px; top: -28px; width: 56px; height: 56px; padding: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; font: inherit; font-size: 24px; line-height: 1; color: ${OUTLINE}; background: #fffaf0;
  border: 3px solid ${OUTLINE}; border-radius: 50%; box-shadow: 0 4px 0 ${OUTLINE}; cursor: pointer; pointer-events: auto;
  -webkit-tap-highlight-color: transparent; transform: translate(0, 0) scale(0.2); opacity: 0;
  transition: transform 0.22s cubic-bezier(0.3, 1.5, 0.5, 1), opacity 0.15s; }
.tp-emote-menu.open .tp-emote-choice { transform: translate(var(--offset-x), var(--offset-y)) scale(1); opacity: 1; }
.tp-emote-choice:active { transform: translate(var(--offset-x), calc(var(--offset-y) + 3px)) scale(1); box-shadow: 0 1px 0 ${OUTLINE}; }
.tp-emote-choice.gesture { background: #ffd23f; }
.tp-emote-caption { margin-top: 2px; font-size: 10px; }
`

function injectEmoteMenuStyles() {
  const style = document.createElement('style')
  style.textContent = EMOTE_MENU_STYLES
  document.head.appendChild(style)
}

function menuRadius() {
  return window.innerWidth < COMPACT_SCREEN_WIDTH ? COMPACT_MENU_RADIUS_PIXELS : MENU_RADIUS_PIXELS
}

function placeChoice(button: HTMLElement, index: number, count: number) {
  const angle = -Math.PI / 2 + (index / count) * Math.PI * 2
  const radius = menuRadius()
  button.style.setProperty('--offset-x', `${Math.cos(angle) * radius}px`)
  button.style.setProperty('--offset-y', `${Math.sin(angle) * radius}px`)
}

export function createEmoteMenu(parent: HTMLElement, choices: EmoteChoice[]) {
  injectEmoteMenuStyles()
  const menu = createElement('div', 'tp-emote-menu', parent)
  let isOpen = false

  function close() {
    isOpen = false
    menu.classList.remove('open')
  }

  choices.forEach((choice, index) => {
    const button = createElement('button', 'tp-emote-choice', menu, choice.icon)
    if (choice.caption) {
      button.classList.add('gesture')
      createElement('span', 'tp-emote-caption', button, choice.caption)
    }
    placeChoice(button, index, choices.length)
    button.addEventListener('click', () => {
      choice.onChoose()
      close()
    })
  })

  function open() {
    choices.forEach((_choice, index) => placeChoice(menu.children[index] as HTMLElement, index, choices.length))
    isOpen = true
    menu.classList.add('open')
  }

  function moveTo(screenX: number, screenY: number) {
    menu.style.transform = `translate(${screenX}px, ${screenY}px)`
  }

  return { open, close, moveTo, isOpen: () => isOpen }
}
