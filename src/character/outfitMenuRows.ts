import { localized, t } from '../i18n'
import { findPart, playerPartIdsFor, type PartSlot } from './avatarCatalog'
import { COLOR_PALETTES, GENDERS, switchGender, type ColorKey, type Outfit } from './outfit'

export interface MenuRow {
  element: HTMLElement
  refresh(outfit: Outfit): void
}

type ChangeOutfit = (changedOutfit: Outfit) => void

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
  const created = document.createElement(tag)
  created.className = className
  created.textContent = text
  return created
}

function wrappedIndex(index: number, count: number) {
  return (index + count) % count
}

export function pickerRow(slot: PartSlot, getOutfit: () => Outfit, changeOutfit: ChangeOutfit): MenuRow {
  const row = element('div', 'outfit-picker')
  const previousButton = element('button', 'outfit-arrow', '◀')
  const valueElement = element('div', 'outfit-value')
  const nextButton = element('button', 'outfit-arrow', '▶')
  row.append(previousButton, valueElement, nextButton)

  function step(direction: number) {
    const outfit = getOutfit()
    const partIds = playerPartIdsFor(slot, outfit.gender)
    const nextId = partIds[wrappedIndex(partIds.indexOf(outfit[slot]) + direction, partIds.length)]
    changeOutfit({ ...outfit, [slot]: nextId })
  }

  previousButton.onclick = () => step(-1)
  nextButton.onclick = () => step(1)
  return { element: row, refresh: (outfit) => (valueElement.textContent = localized(findPart(slot, outfit[slot])!.label)) }
}

export function genderRow(getOutfit: () => Outfit, changeOutfit: ChangeOutfit): MenuRow {
  const row = element('div', 'outfit-picker')
  const previousButton = element('button', 'outfit-arrow', '◀')
  const valueElement = element('div', 'outfit-value')
  const nextButton = element('button', 'outfit-arrow', '▶')
  row.append(previousButton, valueElement, nextButton)

  function step(direction: number) {
    const outfit = getOutfit()
    const nextGender = GENDERS[wrappedIndex(GENDERS.indexOf(outfit.gender) + direction, GENDERS.length)]
    changeOutfit(switchGender(outfit, nextGender))
  }

  previousButton.onclick = () => step(-1)
  nextButton.onclick = () => step(1)
  return { element: row, refresh: (outfit) => (valueElement.textContent = t(`outfit.${outfit.gender}`)) }
}

export function swatchRow(key: ColorKey, getOutfit: () => Outfit, changeOutfit: ChangeOutfit): MenuRow {
  const row = element('div', 'outfit-swatches')
  const swatches = COLOR_PALETTES[key].map((color) => {
    const swatch = element('button', 'outfit-swatch')
    swatch.style.background = color
    swatch.setAttribute('aria-label', color)
    swatch.onclick = () => changeOutfit({ ...getOutfit(), [key]: color })
    return { swatch, color }
  })
  row.append(...swatches.map(({ swatch }) => swatch))
  return { element: row, refresh: (outfit) => swatches.forEach(({ swatch, color }) => swatch.classList.toggle('selected', outfit[key] === color)) }
}

export function section(label: string, rows: MenuRow[]): MenuRow {
  const container = element('div', 'outfit-section')
  container.appendChild(element('div', 'outfit-label', label))
  rows.forEach((row) => container.appendChild(row.element))
  return { element: container, refresh: (outfit) => rows.forEach((row) => row.refresh(outfit)) }
}
