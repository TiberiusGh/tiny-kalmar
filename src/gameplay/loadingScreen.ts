import { t } from '../i18n'

const FADE_MILLISECONDS = 500

export type LoadingStage = 'planet' | 'town' | 'animals' | 'townsfolk' | 'finishing'

const PROGRESS_AT_STAGE_START: Record<LoadingStage, number> = {
  planet: 0.1,
  town: 0.2,
  animals: 0.5,
  townsfolk: 0.6,
  finishing: 0.9,
}

function afterNextPaint() {
  if (document.hidden) return Promise.resolve()
  return new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
}

export function createLoadingScreen() {
  const root = document.getElementById('loading')!
  const stageText = root.querySelector<HTMLElement>('.loading-stage')!
  const barFill = root.querySelector<HTMLElement>('.loading-bar-fill')!

  function showProgress(share: number) {
    barFill.style.transform = `scaleX(${share})`
  }

  async function showStage(stage: LoadingStage) {
    stageText.textContent = t(`loading.${stage}`)
    showProgress(PROGRESS_AT_STAGE_START[stage])
    await afterNextPaint()
  }

  function finish() {
    showProgress(1)
    root.classList.add('loading-done')
    setTimeout(() => root.remove(), FADE_MILLISECONDS)
  }

  return { showStage, finish }
}
