import { t } from '../i18n'
import { outfitMenuStyle } from './outfitMenuStyle'
import { element, pickerRow, section, swatchRow } from './outfitMenuRows'
import { randomOutfit, type Outfit } from './outfit'

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.matches('input, textarea, select, [contenteditable="true"]')
}

export function createOutfitMenu(options: { initialOutfit: Outfit; onChange(outfit: Outfit): void }) {
  let outfit = { ...options.initialOutfit }
  let open = false

  function changeOutfit(changedOutfit: Outfit) {
    outfit = changedOutfit
    sections.forEach((menuSection) => menuSection.refresh(outfit))
    options.onChange(outfit)
  }

  const getOutfit = () => outfit
  const sections = [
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
  panel.appendChild(element('div', 'outfit-title', t('outfit.title')))
  sections.forEach((menuSection) => panel.appendChild(menuSection.element))
  panel.append(randomButton, element('div', 'outfit-hint', t('outfit.hint')))
  sections.forEach((menuSection) => menuSection.refresh(outfit))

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
