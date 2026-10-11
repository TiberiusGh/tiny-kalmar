import type { PerspectiveCamera } from 'three'
import { localized } from '../i18n'
import { createElement } from './dom'
import type { InteractionPoint } from './interactions'
import { projectToScreen, screenTransform } from './projection'

const PROMPT_HEIGHT = 1

export function createInteractionPrompt(container: HTMLElement, camera: PerspectiveCamera, onActivate: () => void) {
  const element = createElement('div', 'tp-marker in-range', container)
  const body = createElement('div', 'tp-marker-body', element)
  const label = createElement('div', 'tp-card tp-prompt-label', body)
  createElement('div', 'tp-marker-key', body, 'E')
  element.addEventListener('pointerdown', (event) => event.stopPropagation())
  element.addEventListener('click', onActivate)

  function update(point: InteractionPoint | undefined) {
    if (!point) return element.classList.remove('visible')
    const anchor = point.position.clone().addScaledVector(point.position.clone().normalize(), PROMPT_HEIGHT)
    const screenPoint = projectToScreen(anchor, camera)
    element.classList.toggle('visible', screenPoint.isVisible)
    if (!screenPoint.isVisible) return
    label.textContent = localized(point.label)
    element.style.transform = screenTransform(screenPoint)
  }

  return { update }
}
