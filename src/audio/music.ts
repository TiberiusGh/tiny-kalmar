import { sharedAudio } from './audioContext'

const BEAT_SECONDS = 0.75
const PLUCK_CHANCE = 0.55
const PLUCK_PEAK_GAIN = 0.035
const PLUCK_DECAY_SECONDS = 1.2
const PLUCK_ATTACK_SECONDS = 0.01
const PLUCK_FILTER_HERTZ = 2400
const PAD_CHANGE_EVERY_BEATS = 8
const PAD_PEAK_GAIN = 0.012
const PAD_FADE_SECONDS = 1.5
const PITCH_STEP_MINIMUM = 1
const PITCH_STEP_MAXIMUM = 2
const STOP_TAIL_SECONDS = 0.05
const SILENCE = 0.0001

const PENTATONIC_HERTZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]

const PAD_CHORDS = [
  [130.81, 164.81, 196.0],
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 293.66],
]

interface PadChord {
  oscillators: OscillatorNode[]
  gain: GainNode
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

function playPluck(context: AudioContext, master: GainNode, hertz: number) {
  const startTime = context.currentTime
  const oscillator = context.createOscillator()
  oscillator.type = 'triangle'
  oscillator.frequency.value = hertz
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = PLUCK_FILTER_HERTZ
  const gain = context.createGain()
  gain.gain.setValueAtTime(SILENCE, startTime)
  gain.gain.linearRampToValueAtTime(PLUCK_PEAK_GAIN, startTime + PLUCK_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + PLUCK_DECAY_SECONDS)
  oscillator.connect(filter).connect(gain).connect(master)
  oscillator.start(startTime)
  oscillator.stop(startTime + PLUCK_DECAY_SECONDS + STOP_TAIL_SECONDS)
}

function startPadChord(context: AudioContext, master: GainNode, hertzList: number[], startTime: number): PadChord {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0, startTime)
  gain.gain.linearRampToValueAtTime(PAD_PEAK_GAIN, startTime + PAD_FADE_SECONDS)
  gain.connect(master)
  const oscillators = hertzList.map((hertz) => {
    const oscillator = context.createOscillator()
    oscillator.type = 'sine'
    oscillator.frequency.value = hertz
    oscillator.connect(gain)
    oscillator.start(startTime)
    return oscillator
  })
  return { oscillators, gain }
}

function stopPadChord(chord: PadChord, startTime: number) {
  chord.gain.gain.cancelScheduledValues(startTime)
  chord.gain.gain.setValueAtTime(chord.gain.gain.value, startTime)
  chord.gain.gain.linearRampToValueAtTime(0, startTime + PAD_FADE_SECONDS)
  for (const oscillator of chord.oscillators) {
    oscillator.stop(startTime + PAD_FADE_SECONDS + STOP_TAIL_SECONDS)
  }
}

export function createMusic() {
  let beatTimer = 0
  let beatCount = 0
  let pluckIndex = 2
  let chordIndex = 0
  let activeChord: PadChord | undefined
  let hasStartedPad = false

  function advancePluckIndex() {
    const direction = Math.random() < 0.5 ? -1 : 1
    const distance = PITCH_STEP_MINIMUM + Math.floor(Math.random() * PITCH_STEP_MAXIMUM)
    pluckIndex = clamp(pluckIndex + direction * distance, 0, PENTATONIC_HERTZ.length - 1)
  }

  function advancePad(context: AudioContext, master: GainNode) {
    const startTime = context.currentTime
    if (activeChord) stopPadChord(activeChord, startTime)
    activeChord = startPadChord(context, master, PAD_CHORDS[chordIndex], startTime)
    chordIndex = (chordIndex + 1) % PAD_CHORDS.length
  }

  function playBeat(context: AudioContext, master: GainNode) {
    beatCount += 1
    if (Math.random() < PLUCK_CHANCE) {
      advancePluckIndex()
      playPluck(context, master, PENTATONIC_HERTZ[pluckIndex])
    }
    if (beatCount % PAD_CHANGE_EVERY_BEATS === 0) advancePad(context, master)
  }

  function update(deltaSeconds: number) {
    const { context, master } = sharedAudio()
    if (!context || !master) return
    if (!hasStartedPad) {
      hasStartedPad = true
      advancePad(context, master)
    }
    beatTimer += deltaSeconds
    while (beatTimer >= BEAT_SECONDS) {
      beatTimer -= BEAT_SECONDS
      playBeat(context, master)
    }
  }

  return { update }
}
