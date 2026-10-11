import type { Vector3 } from 'three'
import type { SignLabel } from './pocketKit'
import type { LocalSpace } from './propShapes'

const LABEL_LIFT = 0.012

interface FaceLabelSpec {
  text: string
  along: number
  across: number
  height: number
  faceAlong: number
  faceAcross: number
  width: number
  style: SignLabel['style']
}

function upwardAt(position: Vector3) {
  return position.clone().normalize()
}

function outwardAt(space: LocalSpace, position: Vector3, spec: FaceLabelSpec, up: Vector3) {
  const outward = space.position(spec.along + spec.faceAlong, spec.across + spec.faceAcross, spec.height).sub(position)
  return outward.addScaledVector(up, -outward.dot(up)).normalize()
}

export function addFaceLabel(labels: SignLabel[], space: LocalSpace, spec: FaceLabelSpec) {
  const surface = space.position(spec.along, spec.across, spec.height)
  const up = upwardAt(surface)
  const normal = outwardAt(space, surface, spec, up)
  labels.push({ text: spec.text, position: surface.addScaledVector(normal, LABEL_LIFT), normal, up, width: spec.width, style: spec.style })
}

export function headingToward(from: [number, number], to: [number, number]) {
  return (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
}
