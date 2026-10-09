import { Color, type BufferGeometry, type Vector3 } from 'three'
import { groundPatchGeometry } from './groundPatch'
import { directionAtOffset, tangentFrameAt } from './tangentFrame'

export interface Field {
  direction: Vector3
  yaw: number
}

export const FIELD_SIZE = { width: 6.4, length: 9 }
const STRIPE_WIDTH = 0.8
const FIELD_LIFT = 0.06
const ALONG_STEPS = 9
const CROP_COLORS = [
  [new Color('#e9c96b'), new Color('#d9b24c')],
  [new Color('#9ccc58'), new Color('#82b848')],
  [new Color('#c79a63'), new Color('#b4854f')],
]

export function fieldGeometries(field: Field, cropIndex: number): BufferGeometry[] {
  const frame = tangentFrameAt(field.direction, field.yaw)
  const stripeCount = Math.round(FIELD_SIZE.width / STRIPE_WIDTH)
  const cropColors = CROP_COLORS[cropIndex % CROP_COLORS.length]
  return Array.from({ length: stripeCount }, (_, stripe) => {
    const westEdge = -FIELD_SIZE.width / 2 + stripe * STRIPE_WIDTH
    return groundPatchGeometry({
      directionAt: (acrossFraction, alongFraction) =>
        directionAtOffset(frame, westEdge + acrossFraction * STRIPE_WIDTH, (alongFraction - 0.5) * FIELD_SIZE.length),
      acrossSteps: 1,
      alongSteps: ALONG_STEPS,
      lift: FIELD_LIFT,
      color: cropColors[stripe % cropColors.length],
    })
  })
}
