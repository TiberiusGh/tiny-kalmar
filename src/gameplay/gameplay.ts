import type { PerspectiveCamera, Scene, Vector3 } from 'three'
import type { Avatar } from '../character/avatar'
import type { Outfit } from '../character/outfit'
import type { Planet } from '../planet/planet'
import type { Footprint } from '../world/props'
import { questDefinitions } from './content'
import { createDialogBox } from './dialogBox'
import { createElement } from './dom'
import { createHud } from './hud'
import { createNpcs, type Npc } from './npcs'
import { projectToScreen, useLineOfSightTest } from './projection'
import { createQuestLog, type ActiveStep } from './quests'
import { createQuestMarkers } from './questMarkers'
import { createSpeechBubble } from './speechBubble'
import { injectGameplayStyles } from './styles'
import { createVoice } from './voice'
import { localized, mountLanguageToggle, t } from '../i18n'

const INTERACTION_RANGE = 2.5
const END_CARD_DELAY_MS = 4500
const CLICK_MAX_DRAG_PIXELS = 6
const CLICK_MAX_MILLISECONDS = 400
const CLICK_PICK_RADIUS_PIXELS = 60
const BODY_CENTER_HEIGHT = 0.55

export function createGameplay(options: {
  scene: Scene
  camera: PerspectiveCamera
  planet: Planet
  footprints: Footprint[]
  createAvatar: (outfit: Outfit) => Avatar
  isLineOfSightBlocked: (from: Vector3, to: Vector3) => boolean
}) {
  const { scene, camera, planet, footprints, createAvatar } = options

  useLineOfSightTest(options.isLineOfSightBlocked)
  injectGameplayStyles()
  mountLanguageToggle()
  const container = createElement('div', 'tp-gameplay', document.body)
  const voice = createVoice()
  const npcs = createNpcs({ scene, planet, footprints, createAvatar })
  const questLog = createQuestLog(questDefinitions)
  const hud = createHud(container, questDefinitions)
  const dialogBox = createDialogBox(container, voice)
  const speechBubble = createSpeechBubble(container, camera)
  const questMarkers = createQuestMarkers(container, camera, npcs, talkTo)

  let talkingNpc: Npc | undefined
  let pointerDownPoint = { x: 0, y: 0, milliseconds: 0 }
  let playerPosition: Vector3 | undefined

  hud.renderChecklist(questLog.progress)

  function isInRange(npc: Npc) {
    if (!playerPosition) return false
    return npc.position.distanceTo(playerPosition) <= INTERACTION_RANGE
  }

  function nearestNpcInRange() {
    if (!playerPosition) return undefined
    const candidates = npcs.filter(isInRange)
    candidates.sort((a, b) => a.position.distanceTo(playerPosition!) - b.position.distanceTo(playerPosition!))
    return candidates[0]
  }

  function completeStep(activeStep: ActiveStep) {
    const result = questLog.completeStep(activeStep)
    hud.renderChecklist(questLog.progress)
    hud.showToast({ icon: activeStep.step.icon, text: localized(activeStep.step.toast) })
    if (result.questCompleted) {
      hud.showToast({ icon: '🏆', text: t('toast.questComplete', { title: localized(activeStep.quest.title) }) })
    }
    if (result.allCompleted) window.setTimeout(hud.showEndCard, END_CARD_DELAY_MS)
  }

  function talkTo(npc: Npc) {
    if (dialogBox.isOpen()) return
    if (!isInRange(npc)) return
    const activeStep = questLog.activeStepFor(npc.definition.id)
    if (!activeStep) return
    talkingNpc = npc
    const lines = activeStep.step.lines.map(localized)
    dialogBox.open(npc.definition, lines, () => completeStep(activeStep))
  }

  function npcUnderPointer(clientX: number, clientY: number) {
    let closestNpc: Npc | undefined
    let closestDistance = CLICK_PICK_RADIUS_PIXELS
    for (const npc of npcs) {
      const screenPoint = projectToScreen(npc.positionAbove(BODY_CENTER_HEIGHT), camera)
      if (!screenPoint.isVisible) continue
      const distance = Math.hypot(screenPoint.x - clientX, screenPoint.y - clientY)
      if (distance < closestDistance) {
        closestNpc = npc
        closestDistance = distance
      }
    }
    return closestNpc
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.repeat) return
    if (dialogBox.isOpen()) return handleDialogKey(event)
    if (event.code !== 'KeyE') return
    talkToNearestNpc()
  }

  function handleDialogKey(event: KeyboardEvent) {
    if (event.code === 'Escape') return dialogBox.close()
    if (event.code !== 'KeyE' && event.code !== 'Space' && event.code !== 'Enter') return
    event.preventDefault()
    dialogBox.advance()
  }

  function handlePointerDown(event: PointerEvent) {
    pointerDownPoint = { x: event.clientX, y: event.clientY, milliseconds: performance.now() }
  }

  function handlePointerUp(event: PointerEvent) {
    if (!(event.target instanceof HTMLCanvasElement)) return
    const dragDistance = Math.hypot(event.clientX - pointerDownPoint.x, event.clientY - pointerDownPoint.y)
    if (dragDistance > CLICK_MAX_DRAG_PIXELS) return
    if (performance.now() - pointerDownPoint.milliseconds > CLICK_MAX_MILLISECONDS) return
    const clickedNpc = npcUnderPointer(event.clientX, event.clientY)
    if (clickedNpc) talkTo(clickedNpc)
  }

  window.addEventListener('keydown', handleKeyDown, { capture: true })
  window.addEventListener('pointerdown', handlePointerDown)
  window.addEventListener('pointerup', handlePointerUp)

  function update(frame: { deltaSeconds: number; elapsedSeconds: number; playerPosition: Vector3 }) {
    playerPosition = frame.playerPosition
    camera.updateMatrixWorld()

    if (!dialogBox.isOpen()) talkingNpc = undefined
    const attendedNpc = talkingNpc ?? nearestNpcInRange()
    for (const npc of npcs) npc.update(frame.deltaSeconds, npc === attendedNpc ? frame.playerPosition : undefined)
    dialogBox.update(frame.deltaSeconds)

    if (dialogBox.isOpen()) {
      speechBubble.update(frame.deltaSeconds, undefined)
      questMarkers.update([], undefined)
      return
    }

    const hasQuestStep = attendedNpc !== undefined && questLog.activeStepFor(attendedNpc.definition.id) !== undefined
    speechBubble.update(frame.deltaSeconds, hasQuestStep ? undefined : attendedNpc)
    const markedNpcIds = npcs.filter((npc) => questLog.activeStepFor(npc.definition.id)).map((npc) => npc.definition.id)
    questMarkers.update(markedNpcIds, attendedNpc?.definition.id)
  }

  function talkToNearestNpc() {
    const nearbyNpc = nearestNpcInRange()
    if (nearbyNpc) talkTo(nearbyNpc)
  }

  function canTalkToNearbyNpc() {
    const nearbyNpc = nearestNpcInRange()
    if (!nearbyNpc) return false
    return questLog.activeStepFor(nearbyNpc.definition.id) !== undefined
  }

  function isDialogOpen() {
    return dialogBox.isOpen()
  }

  return { update, isDialogOpen, talkToNearestNpc, canTalkToNearbyNpc }
}
