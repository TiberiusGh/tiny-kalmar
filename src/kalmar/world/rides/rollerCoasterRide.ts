import { Color, Group, Matrix4 } from 'three'
import { blob, box, mergedPart, partMesh } from '../creatures/creatureParts'
import { LAND_TOP_RADIUS } from '../../projection'
import type { SurfaceMapping } from '../../surfaceMapping'
import { TRACK_HALF_THICKNESS } from '../pockets/farjestaden/rollerCoaster'
import { poseAtDistance, speedAtHeight, wrappedDistance, type TrackPose } from './coasterTrack'

const CAR_COUNT = 3
const CAR_SPACING = 0.42
const TANGENT_PROBE_DISTANCE = 0.15
const START_DISTANCE = 3

const COLORS = {
  shell: new Color('#4fa7d9'),
  stripe: new Color('#f5c542'),
  seat: new Color('#2d3b4a'),
  skin: new Color('#f0c9a4'),
  shirts: [new Color('#d9544c'), new Color('#7bbf5a'), new Color('#f06a8b'), new Color('#f5f1e6')],
}

function carGeometry(carIndex: number) {
  const shirt = (rider: number) => COLORS.shirts[(carIndex * 2 + rider) % COLORS.shirts.length]
  return mergedPart([
    box(COLORS.shell, [0.17, 0.045, 0.1], [0, 0.07, 0]),
    box(COLORS.stripe, [0.172, 0.012, 0.102], [0, 0.085, 0]),
    blob(COLORS.shell, [0.1, 0.06, 0.1], [0.2, 0.09, 0]),
    box(COLORS.seat, [0.015, 0.06, 0.09], [-0.15, 0.17, 0]),
    box(COLORS.seat, [0.15, 0.025, 0.09], [-0.01, 0.025, 0]),
    ...[-1, 1].flatMap((side) => [
      blob(shirt(side > 0 ? 1 : 0), [0.05, 0.06, 0.04], [-0.04, 0.19, side * 0.05]),
      blob(COLORS.skin, [0.035, 0.035, 0.035], [-0.04, 0.275, side * 0.05]),
    ]),
  ])
}

function groundPosition(mapping: SurfaceMapping, pose: TrackPose) {
  return mapping.directionAt(pose.point).multiplyScalar(LAND_TOP_RADIUS + pose.height + TRACK_HALF_THICKNESS)
}

function orientationAt(mapping: SurfaceMapping, distance: number) {
  const behind = groundPosition(mapping, poseAtDistance(distance - TANGENT_PROBE_DISTANCE))
  const ahead = groundPosition(mapping, poseAtDistance(distance + TANGENT_PROBE_DISTANCE))
  const forward = ahead.sub(behind).normalize()
  const up = groundPosition(mapping, poseAtDistance(distance)).normalize()
  up.addScaledVector(forward, -up.dot(forward)).normalize()
  return new Matrix4().makeBasis(forward, up, forward.clone().cross(up))
}

export function createRollerCoasterTrain(mapping: SurfaceMapping) {
  const group = new Group()
  group.name = 'roller-coaster-train'
  const cars = Array.from({ length: CAR_COUNT }, (_, index) => partMesh(`coaster-car-${index}`, carGeometry(index)))
  group.add(...cars)
  let leadDistance = START_DISTANCE

  function placeCars() {
    cars.forEach((car, index) => {
      const distance = leadDistance - index * CAR_SPACING
      car.position.copy(groundPosition(mapping, poseAtDistance(distance)))
      car.quaternion.setFromRotationMatrix(orientationAt(mapping, distance))
    })
  }

  placeCars()
  return {
    group,
    cars,
    update(deltaSeconds: number) {
      leadDistance = wrappedDistance(leadDistance + speedAtHeight(poseAtDistance(leadDistance).height) * deltaSeconds)
      placeCars()
    },
  }
}
