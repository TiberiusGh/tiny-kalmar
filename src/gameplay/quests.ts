import type { QuestDefinition, QuestStepDefinition } from './content'

export type QuestProgress = Record<string, boolean[]>

export interface ActiveStep {
  quest: QuestDefinition
  stepIndex: number
  step: QuestStepDefinition
}

const STORAGE_KEY = 'tinyPlanet.quests'

function freshProgress(quests: QuestDefinition[]) {
  const progress: QuestProgress = {}
  for (const quest of quests) progress[quest.id] = quest.steps.map(() => false)
  return progress
}

function matchesContentShape(value: unknown, quests: QuestDefinition[]): value is QuestProgress {
  if (typeof value !== 'object' || value === null) return false
  if (Object.keys(value).length !== quests.length) return false
  const record = value as Record<string, unknown>
  return quests.every((quest) => {
    const stepStates = record[quest.id]
    if (!Array.isArray(stepStates)) return false
    if (stepStates.length !== quest.steps.length) return false
    return stepStates.every((state) => typeof state === 'boolean')
  })
}

function loadProgress(quests: QuestDefinition[]) {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === null) return freshProgress(quests)
    const parsed: unknown = JSON.parse(stored)
    if (!matchesContentShape(parsed, quests)) return freshProgress(quests)
    return parsed
  } catch {
    return freshProgress(quests)
  }
}

function saveProgress(progress: QuestProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    return
  }
}

export function createQuestLog(quests: QuestDefinition[]) {
  const progress = loadProgress(quests)

  function activeStepOf(quest: QuestDefinition): ActiveStep | undefined {
    const stepIndex = progress[quest.id].indexOf(false)
    if (stepIndex < 0) return undefined
    return { quest, stepIndex, step: quest.steps[stepIndex] }
  }

  function activeStepFor(npcId: string) {
    for (const quest of quests) {
      const activeStep = activeStepOf(quest)
      if (activeStep?.step.npcId === npcId) return activeStep
    }
    return undefined
  }

  function isQuestComplete(quest: QuestDefinition) {
    return progress[quest.id].every(Boolean)
  }

  function completeStep(activeStep: ActiveStep) {
    progress[activeStep.quest.id][activeStep.stepIndex] = true
    saveProgress(progress)
    return {
      questCompleted: isQuestComplete(activeStep.quest),
      allCompleted: quests.every(isQuestComplete),
    }
  }

  return { progress, activeStepFor, completeStep }
}
