import { t } from '../i18n'
import { createElement } from './dom'

const OUTLINE = '#2b2a33'

interface Credit {
  usageKey: string
  work: string
  author: string
  url: string
  license: string
  licenseUrl: string
}

const CREDITS: Credit[] = [
  {
    usageKey: 'characters',
    work: 'Ultimate Modular Men & Women',
    author: 'Quaternius',
    url: 'https://quaternius.com',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    usageKey: 'animals',
    work: 'Farm Animals Pack',
    author: 'Quaternius',
    url: 'https://opengameart.org/content/lowpoly-animated-farm-animal-pack',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    usageKey: 'tiger',
    work: 'Running Tiger',
    author: 'Amil (francescolima74)',
    url: 'https://sketchfab.com/3d-models/running-tiger-fc2c7fd74dd04e39935803b884c77258',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    usageKey: 'cars',
    work: 'Car Kit',
    author: 'Kenney',
    url: 'https://kenney.nl/assets/car-kit',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    usageKey: 'map',
    work: 'OpenStreetMap',
    author: 'OpenStreetMap contributors',
    url: 'https://www.openstreetmap.org/copyright',
    license: 'ODbL 1.0',
    licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  },
  {
    usageKey: 'font',
    work: 'Lilita One',
    author: 'Juan Montoreano',
    url: 'https://fonts.google.com/specimen/Lilita+One',
    license: 'SIL OFL 1.1',
    licenseUrl: 'https://openfontlicense.org',
  },
  {
    usageKey: 'engine',
    work: 'three.js',
    author: 'three.js authors',
    url: 'https://threejs.org',
    license: 'MIT',
    licenseUrl: 'https://github.com/mrdoob/three.js/blob/dev/LICENSE',
  },
  {
    usageKey: 'collisions',
    work: 'three-mesh-bvh',
    author: 'Garrett Johnson',
    url: 'https://github.com/gkjohnson/three-mesh-bvh',
    license: 'MIT',
    licenseUrl: 'https://github.com/gkjohnson/three-mesh-bvh/blob/main/LICENSE',
  },
]

const CREDITS_STYLES = `
.tp-credits-open { padding: 6px 18px 7px; font: 700 clamp(13px, 3.4vw, 15px) 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; color: ${OUTLINE};
  background: #fffaf0; border: 3px solid ${OUTLINE}; border-radius: 999px; box-shadow: 0 3px 0 ${OUTLINE}; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.tp-credits-open:hover { background: #ffffff; }
.tp-credits-open:active { transform: translateY(2px); box-shadow: 0 1px 0 ${OUTLINE}; }
.tp-credits { position: fixed; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box;
  background: rgba(43, 42, 51, 0.45); }
.tp-credits[hidden] { display: none; }
.tp-credits-panel { width: min(520px, 100%); max-height: min(640px, calc(100dvh - 32px)); overflow-y: auto; box-sizing: border-box; padding: 20px 20px 16px;
  text-align: left; color: ${OUTLINE}; background: #fffaf0; border: 3px solid ${OUTLINE}; border-radius: 18px; box-shadow: 0 6px 0 ${OUTLINE};
  font: 15px/1.4 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; }
.tp-credits-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.tp-credits-title { margin: 0; font: 400 28px 'Lilita One', 'Trebuchet MS', system-ui, sans-serif; letter-spacing: 0.02em; }
.tp-credits-close { width: 36px; height: 36px; flex: none; font: 700 20px system-ui, sans-serif; color: ${OUTLINE}; background: #ffd23f;
  border: 3px solid ${OUTLINE}; border-radius: 10px; cursor: pointer; }
.tp-credits-intro { margin: 8px 0 12px; }
.tp-credits-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }
.tp-credits-item { padding: 10px 12px; background: #ffffff; border: 2px solid ${OUTLINE}; border-radius: 12px; }
.tp-credits-usage { display: block; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.7; }
.tp-credits-item a { color: #0d9488; font-weight: 700; }
`

function injectCreditsStyles() {
  const style = document.createElement('style')
  style.textContent = CREDITS_STYLES
  document.head.appendChild(style)
}

function link(parent: HTMLElement, text: string, url: string) {
  const anchor = createElement('a', '', parent, text) as HTMLAnchorElement
  anchor.href = url
  anchor.target = '_blank'
  anchor.rel = 'noopener noreferrer'
}

function addCreditItem(list: HTMLElement, credit: Credit) {
  const item = createElement('li', 'tp-credits-item', list)
  createElement('span', 'tp-credits-usage', item, t(`credits.usage.${credit.usageKey}`))
  link(item, credit.work, credit.url)
  item.append(` · ${credit.author} · ${t('credits.license')} `)
  link(item, credit.license, credit.licenseUrl)
}

function createCreditsDialog() {
  const overlay = createElement('div', 'tp-credits', document.body)
  overlay.hidden = true
  const panel = createElement('div', 'tp-credits-panel', overlay)
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-label', t('credits.title'))
  const header = createElement('div', 'tp-credits-header', panel)
  createElement('h2', 'tp-credits-title', header, t('credits.title'))
  const closeButton = createElement('button', 'tp-credits-close', header, '×')
  closeButton.setAttribute('aria-label', t('credits.close'))
  createElement('p', 'tp-credits-intro', panel, t('credits.intro'))
  const list = createElement('ul', 'tp-credits-list', panel)
  CREDITS.forEach((credit) => addCreditItem(list, credit))
  return { overlay, closeButton }
}

export function createCreditsButton(parent: HTMLElement) {
  injectCreditsStyles()
  const openButton = createElement('button', 'tp-credits-open', parent, t('credits.open'))
  const { overlay, closeButton } = createCreditsDialog()

  function open() {
    overlay.hidden = false
    closeButton.focus()
  }

  function close() {
    overlay.hidden = true
    openButton.focus()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (overlay.hidden || event.code !== 'Escape') return
    event.preventDefault()
    close()
  }

  openButton.addEventListener('click', open)
  closeButton.addEventListener('click', close)
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close()
  })
  window.addEventListener('keydown', handleKeyDown)

  return {
    isOpen: () => !overlay.hidden,
    remove() {
      window.removeEventListener('keydown', handleKeyDown)
      overlay.remove()
    },
  }
}
