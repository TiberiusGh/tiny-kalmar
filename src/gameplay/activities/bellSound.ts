import { sharedAudio } from '../../audio/audioContext'

const PARTIALS = [
  { frequency: 220, gain: 1 },
  { frequency: 440, gain: 0.6 },
  { frequency: 554, gain: 0.4 },
  { frequency: 880, gain: 0.25 },
]
const RING_SECONDS = 4
const ATTACK_SECONDS = 0.01
const SILENT_GAIN = 0.0001
const MASTER_GAIN = 0.22
export const BELL_AUDIBLE_DISTANCE = 25

function strikePartial(context: AudioContext, master: GainNode, frequency: number, peakGain: number) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  const startSeconds = context.currentTime
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  envelope.gain.setValueAtTime(SILENT_GAIN, startSeconds)
  envelope.gain.linearRampToValueAtTime(peakGain, startSeconds + ATTACK_SECONDS)
  envelope.gain.exponentialRampToValueAtTime(SILENT_GAIN, startSeconds + RING_SECONDS)
  oscillator.connect(envelope).connect(master)
  oscillator.start(startSeconds)
  oscillator.stop(startSeconds + RING_SECONDS + 0.1)
}

export function ringBell(distanceToBell: number) {
  if (distanceToBell >= BELL_AUDIBLE_DISTANCE) return
  const { context, master } = sharedAudio()
  if (!context || !master) return
  const loudness = 1 - distanceToBell / BELL_AUDIBLE_DISTANCE
  for (const partial of PARTIALS) strikePartial(context, master, partial.frequency, partial.gain * loudness * MASTER_GAIN)
}
