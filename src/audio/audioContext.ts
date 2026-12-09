const MUTED_STORAGE_KEY = 'tiny-kalmar-muted'
const MUTE_RAMP_SECONDS = 0.2
const NOISE_SECONDS = 1

let audioContext: AudioContext | undefined
let master: GainNode | undefined

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>()

export function isMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function storeMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTED_STORAGE_KEY, String(muted))
  } catch {}
}

export function setMuted(muted: boolean) {
  storeMuted(muted)
  if (!audioContext || !master) return
  const now = audioContext.currentTime
  master.gain.cancelScheduledValues(now)
  master.gain.setValueAtTime(master.gain.value, now)
  master.gain.linearRampToValueAtTime(muted ? 0 : 1, now + MUTE_RAMP_SECONDS)
}

function createMaster() {
  if (!audioContext) return
  master = audioContext.createGain()
  master.gain.value = isMuted() ? 0 : 1
  master.connect(audioContext.destination)
}

function startAudioOnGesture() {
  if (audioContext) {
    if (audioContext.state === 'suspended') void audioContext.resume()
    return
  }
  audioContext = new AudioContext()
  createMaster()
}

function silenceWhileHidden() {
  if (!audioContext || !document.hidden) return
  void audioContext.suspend()
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', startAudioOnGesture)
  window.addEventListener('keydown', startAudioOnGesture)
  document.addEventListener('visibilitychange', silenceWhileHidden)
}

export function sharedAudio(): { context: AudioContext | undefined; master: GainNode | undefined } {
  if (!audioContext || document.hidden) return { context: undefined, master: undefined }
  if (audioContext.state === 'suspended') void audioContext.resume()
  return { context: audioContext, master }
}

export function noiseBuffer(context: AudioContext): AudioBuffer {
  const cached = noiseBuffers.get(context)
  if (cached) return cached
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * NOISE_SECONDS), context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.random() * 2 - 1
  }
  noiseBuffers.set(context, buffer)
  return buffer
}
