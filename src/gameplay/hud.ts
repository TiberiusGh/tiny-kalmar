import { createElement } from './dom'
import type { QuestDefinition } from './content'
import type { QuestProgress } from './quests'

export interface ToastMessage {
  icon: string
  text: string
}

const TOAST_VISIBLE_MS = 2600
const TOAST_GAP_MS = 400
const HINT_VISIBLE_MS = 10000
const CONTROLS_HINT = 'WASD move · Shift sprint · Space jump · drag to look · E talk · L outfit · 1–5 emotes'

export function createHud(container: HTMLElement, quests: QuestDefinition[]) {
  const checklist = createElement('div', 'tp-checklist', container)
  const toast = createElement('div', 'tp-card tp-toast', container)
  const toastIcon = createElement('span', 'tp-toast-icon', toast)
  const toastText = createElement('span', 'tp-toast-text', toast)
  const hint = createElement('div', 'tp-card tp-hint', container, CONTROLS_HINT)
  const endCard = createEndCard(container)

  const toastQueue: ToastMessage[] = []
  let isToastShowing = false

  function renderQuest(quest: QuestDefinition, stepStates: boolean[]) {
    const completedCount = stepStates.filter(Boolean).length
    const card = createElement('div', 'tp-card tp-quest', checklist)
    card.classList.toggle('done', completedCount === quest.steps.length)
    const header = createElement('div', 'tp-quest-header', card)
    createElement('span', '', header, quest.title)
    createElement('span', 'tp-quest-count', header, `${completedCount}/${quest.steps.length}`)
    const list = createElement('ul', '', card)
    quest.steps.forEach((step, index) => {
      const item = createElement('li', '', list, `${stepStates[index] ? '✓' : '○'} ${step.goal}`)
      item.classList.toggle('done', stepStates[index])
    })
  }

  function renderChecklist(progress: QuestProgress) {
    checklist.replaceChildren()
    for (const quest of quests) renderQuest(quest, progress[quest.id])
  }

  function showNextToast() {
    const message = toastQueue.shift()
    if (!message) {
      isToastShowing = false
      return
    }
    isToastShowing = true
    toastIcon.textContent = message.icon
    toastText.textContent = message.text
    toast.classList.add('visible')
    window.setTimeout(() => {
      toast.classList.remove('visible')
      window.setTimeout(showNextToast, TOAST_GAP_MS)
    }, TOAST_VISIBLE_MS)
  }

  function showToast(message: ToastMessage) {
    toastQueue.push(message)
    if (!isToastShowing) showNextToast()
  }

  function showEndCard() {
    endCard.classList.add('visible')
  }

  window.setTimeout(() => {
    hint.classList.add('faded')
  }, HINT_VISIBLE_MS)

  return { renderChecklist, showToast, showEndCard }
}

function createEndCard(container: HTMLElement) {
  const overlay = createElement('div', 'tp-end-card', container)
  const card = createElement('div', 'tp-card', overlay)
  createElement('div', 'tp-end-title', card, '🎉 All deliveries made!')
  createElement('div', 'tp-end-body', card, 'Every letter, flower and parcel found its home. Thanks for walking the tiny planet.')
  const button = createElement('button', 'tp-button', card, 'Keep exploring')
  button.addEventListener('click', () => overlay.classList.remove('visible'))
  return overlay
}
