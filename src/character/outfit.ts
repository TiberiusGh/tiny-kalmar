import { t, tArray } from '../i18n'

export interface Outfit {
  skinColor: string
  hairColor: string
  hairStyle: number
  shirtColor: string
  pantsColor: string
  shoeColor: string
  hatStyle: number
}

export const SKIN_COLORS = ['#ffdcb8', '#f1c27d', '#d9a066', '#b9794b', '#8d5524', '#5c3a21']
export const HAIR_COLORS = ['#2b1d14', '#5a3825', '#a0522d', '#e0b050', '#d9d9d9', '#c0392b', '#3a7bd5', '#e76fa8']
export const SHIRT_COLORS = ['#e8524a', '#f4a742', '#f2d64b', '#5cb85c', '#3fb8af', '#4a90e2', '#8e6bd8', '#f2f2f2', '#33333d']
export const PANTS_COLORS = ['#2f4a7a', '#33333d', '#6b4f3a', '#7a8a5a', '#c9b79c', '#8a3b5e']
export const SHOE_COLORS = ['#f2f2f2', '#33333d', '#c0392b', '#f2c94c', '#3a7bd5']
export const HAIR_STYLE_NAMES = ['Buzz', 'Messy', 'Spiky', 'Bun', 'Long', 'Afro']
export const HAT_NAMES = ['None', 'Beanie', 'Cap', 'Top hat']

const STORAGE_KEY = 'tinyPlanet.outfit'
const NO_HAT_CHANCE = 0.7

type ColorKey = 'skinColor' | 'hairColor' | 'shirtColor' | 'pantsColor' | 'shoeColor'
type StyleKey = 'hairStyle' | 'hatStyle'

interface Slot {
  label: string
  optionCount: number
  selectedIndex(outfit: Outfit): number
  withSelectedIndex(outfit: Outfit, index: number): Outfit
  showValue(outfit: Outfit, valueElement: HTMLElement): void
}

function pickRandom<T>(options: T[]): T {
  return options[Math.floor(Math.random() * options.length)]
}

function randomHatStyle() {
  if (Math.random() < NO_HAT_CHANCE) return 0
  return 1 + Math.floor(Math.random() * (HAT_NAMES.length - 1))
}

export function randomOutfit(): Outfit {
  return {
    skinColor: pickRandom(SKIN_COLORS),
    hairColor: pickRandom(HAIR_COLORS),
    hairStyle: Math.floor(Math.random() * HAIR_STYLE_NAMES.length),
    shirtColor: pickRandom(SHIRT_COLORS),
    pantsColor: pickRandom(PANTS_COLORS),
    shoeColor: pickRandom(SHOE_COLORS),
    hatStyle: randomHatStyle(),
  }
}

function isIndexBelow(value: unknown, count: number) {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < count
}

function isOutfit(value: any): value is Outfit {
  if (typeof value !== 'object' || value === null) return false
  if (!SKIN_COLORS.includes(value.skinColor)) return false
  if (!HAIR_COLORS.includes(value.hairColor)) return false
  if (!SHIRT_COLORS.includes(value.shirtColor)) return false
  if (!PANTS_COLORS.includes(value.pantsColor)) return false
  if (!SHOE_COLORS.includes(value.shoeColor)) return false
  if (!isIndexBelow(value.hairStyle, HAIR_STYLE_NAMES.length)) return false
  return isIndexBelow(value.hatStyle, HAT_NAMES.length)
}

function readStoredOutfit(): Outfit | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === null) return null
    const parsed = JSON.parse(stored)
    return isOutfit(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveOutfit(outfit: Outfit) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(outfit))
  } catch {
    return
  }
}

export function loadOutfit(): Outfit {
  const storedOutfit = readStoredOutfit()
  if (storedOutfit) return storedOutfit
  const outfit = randomOutfit()
  saveOutfit(outfit)
  return outfit
}

function colorSlot(label: string, key: ColorKey, palette: string[]): Slot {
  return {
    label,
    optionCount: palette.length,
    selectedIndex: (outfit) => Math.max(0, palette.indexOf(outfit[key])),
    withSelectedIndex: (outfit, index) => ({ ...outfit, [key]: palette[index] }),
    showValue: (outfit, valueElement) => {
      valueElement.textContent = ''
      valueElement.style.background = outfit[key]
    },
  }
}

function styleSlot(label: string, key: StyleKey, names: string[]): Slot {
  return {
    label,
    optionCount: names.length,
    selectedIndex: (outfit) => outfit[key],
    withSelectedIndex: (outfit, index) => ({ ...outfit, [key]: index }),
    showValue: (outfit, valueElement) => {
      valueElement.textContent = names[outfit[key]]
      valueElement.style.background = 'transparent'
    },
  }
}

