import type { PerspectiveCamera } from 'three'
import { createElement } from './dom'
import { localized } from '../i18n'
import { npcHeadPosition, type Npc } from './npcs'
import { projectToScreen, screenTransform } from './projection'
import { createTypewriter } from './typewriter'

const CHARACTERS_PER_SECOND = 30
const SECONDS_BETWEEN_LINES = 2.8

export function createSpeechBubble(container: HTMLElement, camera: PerspectiveCamera) {
  const element = createElement('div', 'tp-card tp-bubble', container)
  let speaker: Npc | undefined
  let lineIndex = 0
  let secondsSinceLineCompleted = 0

  const typewriter = createTypewriter({
    charactersPerSecond: CHARACTERS_PER_SECOND,
    onChange: (visibleText) => {
      element.textContent = visibleText
    },
  })

  function startLine() {
    const line = localized(speaker!.definition.idleLines[lineIndex])
    typewriter.start(line)
    secondsSinceLineCompleted = 0
  }

  function beginSpeaking(npc: Npc) {
    speaker = npc
    lineIndex = 0
    startLine()
  }

  function advanceLines(deltaSeconds: number) {
    typewriter.update(deltaSeconds)
    if (!typewriter.isComplete()) return
    secondsSinceLineCompleted += deltaSeconds
    if (secondsSinceLineCompleted < SECONDS_BETWEEN_LINES) return
    lineIndex = (lineIndex + 1) % speaker!.definition.idleLines.length
    startLine()
  }

  function hide() {
    speaker = undefined
    element.classList.remove('visible')
  }

  function update(deltaSeconds: number, npc: Npc | undefined) {
    if (!npc) return hide()
    if (npc !== speaker) beginSpeaking(npc)
    advanceLines(deltaSeconds)
    const screenPoint = projectToScreen(npcHeadPosition(npc), camera)
    element.classList.toggle('visible', screenPoint.isVisible)
    if (!screenPoint.isVisible) return
    element.style.transform = `${screenTransform(screenPoint)} translateY(-14px)`
  }

  return { update }
}
