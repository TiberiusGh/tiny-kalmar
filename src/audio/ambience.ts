import { noiseBuffer, sharedAudio } from './audioContext'

const WIND_LFO_HERTZ = 0.07
const WIND_FILTER_CENTRE_HERTZ = 550
const WIND_FILTER_SWING_HERTZ = 200
const WIND_BASE_GAIN = 0.015
const WIND_GAIN_PER_STRENGTH = 0.05
const WIND_SMOOTH_SECONDS = 1.5
const GULL_CALLS_PER_SECOND = 0.25
const GULL_NOTE_SECONDS = 0.18
const GULL_SWEEP_SECONDS = 0.3
const GULL_SWEEP_START_HERTZ = 1500
const GULL_SWEEP_PEAK_HERTZ = 2300
const GULL_SWEEP_END_HERTZ = 1200
const GULL_FILTER_QUALITY = 6
const GULL_VOICE_HERTZ = 260
const GULL_PEAK_GAIN = 0.05
const GULL_ATTACK_SECONDS = 0.03
const GULL_MIN_NOTES = 2
const GULL_EXTRA_NOTES = 3
const BIRD_CHIRPS_PER_SECOND = 0.6
const CHIRP_MIN_HERTZ = 3500
const CHIRP_MAX_HERTZ = 5500
const CHIRP_BLIP_SECONDS = 0.05
const CHIRP_GAP_SECONDS = 0.04
const CHIRP_PEAK_GAIN = 0.025
const CHIRP_ATTACK_SECONDS = 0.01
const CHIRP_MIN_BLIPS = 3
const CHIRP_EXTRA_BLIPS = 4
const PAN_RANGE = 0.8
const STOP_TAIL_SECONDS = 0.05
const SILENCE = 0.0001

function randomBetween(minimum: number, maximum: number) {
  return minimum + Math.random() * (maximum - minimum)
}

function playGullNote(context: AudioContext, destination: AudioNode, gullAmount: number, offsetSeconds: number) {
  const startTime = context.currentTime + offsetSeconds
  const oscillator = context.createOscillator()
  oscillator.type = 'sawtooth'
  oscillator.frequency.value = GULL_VOICE_HERTZ
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = GULL_FILTER_QUALITY
  filter.frequency.setValueAtTime(GULL_SWEEP_START_HERTZ, startTime)
  filter.frequency.linearRampToValueAtTime(GULL_SWEEP_PEAK_HERTZ, startTime + GULL_SWEEP_SECONDS / 2)
  filter.frequency.linearRampToValueAtTime(GULL_SWEEP_END_HERTZ, startTime + GULL_SWEEP_SECONDS)
  const gain = context.createGain()
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(GULL_PEAK_GAIN * gullAmount, startTime + GULL_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + GULL_SWEEP_SECONDS)
  oscillator.connect(filter).connect(gain).connect(destination)
  oscillator.start(startTime)
  oscillator.stop(startTime + GULL_SWEEP_SECONDS + STOP_TAIL_SECONDS)
}

function playGullCall(context: AudioContext, master: GainNode, gullAmount: number) {
  const panner = context.createStereoPanner()
  panner.pan.value = randomBetween(-PAN_RANGE, PAN_RANGE)
  panner.connect(master)
  const noteCount = GULL_MIN_NOTES + Math.floor(Math.random() * GULL_EXTRA_NOTES)
  for (let index = 0; index < noteCount; index += 1) {
    playGullNote(context, panner, gullAmount, index * GULL_NOTE_SECONDS)
  }
}

function playChirpBlip(context: AudioContext, destination: AudioNode, birdAmount: number, offsetSeconds: number) {
  const startTime = context.currentTime + offsetSeconds
  const oscillator = context.createOscillator()
  oscillator.type = 'sine'
  oscillator.frequency.value = randomBetween(CHIRP_MIN_HERTZ, CHIRP_MAX_HERTZ)
  const gain = context.createGain()
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(CHIRP_PEAK_GAIN * birdAmount, startTime + CHIRP_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + CHIRP_BLIP_SECONDS)
  oscillator.connect(gain).connect(destination)
  oscillator.start(startTime)
  oscillator.stop(startTime + CHIRP_BLIP_SECONDS + STOP_TAIL_SECONDS)
}

function playSmallBirdCall(context: AudioContext, master: GainNode, birdAmount: number) {
  const panner = context.createStereoPanner()
  panner.pan.value = randomBetween(-PAN_RANGE, PAN_RANGE)
  panner.connect(master)
  const blipCount = CHIRP_MIN_BLIPS + Math.floor(Math.random() * CHIRP_EXTRA_BLIPS)
  const spacingSeconds = CHIRP_BLIP_SECONDS + CHIRP_GAP_SECONDS
  for (let index = 0; index < blipCount; index += 1) {
    playChirpBlip(context, panner, birdAmount, index * spacingSeconds)
  }
}

export function createAmbience() {
  let windGain: GainNode | undefined

  function startWind(context: AudioContext, master: GainNode) {
    if (windGain) return
    const source = context.createBufferSource()
    source.buffer = noiseBuffer(context)
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = WIND_FILTER_CENTRE_HERTZ
    const filterSwing = context.createGain()
    filterSwing.gain.value = WIND_FILTER_SWING_HERTZ
    const lfo = context.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = WIND_LFO_HERTZ
    lfo.connect(filterSwing).connect(filter.frequency)
    windGain = context.createGain()
    windGain.gain.value = 0
    source.connect(filter).connect(windGain).connect(master)
    source.start()
    lfo.start()
  }

  function update(frame: { deltaSeconds: number; windStrength: number; gullAmount: number; birdAmount: number }) {
    const { context, master } = sharedAudio()
    if (!context || !master) return
    startWind(context, master)
    if (windGain) {
      const targetGain = WIND_BASE_GAIN + WIND_GAIN_PER_STRENGTH * frame.windStrength
      windGain.gain.setTargetAtTime(targetGain, context.currentTime, WIND_SMOOTH_SECONDS)
    }
    if (Math.random() < frame.gullAmount * GULL_CALLS_PER_SECOND * frame.deltaSeconds) {
      playGullCall(context, master, frame.gullAmount)
    }
    if (Math.random() < frame.birdAmount * BIRD_CHIRPS_PER_SECOND * frame.deltaSeconds) {
      playSmallBirdCall(context, master, frame.birdAmount)
    }
  }

  return { update }
}
