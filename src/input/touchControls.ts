import { createElement } from '../gameplay/dom'
import { t } from '../i18n'
import { idleMovement, type MovementInput } from './keyboard'
import { isTouchDevice } from './touchDevice'

const OUTLINE = '#2b2a33'
const JUMP_ICON_SVG =
  `<svg viewBox="0 0 32 32" fill="none" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
  '<path d="M9 17 L16 10 L23 17" /><path d="M9 24 L16 17 L23 24" opacity="0.45" /></svg>'
const JOYSTICK_RADIUS_PIXELS = 58
const JOYSTICK_DEADZONE = 0.12
const FULL_WALK_FRACTION = 0.7
const SPRINT_FRACTION = 0.85
const PINCH_RADIUS_PER_PIXEL = 0.02
const JUMP_REQUEST_WINDOW_MS = 120
const JOYSTICK_ZONE_HEIGHT_SHARE_PORTRAIT = 0.33
const JOYSTICK_ZONE_WIDTH_SHARE_PORTRAIT = 0.65
const JOYSTICK_ZONE_HEIGHT_SHARE_LANDSCAPE = 0.45
const JOYSTICK_ZONE_WIDTH_SHARE_LANDSCAPE = 0.33

const TOUCH_STYLES = `
.tp-touch { position: fixed; inset: 0; z-index: 9; pointer-events: none; display: none; user-select: none; -webkit-user-select: none;
  font-family: 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; font-weight: 700; color: ${OUTLINE}; }
html.touch .tp-touch { display: block; }
.tp-touch.blocked { display: none; }

.tp-joystick { position: absolute; left: 0; top: 0; width: ${JOYSTICK_RADIUS_PIXELS * 2}px; height: ${JOYSTICK_RADIUS_PIXELS * 2}px;
  margin: -${JOYSTICK_RADIUS_PIXELS}px 0 0 -${JOYSTICK_RADIUS_PIXELS}px; border: 3px solid ${OUTLINE}; border-radius: 50%;
  background: rgba(255, 250, 240, 0.35); box-shadow: 0 4px 0 ${OUTLINE}; opacity: 0; transition: opacity 0.15s; }
