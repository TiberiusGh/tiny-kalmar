import { noiseBuffer, sharedAudio } from './audioContext'

export type FootstepSurface = 'stone' | 'grass' | 'gravel' | 'sand'

const STRIDE_UNITS = 0.62
const ATTACK_SECONDS = 0.004
const MIN_PLAYBACK_RATE = 0.9
const MAX_PLAYBACK_RATE = 1.1
const GAIN_VARIATION = 0.15
const LEFT_RIGHT_PITCH_STEP = 0.04
const ECHO_GAIN_SCALE = 0.6
const STOP_TAIL_SECONDS = 0.02
const SILENCE = 0.0001

interface SurfaceRecipe {
  filterType: BiquadFilterType
  filterHertz: number
  filterQuality: number
  decaySeconds: number
  peakGain: number
  echoSeconds: number
}

const SURFACE_RECIPES: Record<FootstepSurface, SurfaceRecipe> = {
  stone: { filterType: 'highpass', filterHertz: 1800, filterQuality: 0.7, decaySeconds: 0.06, peakGain: 0.11, echoSeconds: 0 },
  gravel: { filterType: 'bandpass', filterHertz: 2600, filterQuality: 0.8, decaySeconds: 0.11, peakGain: 0.13, echoSeconds: 0.03 },
  grass: { filterType: 'lowpass', filterHertz: 1200, filterQuality: 0.7, decaySeconds: 0.13, peakGain: 0.07, echoSeconds: 0 },
  sand: { filterType: 'lowpass', filterHertz: 700, filterQuality: 0.7, decaySeconds: 0.16, peakGain: 0.08, echoSeconds: 0 },
}

function randomBetween(minimum: number, maximum: number) {
  return minimum + Math.random() * (maximum - minimum)
}

function playBurst(
  context: AudioContext,
  destination: AudioNode,
  recipe: SurfaceRecipe,
  offsetSeconds: number,
  gainScale: number,
  playbackRate: number,
) {
  const startTime = context.currentTime + offsetSeconds
  const source = context.createBufferSource()
  source.buffer = noiseBuffer(context)
  source.playbackRate.value = playbackRate
  const filter = context.createBiquadFilter()
  filter.type = recipe.filterType
  filter.frequency.value = recipe.filterHertz
  filter.Q.value = recipe.filterQuality
  const gain = context.createGain()
  const peak = recipe.peakGain * gainScale * randomBetween(1 - GAIN_VARIATION, 1 + GAIN_VARIATION)
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(peak, startTime + ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + recipe.decaySeconds)
  source.connect(filter).connect(gain).connect(destination)
  source.start(startTime)
  source.stop(startTime + recipe.decaySeconds + STOP_TAIL_SECONDS)
}

export function createFootsteps() {
  let walkedDistance = 0
  let stepIndex = 0

  function playStep(surface: FootstepSurface) {
    const { context, master } = sharedAudio()
    if (!context || !master) return
    const recipe = SURFACE_RECIPES[surface]
    const side = stepIndex % 2 === 0 ? -1 : 1
    const playbackRate = randomBetween(MIN_PLAYBACK_RATE, MAX_PLAYBACK_RATE) * (1 + side * LEFT_RIGHT_PITCH_STEP)
    playBurst(context, master, recipe, 0, 1, playbackRate)
    if (recipe.echoSeconds > 0) {
      playBurst(context, master, recipe, recipe.echoSeconds, ECHO_GAIN_SCALE, playbackRate)
    }
    stepIndex += 1
  }

  function update(frame: {
    deltaSeconds: number
    horizontalSpeed: number
    onGround: boolean
    surface: FootstepSurface
  }) {
    if (!frame.onGround) return
    walkedDistance += frame.horizontalSpeed * frame.deltaSeconds
    while (walkedDistance >= STRIDE_UNITS) {
      walkedDistance -= STRIDE_UNITS
      playStep(frame.surface)
    }
  }

  return { update }
}
