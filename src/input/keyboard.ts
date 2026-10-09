export interface MovementInput {
  right: number
  forward: number
  sprint: boolean
  jumpRequested: boolean
}

const MOVEMENT_KEYS = {
  forward: ['KeyW', 'ArrowUp'],
  backward: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
}

const JUMP_REQUEST_WINDOW_MS = 120

export function createKeyboard() {
  const pressedCodes = new Set<string>()
  let lastJumpPressTime = -Infinity

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return
    pressedCodes.add(event.code)
    if (MOVEMENT_KEYS.jump.includes(event.code)) lastJumpPressTime = performance.now()
  })
  window.addEventListener('keyup', (event) => pressedCodes.delete(event.code))
  window.addEventListener('blur', () => pressedCodes.clear())

  const isAnyPressed = (codes: string[]) => codes.some((code) => pressedCodes.has(code))

  function readMovement(): MovementInput {
    const forward = Number(isAnyPressed(MOVEMENT_KEYS.forward)) - Number(isAnyPressed(MOVEMENT_KEYS.backward))
    const right = Number(isAnyPressed(MOVEMENT_KEYS.right)) - Number(isAnyPressed(MOVEMENT_KEYS.left))
    const jumpRequested = performance.now() - lastJumpPressTime < JUMP_REQUEST_WINDOW_MS
    if (jumpRequested) lastJumpPressTime = -Infinity
    return { right, forward, sprint: isAnyPressed(MOVEMENT_KEYS.sprint), jumpRequested }
  }

  return { readMovement }
}

export const idleMovement: MovementInput = { right: 0, forward: 0, sprint: false, jumpRequested: false }
