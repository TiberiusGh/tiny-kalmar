import { createElement } from './dom'
import { t } from '../i18n'
import type { NpcDefinition } from './content'

type Speaker = Pick<NpcDefinition, 'name' | 'color' | 'voicePitch'>
import { createTypewriter } from './typewriter'
import type { Voice } from './voice'

const CHARACTERS_PER_SECOND = 35
const CHARACTERS_PER_BLIP = 3

export function createDialogBox(container: HTMLElement, voice: Voice) {
  const root = createElement('div', 'tp-card tp-dialog', container)
  const nameTag = createElement('div', 'tp-dialog-name', root)
  const textElement = createElement('div', 'tp-dialog-text', root)
  const prompt = createElement('div', 'tp-dialog-prompt', root, t('dialog.prompt'))

  let speaker: Speaker | undefined
  let lines: string[] = []
  let lineIndex = 0
  let onFinished: () => void = () => {}

  const typewriter = createTypewriter({
    charactersPerSecond: CHARACTERS_PER_SECOND,
    onChange: (visibleText) => {
      textElement.textContent = visibleText
    },
    onCharacterRevealed: (character, index) => {
      if (!speaker || character === ' ') return
      if (index % CHARACTERS_PER_BLIP === 0) voice.blip(speaker.voicePitch)
    },
  })

  function isOpen() {
    return root.classList.contains('open')
  }

  function open(nextSpeaker: Speaker, nextLines: string[], onLastLineRead: () => void) {
    speaker = nextSpeaker
    lines = nextLines
    lineIndex = 0
    onFinished = onLastLineRead
    nameTag.textContent = nextSpeaker.name
    root.style.setProperty('--npc-color', nextSpeaker.color)
    root.classList.add('open')
    typewriter.start(lines[0])
  }

  function close() {
    root.classList.remove('open')
    speaker = undefined
  }

  function advance() {
    if (!isOpen()) return
    if (!typewriter.isComplete()) return typewriter.complete()
    const isLastLine = lineIndex === lines.length - 1
    if (!isLastLine) {
      lineIndex += 1
      return typewriter.start(lines[lineIndex])
    }
    const finishedCallback = onFinished
    close()
    finishedCallback()
  }

  function update(deltaSeconds: number) {
    if (!isOpen()) return
    typewriter.update(deltaSeconds)
    prompt.classList.toggle('ready', typewriter.isComplete())
  }

  root.addEventListener('click', advance)

  return { isOpen, open, close, advance, update }
}
