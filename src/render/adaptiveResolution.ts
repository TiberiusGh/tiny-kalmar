const WINDOW_SECONDS = 2
const LOW_FPS = 30
const HIGH_FPS = 58
const STEP = 0.1
const MIN_MULTIPLIER = 0.6
const MAX_MULTIPLIER = 1.0
const MAX_DIRECTION_CHANGES = 4
const LONG_FRAME_SECONDS = 1

export function createAdaptiveResolution(options: { onMultiplierChange: (multiplier: number) => void }) {
  let multiplier = MAX_MULTIPLIER
  let lastDirection = 0
  let directionChanges = 0
  let windowSeconds = 0
  let windowFrames = 0

  function resetWindow() {
    windowSeconds = 0
    windowFrames = 0
  }

  function directionFor(framesPerSecond: number) {
    if (framesPerSecond < LOW_FPS && multiplier > MIN_MULTIPLIER) return -1
    if (framesPerSecond >= HIGH_FPS && multiplier < MAX_MULTIPLIER) return 1
    return 0
  }

  function adjust(direction: number) {
    if (lastDirection !== 0 && direction !== lastDirection) directionChanges += 1
    lastDirection = direction
    const adjusted = multiplier + direction * STEP
    multiplier = Math.round(Math.min(MAX_MULTIPLIER, Math.max(MIN_MULTIPLIER, adjusted)) * 10) / 10
    options.onMultiplierChange(multiplier)
  }

  function recordFrame(frameSeconds: number) {
    if (directionChanges >= MAX_DIRECTION_CHANGES) return
    if (frameSeconds > LONG_FRAME_SECONDS) return resetWindow()

    windowSeconds += frameSeconds
    windowFrames += 1
    if (windowSeconds < WINDOW_SECONDS) return

    const direction = directionFor(windowFrames / windowSeconds)
    resetWindow()
    if (direction === 0) return
    adjust(direction)
  }

  return {
    recordFrame,
    get multiplier() {
      return multiplier
    },
  }
}
