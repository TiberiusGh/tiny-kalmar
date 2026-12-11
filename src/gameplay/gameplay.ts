import type { PerspectiveCamera, Scene, Vector3 } from 'three'
import type { Avatar } from '../character/avatar'
import type { Outfit } from '../character/outfit'
import type { Planet } from '../planet/planet'
import type { Footprint } from '../world/props'
import { questDefinitions } from './content'
import { createDialogBox } from './dialogBox'
import { createElement } from './dom'
import { createEmoteMenu, type EmoteChoice } from './emoteMenu'
import { createHud } from './hud'
import { createInteractionPrompt } from './interactionPrompt'
import { chooseInteraction, type InteractionPoint } from './interactions'
import { createNpcs, type Npc } from './npcs'
import { projectToScreen, useLineOfSightTest } from './projection'
import { createQuestLog, type ActiveStep } from './quests'
import { createQuestMarkers } from './questMarkers'
import { createSpeechBubble } from './speechBubble'
import { injectGameplayStyles } from './styles'
import { createVoice } from './voice'
import { localized, t } from '../i18n'

const INTERACTION_RANGE = 2.5
const END_CARD_DELAY_MS = 4500
const CLICK_MAX_DRAG_PIXELS = 6
const CLICK_MAX_MILLISECONDS = 400
const CLICK_PICK_RADIUS_PIXELS = 60
const BODY_CENTER_HEIGHT = 0.55
const PLAYER_PICK_RADIUS_PIXELS = 50

