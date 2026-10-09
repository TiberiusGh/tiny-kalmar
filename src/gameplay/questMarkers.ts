import type { PerspectiveCamera } from 'three'
import { createElement } from './dom'
import { npcHeadPosition, type Npc } from './npcs'
import { projectToScreen, screenTransform } from './projection'

const MARKER_HEIGHT_OFFSET = 0.35

interface Marker {
  npc: Npc
  element: HTMLElement
}

export function createQuestMarkers(
  container: HTMLElement,
  camera: PerspectiveCamera,
  npcs: Npc[],
  onActivate: (npc: Npc) => void,
) {
  const markers: Marker[] = npcs.map((npc) => {
    const element = createElement('div', 'tp-marker', container)
    const body = createElement('div', 'tp-marker-body', element)
    createElement('div', 'tp-marker-icon', body, '!')
    createElement('div', 'tp-marker-key', body, 'E')
    element.addEventListener('pointerdown', (event) => event.stopPropagation())
    element.addEventListener('click', () => onActivate(npc))
    return { npc, element }
  })

  function update(markedNpcIds: string[], nearbyNpcId: string | undefined) {
    for (const marker of markers) {
      const isMarked = markedNpcIds.includes(marker.npc.definition.id)
      const headPosition = npcHeadPosition(marker.npc)
      const screenPoint = projectToScreen(headPosition.addScaledVector(headPosition.clone().normalize(), MARKER_HEIGHT_OFFSET), camera)
      const isShown = isMarked && screenPoint.isVisible
      marker.element.classList.toggle('visible', isShown)
      marker.element.classList.toggle('in-range', marker.npc.definition.id === nearbyNpcId)
      if (isShown) marker.element.style.transform = screenTransform(screenPoint)
    }
  }

  return { update }
}