const MENU_STYLE = `
.outfit-toggle, .outfit-panel { position: fixed; right: 16px; z-index: 20; font-family: system-ui, sans-serif; }
.outfit-toggle { bottom: 16px; width: 44px; height: 44px; border-radius: 50%; border: none; font-size: 22px; cursor: pointer; background: rgba(255,255,255,0.92); box-shadow: 0 2px 8px rgba(0,0,0,0.25); }
.outfit-panel { bottom: 70px; display: none; width: 250px; padding: 12px; border-radius: 16px; background: rgba(255,255,255,0.94); box-shadow: 0 4px 16px rgba(0,0,0,0.3); color: #2b2b36; }
.outfit-panel.open { display: block; }
.outfit-title { margin: 0 0 8px; font-size: 15px; font-weight: 700; }
.outfit-row { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; font-size: 13px; }
.outfit-label { width: 58px; }
.outfit-value { flex: 1; min-height: 24px; line-height: 24px; text-align: center; border-radius: 12px; border: 2px solid rgba(0,0,0,0.12); font-weight: 600; }
.outfit-arrow, .outfit-random { border: none; border-radius: 10px; cursor: pointer; background: #e9e9f0; color: #2b2b36; font-size: 13px; }
.outfit-arrow { width: 28px; height: 28px; }
.outfit-random { width: 100%; margin-top: 4px; padding: 8px; font-weight: 700; }
.outfit-hint { margin-top: 6px; font-size: 11px; opacity: 0.6; text-align: center; }
html.touch .outfit-toggle { top: calc(84px + env(safe-area-inset-top)); bottom: auto; right: calc(12px + env(safe-area-inset-right)); }
html.touch .outfit-panel { top: calc(134px + env(safe-area-inset-top)); bottom: auto; right: calc(12px + env(safe-area-inset-right));
  width: min(250px, calc(100vw - 24px)); box-sizing: border-box; max-height: calc(100vh - 150px); overflow-y: auto; }
`

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.matches('input, textarea, select, [contenteditable="true"]')
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
  const created = document.createElement(tag)
  created.className = className
  created.textContent = text
  return created
}

export function createOutfitMenu(options: { initialOutfit: Outfit; onChange(outfit: Outfit): void }) {
  const hairStyleLabels = tArray('outfit.styles.hairStyles')
  const hatLabels = tArray('outfit.styles.hats')

  const slots = [
    styleSlot(t('outfit.hair'), 'hairStyle', hairStyleLabels),
    colorSlot(t('outfit.hairColor'), 'hairColor', HAIR_COLORS),
    colorSlot(t('outfit.skin'), 'skinColor', SKIN_COLORS),
    colorSlot(t('outfit.shirt'), 'shirtColor', SHIRT_COLORS),
    colorSlot(t('outfit.pants'), 'pantsColor', PANTS_COLORS),
    colorSlot(t('outfit.shoes'), 'shoeColor', SHOE_COLORS),
    styleSlot(t('outfit.hat'), 'hatStyle', hatLabels),
  ]
  let outfit = { ...options.initialOutfit }
  let open = false
  const refreshCallbacks: Array<() => void> = []

  const styleElement = document.createElement('style')
  styleElement.textContent = MENU_STYLE
  document.head.appendChild(styleElement)

  const panel = element('div', 'outfit-panel')
  panel.appendChild(element('div', 'outfit-title', t('outfit.title')))

  function changeOutfit(changedOutfit: Outfit) {
    outfit = changedOutfit
    refreshCallbacks.forEach((refresh) => refresh())
    options.onChange(outfit)
  }

  function cycleSlot(slot: Slot, step: number) {
    const nextIndex = (slot.selectedIndex(outfit) + step + slot.optionCount) % slot.optionCount
    changeOutfit(slot.withSelectedIndex(outfit, nextIndex))
  }

  function slotRow(slot: Slot) {
    const row = element('div', 'outfit-row')
    const previousButton = element('button', 'outfit-arrow', '◀')
    const valueElement = element('div', 'outfit-value')
    const nextButton = element('button', 'outfit-arrow', '▶')
    previousButton.onclick = () => cycleSlot(slot, -1)
    nextButton.onclick = () => cycleSlot(slot, 1)
    refreshCallbacks.push(() => slot.showValue(outfit, valueElement))
    row.append(element('div', 'outfit-label', slot.label), previousButton, valueElement, nextButton)
    return row
  }

  slots.forEach((slot) => panel.appendChild(slotRow(slot)))

  const randomButton = element('button', 'outfit-random', t('outfit.random'))
  randomButton.onclick = () => changeOutfit(randomOutfit())
  panel.append(randomButton, element('div', 'outfit-hint', t('outfit.hint')))
  refreshCallbacks.forEach((refresh) => refresh())

  const toggleButton = element('button', 'outfit-toggle', '👕')

  function setOpen(nextOpen: boolean) {
    open = nextOpen
    panel.classList.toggle('open', open)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  function toggle() {
    setOpen(!open)
  }

  toggleButton.onclick = toggle
  document.body.append(panel, toggleButton)

  window.addEventListener('keydown', (event) => {
    if (isTypingTarget(event.target)) return
    if (event.code === 'KeyL' && !event.repeat) return toggle()
    if (event.code === 'Escape' && open) setOpen(false)
  })

  return { isOpen: () => open, toggle }
}
