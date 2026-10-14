import { createElement } from './dom'
import { t, localized } from '../i18n'
import type { QuestDefinition } from './content'
import type { QuestProgress } from './quests'

export interface ToastMessage {
  icon: string
  text: string
}

const TOAST_VISIBLE_MS = 2600
const TOAST_GAP_MS = 400
const HINT_VISIBLE_MS = 10000
const CHECKLIST_IDLE_COLLAPSE_MS = 8000
const CHECKLIST_PROGRESS_COLLAPSE_MS = 5000
const PILL_PULSE_MS = 1200

function isMousePointer(event: Event) {
  return event instanceof PointerEvent && event.pointerType === 'mouse'
}

const HOME_URL = 'https://tiberiusgh.com'
const BACK_CHEVRON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>'

function createBreadcrumb(parent: HTMLElement) {
  const link = createElement('a', 'tp-breadcrumb', parent) as HTMLAnchorElement
  link.href = HOME_URL
  link.innerHTML = `${BACK_CHEVRON_SVG}<span>tiberiusgh.com</span>`
  return link
}

function isCompactScreen() {
  return window.matchMedia('(max-width: 700px), (max-height: 500px)').matches
}

export function createHud(container: HTMLElement, quests: QuestDefinition[]) {
  const checklist = createElement('div', 'tp-checklist', container)
  createBreadcrumb(checklist)
  const questsPill = createElement('button', 'tp-card tp-quests-pill', checklist)
  const questsList = createElement('div', 'tp-quests-list', checklist)
  const questCards = createElement('div', 'tp-quests-cards', questsList)
  const toast = createElement('div', 'tp-card tp-toast', container)
  const toastIcon = createElement('span', 'tp-toast-icon', toast)
  const toastText = createElement('span', 'tp-toast-text', toast)
  const hint = createElement('div', 'tp-card tp-hint faded', container)
  createElement('span', 'tp-hint-keyboard', hint, t('hud.controlsHint'))
  createElement('span', 'tp-hint-touch', hint, t('hud.touchHint'))
  const endCard = createEndCard(container)

  const toastQueue: ToastMessage[] = []
  let isToastShowing = false
  let collapseTimer: number | undefined
  let previousCompletedStepCounts: Record<string, number> | undefined

  function renderQuest(quest: QuestDefinition, stepStates: boolean[]) {
    const completedCount = stepStates.filter(Boolean).length
    const card = createElement('div', 'tp-card tp-quest', questCards)
    card.classList.toggle('done', completedCount === quest.steps.length)
    const header = createElement('div', 'tp-quest-header', card)
    createElement('span', '', header, localized(quest.title))
    createElement('span', 'tp-quest-count', header, t('hud.questCount', { completed: completedCount, total: quest.steps.length }))
    const list = createElement('ul', '', card)
    quest.steps.forEach((step, index) => {
      const item = createElement('li', '', list, `${stepStates[index] ? '✓' : '○'} ${localized(step.goal)}`)
      item.classList.toggle('done', stepStates[index])
    })
  }

  function completedStepCounts(progress: QuestProgress) {
    return Object.fromEntries(quests.map((quest) => [quest.id, progress[quest.id].filter(Boolean).length]))
  }

  function completedQuestCount(progress: QuestProgress) {
    return quests.filter((quest) => progress[quest.id].every(Boolean)).length
  }

  function indexOfAdvancedQuest(stepCounts: Record<string, number>) {
    const previousCounts = previousCompletedStepCounts
    if (!previousCounts) return -1
    return quests.findIndex((quest) => stepCounts[quest.id] > previousCounts[quest.id])
  }

  function setExpanded(isExpanded: boolean) {
    checklist.classList.toggle('expanded', isExpanded)
    questsPill.setAttribute('aria-expanded', String(isExpanded))
    if (!isExpanded) questCards.querySelector('.highlight')?.classList.remove('highlight')
  }

  function cancelCollapse() {
    window.clearTimeout(collapseTimer)
  }

  function collapseAfter(milliseconds: number) {
    cancelCollapse()
    collapseTimer = window.setTimeout(() => setExpanded(false), milliseconds)
  }

  function toggleChecklist() {
    const willExpand = !checklist.classList.contains('expanded')
    setExpanded(willExpand)
    if (willExpand) collapseAfter(CHECKLIST_IDLE_COLLAPSE_MS)
    else cancelCollapse()
  }

  function pulsePill() {
    questsPill.classList.add('pulse')
    window.setTimeout(() => questsPill.classList.remove('pulse'), PILL_PULSE_MS)
  }

  function showAdvancedQuest(questIndex: number) {
    questCards.children[questIndex].classList.add('highlight')
    if (isCompactScreen()) return pulsePill()
    setExpanded(true)
    collapseAfter(CHECKLIST_PROGRESS_COLLAPSE_MS)
  }

  function renderChecklist(progress: QuestProgress) {
    questCards.replaceChildren()
    for (const quest of quests) renderQuest(quest, progress[quest.id])
    questsPill.textContent = t('hud.questsPill', { completed: completedQuestCount(progress), total: quests.length })
    const stepCounts = completedStepCounts(progress)
    const advancedQuestIndex = indexOfAdvancedQuest(stepCounts)
    previousCompletedStepCounts = stepCounts
    if (advancedQuestIndex >= 0) showAdvancedQuest(advancedQuestIndex)
  }

  function collapse() {
    cancelCollapse()
    setExpanded(false)
  }

  questsPill.addEventListener('click', toggleChecklist)
  checklist.addEventListener('pointerenter', (event) => {
    if (isMousePointer(event)) cancelCollapse()
  })
  checklist.addEventListener('pointerleave', (event) => {
    if (!isMousePointer(event)) return
    if (checklist.classList.contains('expanded')) collapseAfter(CHECKLIST_IDLE_COLLAPSE_MS)
  })
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyQ' || event.repeat) return
    toggleChecklist()
  })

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

  function showHint() {
    hint.classList.remove('faded')
    window.setTimeout(() => hint.classList.add('faded'), HINT_VISIBLE_MS)
  }

  return { renderChecklist, showToast, showEndCard, collapse, showHint }
}

function createEndCard(container: HTMLElement) {
  const overlay = createElement('div', 'tp-end-card', container)
  const card = createElement('div', 'tp-card', overlay)
  createElement('div', 'tp-end-title', card, t('endCard.title'))
  createElement('div', 'tp-end-body', card, t('endCard.body'))
  const button = createElement('button', 'tp-button', card, t('endCard.button'))
  button.addEventListener('click', () => overlay.classList.remove('visible'))
  return overlay
}
