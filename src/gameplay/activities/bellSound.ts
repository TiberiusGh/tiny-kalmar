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

let audioContext: AudioContext | undefined

function sharedAudioContext() {
  audioContext ??= new AudioContext()
  return audioContext
}

function strikePartial(context: AudioContext, frequency: number, peakGain: number) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  const startSeconds = context.currentTime
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  envelope.gain.setValueAtTime(SILENT_GAIN, startSeconds)
  envelope.gain.linearRampToValueAtTime(peakGain, startSeconds + ATTACK_SECONDS)
  envelope.gain.exponentialRampToValueAtTime(SILENT_GAIN, startSeconds + RING_SECONDS)
  oscillator.connect(envelope).connect(context.destination)
  oscillator.start(startSeconds)
  oscillator.stop(startSeconds + RING_SECONDS + 0.1)
}

export function ringBell(distanceToBell: number) {
  if (distanceToBell >= BELL_AUDIBLE_DISTANCE) return
  const loudness = 1 - distanceToBell / BELL_AUDIBLE_DISTANCE
  const context = sharedAudioContext()
  if (context.state === 'suspended') void context.resume()
  for (const partial of PARTIALS) strikePartial(context, partial.frequency, partial.gain * loudness * MASTER_GAIN)
}
