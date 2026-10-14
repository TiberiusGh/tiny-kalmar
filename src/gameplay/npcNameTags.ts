import type { PerspectiveCamera, Vector3 } from 'three'
import { createElement } from './dom'
import { npcHeadPosition, type Npc } from './npcs'
import { projectToScreen, screenTransform } from './projection'

const NAME_TAG_HEIGHT_OFFSET = 0.3
const NAME_TAG_VISIBLE_DISTANCE = 14

export function createNpcNameTags(container: HTMLElement, camera: PerspectiveCamera, npcs: Npc[]) {
  const tags = npcs
    .filter((npc) => npc.definition.hasNameTag)
    .map((npc) => {
      const element = createElement('div', 'tp-name-tag', container, npc.definition.name)
      element.style.setProperty('--npc-color', npc.definition.color)
      return { npc, element }
    })

  function update(playerPosition: Vector3, isHidden: boolean) {
    for (const { npc, element } of tags) {
      const headPosition = npcHeadPosition(npc)
      const screenPoint = projectToScreen(headPosition.addScaledVector(headPosition.clone().normalize(), NAME_TAG_HEIGHT_OFFSET), camera)
      const isNear = npc.position.distanceTo(playerPosition) < NAME_TAG_VISIBLE_DISTANCE
      const isShown = !isHidden && isNear && screenPoint.isVisible
      element.classList.toggle('visible', isShown)
      if (isShown) element.style.transform = screenTransform(screenPoint)
    }
  }

  return { update }
}
