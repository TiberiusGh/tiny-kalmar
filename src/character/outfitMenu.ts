import { t } from '../i18n'
import { outfitMenuStyle } from './outfitMenuStyle'
import { element, genderRow, pickerRow, section, swatchRow } from './outfitMenuRows'
import { randomOutfit, type Outfit } from './outfit'

const OUTFIT_ICON_SVG =
  '<svg viewBox="0 0 32 32" fill="none" stroke="#2b2a33" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' +
  '<path d="M16 10.5 L16 8 a2.2 2.2 0 1 1 2.2 2.2" />' +
  '<path d="M16 10.5 L7.5 16.5 L24.5 16.5 Z" />' +
  '<path d="M13 15.5 L5 18.5 L8.5 22.5 L11 20.5 L11 27.5 L21 27.5 L21 20.5 L23.5 22.5 L27 18.5 L19 15.5 Q16 18.5 13 15.5 Z" fill="#f2a65a" />' +
  '</svg>'

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.matches('input, textarea, select, [contenteditable="true"]')
}

function settingsSection(settings: HTMLElement[]) {
  const container = element('div', 'outfit-section')
  container.appendChild(element('div', 'outfit-section-title', t('outfit.settings')))
  const row = element('div', 'outfit-settings-row')
  settings.forEach((setting) => row.appendChild(setting))
  container.appendChild(row)
  return container
}

export function createOutfitMenu(options: { initialOutfit: Outfit; settings?: HTMLElement[]; onChange(outfit: Outfit): void }) {
  let outfit = { ...options.initialOutfit }
  let open = false

  function changeOutfit(changedOutfit: Outfit) {
    outfit = changedOutfit
    sections.forEach((menuSection) => menuSection.refresh(outfit))
    options.onChange(outfit)
  }

  const getOutfit = () => outfit
  const sections = [
    section(t('outfit.body'), [genderRow(getOutfit, changeOutfit)]),
    section(t('outfit.skin'), [swatchRow('skinColor', getOutfit, changeOutfit)]),
    section(t('outfit.hair'), [pickerRow('head', getOutfit, changeOutfit), swatchRow('hairColor', getOutfit, changeOutfit)]),
    section(t('outfit.top'), [pickerRow('top', getOutfit, changeOutfit), swatchRow('topColor', getOutfit, changeOutfit)]),
    section(t('outfit.bottom'), [pickerRow('bottom', getOutfit, changeOutfit), swatchRow('bottomColor', getOutfit, changeOutfit)]),
    section(t('outfit.shoes'), [pickerRow('shoes', getOutfit, changeOutfit), swatchRow('shoesColor', getOutfit, changeOutfit)]),
  ]

  const styleElement = document.createElement('style')
  styleElement.textContent = outfitMenuStyle
  document.head.appendChild(styleElement)

  const randomButton = element('button', 'outfit-random', t('outfit.random'))
  randomButton.onclick = () => changeOutfit(randomOutfit())
  const panel = element('div', 'outfit-panel')
  if (options.settings) panel.appendChild(settingsSection(options.settings))
  panel.appendChild(element('div', 'outfit-title', t('outfit.title')))
  sections.forEach((menuSection) => panel.appendChild(menuSection.element))
  panel.append(randomButton)
  panel.appendChild(element('div', 'outfit-hint', t('outfit.hint')))
  sections.forEach((menuSection) => menuSection.refresh(outfit))

  const toggleButton = element('button', 'outfit-toggle')
  toggleButton.innerHTML = OUTFIT_ICON_SVG
  toggleButton.setAttribute('aria-label', 'Utstyrsel / Outfit')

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

  return { isOpen: () => open, toggle, close: () => setOpen(false) }
}