export function createGameplay(options: {
  scene: Scene
  camera: PerspectiveCamera
  planet: Planet
  footprints: Footprint[]
  createAvatar: (outfit: Outfit) => Avatar
  isLineOfSightBlocked: (from: Vector3, to: Vector3) => boolean
  emoteChoices: EmoteChoice[]
  interactionPoints: InteractionPoint[]
  isPlayerBusy: () => boolean
}) {
  const { scene, camera, planet, footprints, createAvatar } = options

  useLineOfSightTest(options.isLineOfSightBlocked)
  injectGameplayStyles()
  const container = createElement('div', 'tp-gameplay', document.body)
  const voice = createVoice()
  const npcs = createNpcs({ scene, planet, footprints, createAvatar })
  const questLog = createQuestLog(questDefinitions)
  const hud = createHud(container, questDefinitions)
  const dialogBox = createDialogBox(container, voice)
  const speechBubble = createSpeechBubble(container, camera)
  const emoteMenu = createEmoteMenu(container, options.emoteChoices)
  const questMarkers = createQuestMarkers(container, camera, npcs, talkTo)
  const interactionPrompt = createInteractionPrompt(container, camera, interact)

  let talkingNpc: Npc | undefined
  const heardStoryIds = new Set<string>()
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
    if (!activeStep) return tellStory(npc)
    talkingNpc = npc
    const lines = activeStep.step.lines.map(localized)
    hud.collapse()
    dialogBox.open(npc.definition, lines, () => completeStep(activeStep))
  }

  function tellStory(npc: Npc) {
    const story = npc.definition.story
    if (!story) return
    talkingNpc = npc
    hud.collapse()
    dialogBox.open(
      npc.definition,
      story.map((line) => localized(line.text)),
      () => heardStoryIds.add(npc.definition.id),
      story.map((line) => line.links),
    )
  }

  function hasConversation(npc: Npc) {
    return questLog.activeStepFor(npc.definition.id) !== undefined || npc.definition.story !== undefined
  }

  function hasSomethingToTell(npc: Npc) {
    return questLog.activeStepFor(npc.definition.id) !== undefined || (npc.definition.story !== undefined && !heardStoryIds.has(npc.definition.id))
  }

  function playerChestPosition() {
    if (!playerPosition) return undefined
    return playerPosition.clone().addScaledVector(playerPosition.clone().normalize(), BODY_CENTER_HEIGHT)
  }

  function playerPickDistance(clientX: number, clientY: number) {
    const chestPosition = playerChestPosition()
    if (!chestPosition) return Infinity
    const screenPoint = projectToScreen(chestPosition, camera)
    if (!screenPoint.isVisible) return Infinity
    const distance = Math.hypot(screenPoint.x - clientX, screenPoint.y - clientY)
    return distance < PLAYER_PICK_RADIUS_PIXELS ? distance : Infinity
  }

  function npcPickDistance(npc: Npc | undefined, clientX: number, clientY: number) {
    if (!npc) return Infinity
    const screenPoint = projectToScreen(npc.positionAbove(BODY_CENTER_HEIGHT), camera)
    return Math.hypot(screenPoint.x - clientX, screenPoint.y - clientY)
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
    if (event.code === 'Escape') emoteMenu.close()
    if (dialogBox.isOpen()) return handleDialogKey(event)
    if (event.code !== 'KeyE') return
    interact()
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
    if (dialogBox.isOpen()) return
    const clickedNpc = npcUnderPointer(event.clientX, event.clientY)
    const playerDistance = playerPickDistance(event.clientX, event.clientY)
    const isPlayerClicked = playerDistance < npcPickDistance(clickedNpc, event.clientX, event.clientY)
    if (isPlayerClicked) return toggleEmoteMenu()
    emoteMenu.close()
    if (clickedNpc) talkTo(clickedNpc)
  }

  function toggleEmoteMenu() {
    if (emoteMenu.isOpen()) return emoteMenu.close()
    emoteMenu.open()
  }

  function keepEmoteMenuOnPlayer() {
    if (!emoteMenu.isOpen()) return
    const chestPosition = playerChestPosition()
    const screenPoint = chestPosition && projectToScreen(chestPosition, camera)
    if (!screenPoint?.isVisible) return emoteMenu.close()
    emoteMenu.moveTo(screenPoint.x, screenPoint.y)
  }

  window.addEventListener('keydown', handleKeyDown, { capture: true })
  window.addEventListener('pointerdown', handlePointerDown)
  window.addEventListener('pointerup', handlePointerUp)

  function update(frame: { deltaSeconds: number; elapsedSeconds: number; playerPosition: Vector3 }) {
    playerPosition = frame.playerPosition
    camera.updateMatrixWorld()
    keepEmoteMenuOnPlayer()

    if (!dialogBox.isOpen()) talkingNpc = undefined
    const attendedNpc = talkingNpc ?? nearestNpcInRange()
    for (const npc of npcs) {
      npc.setTalking(npc === talkingNpc)
      npc.update(frame.deltaSeconds, npc === attendedNpc ? frame.playerPosition : undefined)
    }
    dialogBox.update(frame.deltaSeconds)

    if (dialogBox.isOpen()) {
      speechBubble.update(frame.deltaSeconds, undefined)
      questMarkers.update([], undefined)
      interactionPrompt.update(undefined)
      return
    }

    const canTalk = attendedNpc !== undefined && hasConversation(attendedNpc)
    speechBubble.update(frame.deltaSeconds, canTalk ? undefined : attendedNpc)
    const markedNpcIds = npcs.filter(hasSomethingToTell).map((npc) => npc.definition.id)
    questMarkers.update(markedNpcIds, attendedNpc?.definition.id)
    interactionPrompt.update(availableInteraction())
  }

  function talkToNearestNpc() {
    const nearbyNpc = nearestNpcInRange()
    if (nearbyNpc) talkTo(nearbyNpc)
  }

  function canTalkToNearbyNpc() {
    const nearbyNpc = nearestNpcInRange()
    if (!nearbyNpc) return false
    return hasConversation(nearbyNpc)
  }

  function availableInteraction() {
    if (!playerPosition) return undefined
    if (options.isPlayerBusy()) return undefined
    return chooseInteraction({ points: options.interactionPoints, playerPosition, canTalkToNpc: canTalkToNearbyNpc() })
  }

  function interact() {
    const interaction = availableInteraction()
    if (interaction) return interaction.onActivate()
    talkToNearestNpc()
  }

  function touchActionLabel() {
    if (canTalkToNearbyNpc()) return t('touch.talk')
    const interaction = availableInteraction()
    if (!interaction) return undefined
    return localized(interaction.label)
  }

  function isDialogOpen() {
    return dialogBox.isOpen()
  }

  function hasStartedQuests() {
    return Object.values(questLog.progress).some((steps) => steps.some(Boolean))
  }

  return { update, isDialogOpen, closeEmoteMenu: emoteMenu.close, interact, touchActionLabel, hasStartedQuests, showControlsHint: hud.showHint }
}
