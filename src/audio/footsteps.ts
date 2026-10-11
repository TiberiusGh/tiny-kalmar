import { noiseBuffer, sharedAudio } from './audioContext'

export type FootstepSurface = 'stone' | 'grass' | 'gravel' | 'sand' | 'water'

const STRIDE_UNITS = 0.62
const SLOW_SPEED = 1.6
const RUN_SPEED = 4
const SLOW_SPEED_GAIN = 0.7
const FULL_SPEED_GAIN = 1
const THUD_GLIDE_SECONDS = 0.06
const THUD_ATTACK_SECONDS = 0.005
const TEXTURE_ATTACK_SECONDS = 0.008
const SILENCE = 0.0001
const STOP_TAIL_SECONDS = 0.02
const THUD_PITCH_VARIATION = 0.08
const TEXTURE_RATE_MIN = 0.85
const TEXTURE_RATE_MAX = 1.15
const STEP_GAIN_MIN = 0.85
const STEP_GAIN_MAX = 1
const RIGHT_FOOT_PITCH_SCALE = 0.97
const WATER_SPLASH_HERTZ = 1400
const WATER_SPLASH_QUALITY = 0.7
const WATER_SPLASH_ATTACK_SECONDS = 0.01
const WATER_SPLASH_PEAK_GAIN = 0.03
const WATER_SPLASH_DECAY_SECONDS = 0.22
const WATER_BLOOP_START_HERTZ = 420
const WATER_BLOOP_END_HERTZ = 180
const WATER_BLOOP_GLIDE_SECONDS = 0.09
const WATER_BLOOP_PEAK_GAIN = 0.012
const WATER_BLOOP_DECAY_SECONDS = 0.12

interface SurfaceRecipe {
  thudStartHertz: number
  thudEndHertz: number
  thudPeakGain: number
  thudDecaySeconds: number
  textureFilterType: BiquadFilterType
  textureHertz: number
  textureQuality: number
  texturePeakGain: number
  textureDecaySeconds: number
  textureEchoGainScale: number
  textureEchoDelaySeconds: number
}

type GroundSurface = Exclude<FootstepSurface, 'water'>

const SURFACE_RECIPES: Record<GroundSurface, SurfaceRecipe> = {
  stone: {
    thudStartHertz: 150,
    thudEndHertz: 70,
    thudPeakGain: 0.05,
    thudDecaySeconds: 0.07,
    textureFilterType: 'bandpass',
    textureHertz: 3200,
    textureQuality: 1.2,
    texturePeakGain: 0.012,
    textureDecaySeconds: 0.03,
    textureEchoGainScale: 0,
    textureEchoDelaySeconds: 0,
  },
  grass: {
    thudStartHertz: 110,
    thudEndHertz: 55,
    thudPeakGain: 0.035,
    thudDecaySeconds: 0.09,
    textureFilterType: 'lowpass',
    textureHertz: 900,
    textureQuality: 0.7,
    texturePeakGain: 0.014,
    textureDecaySeconds: 0.12,
    textureEchoGainScale: 0,
    textureEchoDelaySeconds: 0,
  },
  gravel: {
    thudStartHertz: 130,
    thudEndHertz: 60,
    thudPeakGain: 0.04,
    thudDecaySeconds: 0.08,
    textureFilterType: 'bandpass',
    textureHertz: 1800,
    textureQuality: 0.7,
    texturePeakGain: 0.02,
    textureDecaySeconds: 0.09,
    textureEchoGainScale: 0.6,
    textureEchoDelaySeconds: 0.025,
  },
  sand: {
    thudStartHertz: 100,
    thudEndHertz: 50,
    thudPeakGain: 0.03,
    thudDecaySeconds: 0.1,
    textureFilterType: 'lowpass',
    textureHertz: 600,
    textureQuality: 0.7,
    texturePeakGain: 0.012,
    textureDecaySeconds: 0.14,
    textureEchoGainScale: 0,
    textureEchoDelaySeconds: 0,
  },
}

function randomBetween(minimum: number, maximum: number) {
  return minimum + Math.random() * (maximum - minimum)
}

function clampToUnit(value: number) {
  if (value < 0) return 0
  if (value > 1) return 1
  return value
}

function speedToGain(horizontalSpeed: number) {
  if (horizontalSpeed <= SLOW_SPEED) return SLOW_SPEED_GAIN
  const progress = clampToUnit((horizontalSpeed - SLOW_SPEED) / (RUN_SPEED - SLOW_SPEED))
  return SLOW_SPEED_GAIN + (FULL_SPEED_GAIN - SLOW_SPEED_GAIN) * progress
}

function scheduleThud(
  context: AudioContext,
  destination: AudioNode,
  recipe: SurfaceRecipe,
  startTime: number,
  pitchScale: number,
  gainScale: number,
) {
  const oscillator = context.createOscillator()
  oscillator.type = 'sine'
  const startHertz = recipe.thudStartHertz * pitchScale
  const endHertz = recipe.thudEndHertz * pitchScale
  oscillator.frequency.setValueAtTime(startHertz, startTime)
  oscillator.frequency.exponentialRampToValueAtTime(endHertz, startTime + THUD_GLIDE_SECONDS)
  const gain = context.createGain()
  const peak = recipe.thudPeakGain * gainScale
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(peak, startTime + THUD_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + recipe.thudDecaySeconds)
  oscillator.connect(gain).connect(destination)
  oscillator.start(startTime)
  oscillator.stop(startTime + recipe.thudDecaySeconds + STOP_TAIL_SECONDS)
}