.tp-joystick.active { opacity: 1; }
.tp-joystick-knob { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%;
  background: #fffaf0; border: 3px solid ${OUTLINE}; }

.tp-touch-button { position: absolute; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0; font: inherit;
  font-size: 18px; color: ${OUTLINE}; background: #fffaf0; border: 3px solid ${OUTLINE}; border-radius: 999px; box-shadow: 0 4px 0 ${OUTLINE};
  pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; }
.tp-touch-button:active, .tp-touch-button.pressed { transform: translateY(3px); box-shadow: 0 1px 0 ${OUTLINE}; }
.tp-jump-button { right: calc(20px + env(safe-area-inset-right)); bottom: calc(28px + env(safe-area-inset-bottom)); width: 68px; height: 68px; }
.tp-jump-button svg { width: 34px; height: 34px; display: block; }
.tp-talk-button { right: calc(20px + env(safe-area-inset-right)); bottom: calc(118px + env(safe-area-inset-bottom)); min-width: 92px; height: 60px;
  padding: 0 18px; background: #ffd23f; display: none; }
.tp-talk-button.visible { display: flex; animation: tp-bob 1s ease-in-out infinite; }
`

interface TouchPoint {
  x: number
  y: number
}

function isCanvasTouch(event: PointerEvent) {
  return event.pointerType === 'touch' && event.target instanceof HTMLCanvasElement
}

function isInPortraitJoystickZone(clientX: number, clientY: number): boolean {
  return clientY > window.innerHeight * (1 - JOYSTICK_ZONE_HEIGHT_SHARE_PORTRAIT)
    && clientX < window.innerWidth * JOYSTICK_ZONE_WIDTH_SHARE_PORTRAIT
}

function isInLandscapeJoystickZone(clientX: number, clientY: number): boolean {
  return clientY > window.innerHeight * JOYSTICK_ZONE_HEIGHT_SHARE_LANDSCAPE
    && clientX < window.innerWidth * JOYSTICK_ZONE_WIDTH_SHARE_LANDSCAPE
}

function startsJoystick(clientX: number, clientY: number): boolean {
  const element = document.elementFromPoint(clientX, clientY)
  if (element) {
    const buttonClasses = ['tp-jump-button', 'tp-talk-button']
    for (const buttonClass of buttonClasses) {
      if (element.classList.contains(buttonClass) || element.closest('.' + buttonClass)) {
        return false
      }
    }
  }

  const isPortrait = window.innerHeight > window.innerWidth
  if (isPortrait) return isInPortraitJoystickZone(clientX, clientY)
  return isInLandscapeJoystickZone(clientX, clientY)
}

function distanceBetween(first: TouchPoint, second: TouchPoint) {
  return Math.hypot(first.x - second.x, first.y - second.y)
}

function injectTouchStyles() {
  const style = document.createElement('style')
  style.textContent = TOUCH_STYLES
  document.head.appendChild(style)
}

function createTouchButton(className: string, label: string, parent: HTMLElement, onPress: () => void) {
  const button = createElement('button', `tp-touch-button ${className}`, parent, label)
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    onPress()
  })
  return button
}

export function createTouchControls(options: {
  onOrbit: (deltaX: number, deltaY: number) => void
  onZoom: (radiusDelta: number) => void
  onTalk: () => void
}) {
  injectTouchStyles()
  const root = createElement('div', 'tp-touch', document.body)
  const joystick = createElement('div', 'tp-joystick', root)
  const knob = createElement('div', 'tp-joystick-knob', joystick)

  let joystickPointerId: number | null = null
  let joystickOrigin: TouchPoint = { x: 0, y: 0 }
  let joystickOffset: TouchPoint = { x: 0, y: 0 }
  const cameraPointers = new Map<number, TouchPoint>()
  let lastJumpPressTime = -Infinity

  const jumpButton = createTouchButton('tp-jump-button', '', root, () => {
    lastJumpPressTime = performance.now()
  })
  jumpButton.innerHTML = JUMP_ICON_SVG
  jumpButton.setAttribute('aria-label', 'jump')
  const talkButton = createTouchButton('tp-talk-button', t('touch.talk'), root, options.onTalk)

  function activate() {
    document.documentElement.classList.add('touch')
  }

  if (isTouchDevice()) activate()
  else window.addEventListener('touchstart', activate, { once: true, passive: true })

  function showJoystickAt(point: TouchPoint) {
    joystick.style.transform = `translate(${point.x}px, ${point.y}px)`
    joystick.classList.add('active')
  }

  function moveKnob(offset: TouchPoint) {
    const length = Math.hypot(offset.x, offset.y)
    const scale = length > JOYSTICK_RADIUS_PIXELS ? JOYSTICK_RADIUS_PIXELS / length : 1
    joystickOffset = { x: offset.x * scale, y: offset.y * scale }
    knob.style.transform = `translate(${joystickOffset.x}px, ${joystickOffset.y}px)`
  }

  function releaseJoystick() {
    joystickPointerId = null
    joystickOffset = { x: 0, y: 0 }
    knob.style.transform = ''
    joystick.classList.remove('active')
  }

  function startJoystick(event: PointerEvent) {
    joystickPointerId = event.pointerId
    joystickOrigin = { x: event.clientX, y: event.clientY }
    showJoystickAt(joystickOrigin)
    moveKnob({ x: 0, y: 0 })
  }

  function handlePointerDown(event: PointerEvent) {
    if (!isCanvasTouch(event)) return
    if (joystickPointerId === null && startsJoystick(event.clientX, event.clientY)) return startJoystick(event)
    cameraPointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function pinchDistance() {
    const [first, second] = [...cameraPointers.values()]
    return distanceBetween(first, second)
  }

  function moveCameraPointer(event: PointerEvent) {
    const previous = cameraPointers.get(event.pointerId)
    if (!previous) return
    const distanceBefore = cameraPointers.size === 2 ? pinchDistance() : 0
    cameraPointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (cameraPointers.size === 2) return options.onZoom((distanceBefore - pinchDistance()) * PINCH_RADIUS_PER_PIXEL)
    options.onOrbit(event.clientX - previous.x, event.clientY - previous.y)
  }

  function handlePointerMove(event: PointerEvent) {
    if (event.pointerType !== 'touch') return
    if (event.pointerId === joystickPointerId) {
      return moveKnob({ x: event.clientX - joystickOrigin.x, y: event.clientY - joystickOrigin.y })
    }
    moveCameraPointer(event)
  }

  function handlePointerEnd(event: PointerEvent) {
    cameraPointers.delete(event.pointerId)
    if (event.pointerId === joystickPointerId) releaseJoystick()
  }

  window.addEventListener('pointerdown', handlePointerDown)
  window.addEventListener('pointermove', handlePointerMove)
  window.addEventListener('pointerup', handlePointerEnd)
  window.addEventListener('pointercancel', handlePointerEnd)

  function readMovement(): MovementInput {
    const jumpRequested = performance.now() - lastJumpPressTime < JUMP_REQUEST_WINDOW_MS
    if (jumpRequested) lastJumpPressTime = -Infinity
    const strength = Math.hypot(joystickOffset.x, joystickOffset.y) / JOYSTICK_RADIUS_PIXELS
    if (strength < JOYSTICK_DEADZONE) return { ...idleMovement, jumpRequested }
    const walkStrength = Math.min(strength / FULL_WALK_FRACTION, 1)
    return {
      right: (joystickOffset.x / JOYSTICK_RADIUS_PIXELS / strength) * walkStrength,
      forward: (-joystickOffset.y / JOYSTICK_RADIUS_PIXELS / strength) * walkStrength,
      sprint: strength >= SPRINT_FRACTION,
      jumpRequested,
    }
  }

  function update(frame: { isInputBlocked: boolean; actionLabel: string | undefined }) {
    root.classList.toggle('blocked', frame.isInputBlocked)
    talkButton.classList.toggle('visible', frame.actionLabel !== undefined)
    if (frame.actionLabel !== undefined && talkButton.textContent !== frame.actionLabel) talkButton.textContent = frame.actionLabel
    if (!frame.isInputBlocked) return
    releaseJoystick()
  }

  return { readMovement, update }
}
