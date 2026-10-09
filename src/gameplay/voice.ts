const BLIP_VOLUME = 0.025
const BLIP_SECONDS = 0.07
const PITCH_VARIATION = 0.16

export function createVoice() {
  let audioContext: AudioContext | undefined

  function createContextOnFirstGesture() {
    window.removeEventListener('pointerdown', createContextOnFirstGesture)
    window.removeEventListener('keydown', createContextOnFirstGesture)
    audioContext = new AudioContext()
  }

  window.addEventListener('pointerdown', createContextOnFirstGesture)
  window.addEventListener('keydown', createContextOnFirstGesture)

  function blip(pitch: number) {
    if (!audioContext) return
    if (audioContext.state === 'suspended') void audioContext.resume()
    const startTime = audioContext.currentTime
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.type = 'square'
    oscillator.frequency.value = pitch * (1 - PITCH_VARIATION / 2 + Math.random() * PITCH_VARIATION)
    gain.gain.setValueAtTime(BLIP_VOLUME, startTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + BLIP_SECONDS)
    oscillator.connect(gain).connect(audioContext.destination)
    oscillator.start(startTime)
    oscillator.stop(startTime + BLIP_SECONDS + 0.01)
  }

  return { blip }
}

export type Voice = ReturnType<typeof createVoice>