function scheduleTexture(
  context: AudioContext,
  destination: AudioNode,
  recipe: SurfaceRecipe,
  startTime: number,
  playbackRate: number,
  gainScale: number,
) {
  const source = context.createBufferSource()
  source.buffer = noiseBuffer(context)
  source.playbackRate.value = playbackRate
  const filter = context.createBiquadFilter()
  filter.type = recipe.textureFilterType
  filter.frequency.value = recipe.textureHertz
  filter.Q.value = recipe.textureQuality
  const gain = context.createGain()
  const peak = recipe.texturePeakGain * gainScale
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(peak, startTime + TEXTURE_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + recipe.textureDecaySeconds)
  source.connect(filter).connect(gain).connect(destination)
  source.start(startTime)
  source.stop(startTime + recipe.textureDecaySeconds + STOP_TAIL_SECONDS)
}

function scheduleSplashNoise(
  context: AudioContext,
  destination: AudioNode,
  startTime: number,
  playbackRate: number,
) {
  const source = context.createBufferSource()
  source.buffer = noiseBuffer(context)
  source.playbackRate.value = playbackRate
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = WATER_SPLASH_HERTZ
  filter.Q.value = WATER_SPLASH_QUALITY
  const gain = context.createGain()
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(WATER_SPLASH_PEAK_GAIN, startTime + WATER_SPLASH_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + WATER_SPLASH_DECAY_SECONDS)
  source.connect(filter).connect(gain).connect(destination)
  source.start(startTime)
  source.stop(startTime + WATER_SPLASH_DECAY_SECONDS + STOP_TAIL_SECONDS)
}

function scheduleBloop(
  context: AudioContext,
  destination: AudioNode,
  startTime: number,
  pitchScale: number,
) {
  const oscillator = context.createOscillator()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(WATER_BLOOP_START_HERTZ * pitchScale, startTime)
  oscillator.frequency.exponentialRampToValueAtTime(
    WATER_BLOOP_END_HERTZ * pitchScale,
    startTime + WATER_BLOOP_GLIDE_SECONDS,
  )
  const gain = context.createGain()
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(WATER_BLOOP_PEAK_GAIN, startTime + THUD_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + WATER_BLOOP_DECAY_SECONDS)
  oscillator.connect(gain).connect(destination)
  oscillator.start(startTime)
  oscillator.stop(startTime + WATER_BLOOP_DECAY_SECONDS + STOP_TAIL_SECONDS)
}

function scheduleGroundStep(
  context: AudioContext,
  destination: AudioNode,
  recipe: SurfaceRecipe,
  startTime: number,
  footPitchScale: number,
) {
  const thudPitchScale = footPitchScale * randomBetween(1 - THUD_PITCH_VARIATION, 1 + THUD_PITCH_VARIATION)
  const texturePlaybackRate = footPitchScale * randomBetween(TEXTURE_RATE_MIN, TEXTURE_RATE_MAX)
  scheduleThud(context, destination, recipe, startTime, thudPitchScale, 1)
  scheduleTexture(context, destination, recipe, startTime, texturePlaybackRate, 1)
  if (recipe.textureEchoGainScale > 0) {
    scheduleTexture(
      context,
      destination,
      recipe,
      startTime + recipe.textureEchoDelaySeconds,
      texturePlaybackRate,
      recipe.textureEchoGainScale,
    )
  }
}

function scheduleWaterStep(
  context: AudioContext,
  destination: AudioNode,
  startTime: number,
  footPitchScale: number,
) {
  const splashPlaybackRate = footPitchScale * randomBetween(TEXTURE_RATE_MIN, TEXTURE_RATE_MAX)
  const bloopPitchScale = footPitchScale * randomBetween(1 - THUD_PITCH_VARIATION, 1 + THUD_PITCH_VARIATION)
  scheduleSplashNoise(context, destination, startTime, splashPlaybackRate)
  scheduleBloop(context, destination, startTime, bloopPitchScale)
}

export function createFootsteps() {
  let walkedDistance = 0
  let stepIndex = 0

  function playStep(surface: FootstepSurface, horizontalSpeed: number) {
    const { context, master } = sharedAudio()
    if (!context || !master) return
    const footPitchScale = stepIndex % 2 === 0 ? 1 : RIGHT_FOOT_PITCH_SCALE
    const stepGain = context.createGain()
    stepGain.gain.value = randomBetween(STEP_GAIN_MIN, STEP_GAIN_MAX) * speedToGain(horizontalSpeed)
    stepGain.connect(master)
    const startTime = context.currentTime
    if (surface === 'water') {
      scheduleWaterStep(context, stepGain, startTime, footPitchScale)
    } else {
      scheduleGroundStep(context, stepGain, SURFACE_RECIPES[surface], startTime, footPitchScale)
    }
    stepIndex += 1
  }

  function update(frame: {
    deltaSeconds: number
    horizontalSpeed: number
    onGround: boolean
    surface: FootstepSurface
  }) {
    if (!frame.onGround && frame.surface !== 'water') return
    walkedDistance += frame.horizontalSpeed * frame.deltaSeconds
    while (walkedDistance >= STRIDE_UNITS) {
      walkedDistance -= STRIDE_UNITS
      playStep(frame.surface, frame.horizontalSpeed)
    }
  }

  return { update }
}
