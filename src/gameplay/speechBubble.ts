import type { PerspectiveCamera } from 'three'
import { createElement } from './dom'
import { localized } from '../i18n'
import { npcHeadPosition, type Npc } from './npcs'
import { projectToScreen, screenTransform } from './projection'
import { createTypewriter } from './typewriter'

const CHARACTERS_PER_SECOND = 18
const MINIMUM_READING_SECONDS = 4
const READING_SECONDS_BASE = 1.5
const READING_SECONDS_PER_CHARACTER = 0.07
const PAUSE_AFTER_ALL_LINES_SECONDS = 8

export function createSpeechBubble(container: HTMLElement, camera: PerspectiveCamera) {
  const element = createElement('div', 'tp-card tp-bubble', container)
  let speaker: Npc | undefined
  let lineIndex = 0
  let secondsSinceLineCompleted = 0
  let currentLineLength = 0
  let pauseSecondsLeft = 0

  const typewriter = createTypewriter({
    charactersPerSecond: CHARACTERS_PER_SECOND,
    onChange: (visibleText) => {
      element.textContent = visibleText
    },
  })

  function startLine() {
    const line = localized(speaker!.definition.idleLines[lineIndex])
    currentLineLength = line.length
    typewriter.start(line)
    secondsSinceLineCompleted = 0
  }

  function beginSpeaking(npc: Npc) {
    speaker = npc
    lineIndex = 0
    pauseSecondsLeft = 0
    startLine()
  }

  function readingSeconds() {
    return Math.max(MINIMUM_READING_SECONDS, READING_SECONDS_BASE + currentLineLength * READING_SECONDS_PER_CHARACTER)
  }

  function isPausing(deltaSeconds: number) {
    if (pauseSecondsLeft <= 0) return false
    pauseSecondsLeft -= deltaSeconds
    if (pauseSecondsLeft <= 0) startLine()
    return true
  }

  function advanceLines(deltaSeconds: number) {
    if (isPausing(deltaSeconds)) return
    typewriter.update(deltaSeconds)
    if (!typewriter.isComplete()) return
    secondsSinceLineCompleted += deltaSeconds
    if (secondsSinceLineCompleted < readingSeconds()) return
    lineIndex = (lineIndex + 1) % speaker!.definition.idleLines.length
    if (lineIndex === 0) {
      pauseSecondsLeft = PAUSE_AFTER_ALL_LINES_SECONDS
      return
    }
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
    if (pauseSecondsLeft > 0) {
      element.classList.remove('visible')
      return
    }
    const screenPoint = projectToScreen(npcHeadPosition(npc), camera)
    element.classList.toggle('visible', screenPoint.isVisible)
    if (!screenPoint.isVisible) return
    element.style.transform = `${screenTransform(screenPoint)} translateY(-14px)`
  }

  return { update }
}
