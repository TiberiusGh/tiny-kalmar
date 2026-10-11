import type { Vector3 } from 'three'
import { createAmbience } from './ambience'
import { createFootsteps, type FootstepSurface } from './footsteps'
import { createMusic } from './music'
import { isMuted, setMuted } from './audioContext'

const AMBIENCE_SAMPLE_SECONDS = 0.25
const MUTE_KEY_CODE = 'KeyM'
const MUTE_BUTTON_STYLE_ID = 'mute-button-style'

const UNMUTED_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2b2a33" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.8a9 9 0 0 1 0 12.4"/></svg>`
const MUTED_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2b2a33" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M16 9.5l5 5"/><path d="M21 9.5l-5 5"/></svg>`

const MUTE_BUTTON_CSS = `
.mute-button {
  position: fixed;
  bottom: 16px;
  right: 72px;
  width: 46px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: #fffaf0;
  border: 3px solid #2b2a33;
  box-shadow: 0 3px 0 #2b2a33;
  border-radius: 50%;
  cursor: pointer;
  z-index: 10;
}
html.touch .mute-button {
  top: calc(140px + env(safe-area-inset-top));
  right: calc(12px + env(safe-area-inset-right));
  bottom: auto;
}
`

interface AmbienceAmounts {
  windStrength: number
  gullAmount: number
  birdAmount: number
}

function injectMuteButtonStyles() {
  if (document.getElementById(MUTE_BUTTON_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = MUTE_BUTTON_STYLE_ID
  style.textContent = MUTE_BUTTON_CSS
  document.head.appendChild(style)
}

function renderMuteButton(button: HTMLButtonElement) {
  button.innerHTML = isMuted() ? MUTED_ICON : UNMUTED_ICON
}

function toggleMute(button: HTMLButtonElement) {
  setMuted(!isMuted())
  renderMuteButton(button)
}

export function createMuteButton(): HTMLButtonElement {
  injectMuteButtonStyles()
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'mute-button'
  button.setAttribute('aria-label', 'Ljud / Sound')
  renderMuteButton(button)
  button.addEventListener('click', () => toggleMute(button))
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return
    if (event.code === MUTE_KEY_CODE) toggleMute(button)
  })
  document.body.appendChild(button)
  return button
}

export function createSoundscape(options: {
  footstepSurfaceAt(position: Vector3): FootstepSurface
  ambienceAmountsAt(position: Vector3): AmbienceAmounts
}) {
  const footsteps = createFootsteps()
  const ambience = createAmbience()
  const music = createMusic()
  let ambienceTimer = 0
  let ambienceAmounts: AmbienceAmounts = { windStrength: 0, gullAmount: 0, birdAmount: 0 }

  function update(frame: {
    deltaSeconds: number
    position: Vector3
    horizontalSpeed: number
    inAir: boolean
  }) {
    footsteps.update({
      deltaSeconds: frame.deltaSeconds,
      horizontalSpeed: frame.horizontalSpeed,
      onGround: !frame.inAir,
      surface: options.footstepSurfaceAt(frame.position),
    })
    ambienceTimer -= frame.deltaSeconds
    if (ambienceTimer <= 0) {
      ambienceTimer = AMBIENCE_SAMPLE_SECONDS
      ambienceAmounts = options.ambienceAmountsAt(frame.position)
    }
    ambience.update({ deltaSeconds: frame.deltaSeconds, ...ambienceAmounts })
    music.update(frame.deltaSeconds)
  }

  return { update }
}
