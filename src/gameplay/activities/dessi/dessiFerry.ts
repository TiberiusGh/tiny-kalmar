import { Group, Matrix4, Vector3, type Scene } from 'three'
import type { CharacterState } from '../../../character/controller'
import { SEA_RADIUS } from '../../../kalmar/projection'
import type { ActivityName } from '../../../network/protocol'
import type { InteractionPoint } from '../../interactions'
import { orientedBoxObstacle, type Obstacle } from '../../../physics/orientedBoxObstacle'
import { placeCharacter, smoothedProgress } from '../rideMotion'
import { AFT_DECK_POSITION, createDessiModel, DESSI_HULL_BOX } from './dessiModel'
import { dessiDirectionAt, dessiHeadingAt, farjestadenLanding, mainlandLanding, type QuayLanding } from './dessiRoute'

type Berth = 'mainland' | 'farjestaden'

interface Crossing {
  from: Berth
  to: Berth
  elapsedSeconds: number
  carriesPlayer: boolean
}

const CROSSING_SECONDS = 14
const TURN_IN_END = 0.3
const TURN_OUT_START = 0.7
const INTERACTION_RADIUS = 1.4
const BOB_HEIGHT = 0.02
const BOB_HERTZ = 0.4
const ROLL_RADIANS = 0.02
const ROLL_HERTZ = 0.3
const LAND_FACING_INLAND = -1

function smoothStep(value: number, start: number, end: number) {
  const fraction = Math.min(1, Math.max(0, (value - start) / (end - start)))
  return fraction * fraction * (3 - 2 * fraction)
}

function turnTowards(from: Vector3, to: Vector3, up: Vector3, weight: number) {
  const angle = Math.atan2(from.clone().cross(to).dot(up), from.dot(to))
  return from.clone().applyAxisAngle(up, angle * weight)
}

function routeFractionOf(berth: Berth) {
  return berth === 'mainland' ? 0 : 1
}

function mooredHeading(berth: Berth) {
  return dessiHeadingAt(routeFractionOf(berth))
}

function landingOf(berth: Berth): QuayLanding {
  return berth === 'mainland' ? mainlandLanding : farjestadenLanding
}

function otherBerth(berth: Berth): Berth {
  return berth === 'mainland' ? 'farjestaden' : 'mainland'
}

export function createDessiFerry(options: {
  scene: Scene
  teleport: (target: Vector3) => void
  addObstacle: (obstacle: Obstacle) => void
  announce: (activity: ActivityName) => void
}) {
  const vessel = new Group()
  const bobbing = new Group()
  bobbing.add(createDessiModel())
  vessel.add(bobbing)
  options.scene.add(vessel)

  let moored: Berth = 'mainland'
  let crossing: Crossing | undefined
  let elapsedSeconds = 0

  function poseVessel(fraction: number, heading: Vector3) {
    const direction = dessiDirectionAt(fraction)
    const sideways = heading.clone().cross(direction)
    vessel.position.copy(direction).multiplyScalar(SEA_RADIUS)
    vessel.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(heading, direction, sideways))
    bobbing.position.y = Math.sin(elapsedSeconds * Math.PI * 2 * BOB_HERTZ) * BOB_HEIGHT
    bobbing.rotation.x = Math.sin(elapsedSeconds * Math.PI * 2 * ROLL_HERTZ) * ROLL_RADIANS
    vessel.updateMatrixWorld(true)
  }

  function poseMoored() {
    poseVessel(routeFractionOf(moored), mooredHeading(moored))
  }

  function crossingFractionAndHeading(active: Crossing) {
    const progress = smoothedProgress(active.elapsedSeconds / CROSSING_SECONDS)
    const isForward = active.from === 'mainland'
    const fraction = isForward ? progress : 1 - progress
    const up = dessiDirectionAt(fraction)
    const tangent = isForward ? dessiHeadingAt(fraction) : dessiHeadingAt(fraction).negate()
    const leaving = turnTowards(mooredHeading(active.from), tangent, up, smoothStep(progress, 0, TURN_IN_END))
    const heading = turnTowards(leaving, mooredHeading(active.to), up, smoothStep(progress, TURN_OUT_START, 1))
    return { fraction, heading: heading.sub(up.clone().multiplyScalar(heading.dot(up))).normalize() }
  }

  function carryPlayer(character: CharacterState) {
    const position = bobbing.localToWorld(AFT_DECK_POSITION.clone())
    const forward = new Vector3(1, 0, 0).transformDirection(vessel.matrixWorld)
    placeCharacter(options.teleport, character, position, forward)
  }

  function landPlayer(character: CharacterState, berth: Berth) {
    const landing = landingOf(berth)
    placeCharacter(options.teleport, character, landing.position, landing.facing.clone().multiplyScalar(LAND_FACING_INLAND))
  }

  function beginCrossing(from: Berth, carriesPlayer: boolean) {
    moored = from
    crossing = { from, to: otherBerth(from), elapsedSeconds: 0, carriesPlayer }
  }

  function board(from: Berth) {
    if (crossing) return
    beginCrossing(from, true)
    options.announce(from === 'mainland' ? 'dessiToOland' : 'dessiToKalmar')
  }

  function startRemoteCrossing(from: Berth) {
    if (crossing) return
    beginCrossing(from, false)
  }

  function update(frame: { deltaSeconds: number; character: CharacterState }) {
    elapsedSeconds += frame.deltaSeconds
    if (!crossing) return poseMoored()
    crossing.elapsedSeconds += frame.deltaSeconds
    if (crossing.elapsedSeconds >= CROSSING_SECONDS) return finishCrossing(frame.character, crossing)
    const { fraction, heading } = crossingFractionAndHeading(crossing)
    poseVessel(fraction, heading)
    if (crossing.carriesPlayer) carryPlayer(frame.character)
  }

  function finishCrossing(character: CharacterState, finished: Crossing) {
    moored = finished.to
    crossing = undefined
    poseMoored()
    if (finished.carriesPlayer) landPlayer(character, finished.to)
  }

  const interactionPoints: InteractionPoint[] = [
    {
      position: mainlandLanding.position,
      radius: INTERACTION_RADIUS,
      label: { sv: 'Ta Dessi till Öland', en: 'Take Dessi to Öland' },
      onActivate: () => board('mainland'),
    },
    {
      position: farjestadenLanding.position,
      radius: INTERACTION_RADIUS,
      label: { sv: 'Ta Dessi till Kalmar', en: 'Take Dessi to Kalmar' },
      onActivate: () => board('farjestaden'),
    },
  ]

  options.addObstacle(orientedBoxObstacle({ ...DESSI_HULL_BOX, matrixWorld: () => vessel.matrixWorld, isSolid: () => crossing?.carriesPlayer !== true }))
  poseMoored()
  return {
    interactionPoints,
    update,
    isRiding: () => crossing?.carriesPlayer === true,
    startRemoteCrossing: (towardsOland: boolean) => startRemoteCrossing(towardsOland ? 'mainland' : 'farjestaden'),
  }
}
