import { sharedAudio } from '../audio/audioContext'

const BLIP_VOLUME = 0.025
const BLIP_SECONDS = 0.07
const PITCH_VARIATION = 0.16

export function createVoice() {
  function blip(pitch: number) {
    const { context, master } = sharedAudio()
    if (!context || !master) return
    const startTime = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'square'
    oscillator.frequency.value = pitch * (1 - PITCH_VARIATION / 2 + Math.random() * PITCH_VARIATION)
    gain.gain.setValueAtTime(BLIP_VOLUME, startTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + BLIP_SECONDS)
    oscillator.connect(gain).connect(master)
    oscillator.start(startTime)
    oscillator.stop(startTime + BLIP_SECONDS + 0.01)
  }

  return { blip }
}

export type Voice = ReturnType<typeof createVoice>
