import { createElement } from './dom'
import { t, localized } from '../i18n'
import { LINKEDIN_URL, REPOSITORY_URL } from '../authorLinks'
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
  '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /><path d="M15 18l-6-6 6-6" /></svg>'

const GITHUB_ICON_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>'
const LINKEDIN_ICON_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>'

function createBreadcrumb(parent: HTMLElement) {
  const link = createElement('a', 'tp-breadcrumb', parent) as HTMLAnchorElement
  link.href = HOME_URL
  link.innerHTML = `${BACK_CHEVRON_SVG}<span>tiberiusgh.com</span>`
}

function createSocialLink(parent: HTMLElement, url: string, label: string, iconSvg: string) {
  const link = createElement('a', 'tp-social-link', parent) as HTMLAnchorElement
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.title = label
  link.setAttribute('aria-label', label)
  link.innerHTML = iconSvg
}

function createAuthorLinks(parent: HTMLElement) {
  const authorLinks = createElement('div', 'tp-author-links', parent)
  createBreadcrumb(authorLinks)
  const socialLinks = createElement('div', 'tp-social-links', authorLinks)
  createSocialLink(socialLinks, REPOSITORY_URL, t('hud.githubLink'), GITHUB_ICON_SVG)
  createSocialLink(socialLinks, LINKEDIN_URL, t('hud.linkedinLink'), LINKEDIN_ICON_SVG)
}

function isCompactScreen() {
  return window.matchMedia('(max-width: 700px), (max-height: 500px)').matches
}

export function createHud(container: HTMLElement, quests: QuestDefinition[]) {
  createAuthorLinks(container)
  const checklist = createElement('div', 'tp-checklist', container)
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
