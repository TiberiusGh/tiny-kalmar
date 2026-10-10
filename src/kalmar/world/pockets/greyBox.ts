import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { rectangleRing } from '../../buildings/orientedFrame'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addDiscPad, frameAt, PLAZA_LIFT } from '../decor'
import type { PocketKit, PocketParts, WaterBodyDefinition } from '../pocketKit'

const PLAZA_COLOR = new Color('#e8dcc0')
const MARKER_COLOR = new Color('#d9544c')
const PLACE_MARKER_COLOR = new Color('#3f4a52')

export function greyBoxPocket(options: {
  flatRadius: number
  landmarkHeight: number
  places: Record<string, UnitPoint>
  waterBodies?: WaterBodyDefinition[]
}): PocketKit {
  function build(parts: PocketParts) {
    addDiscPad(parts.details, [0, 0], options.flatRadius * 0.6, PLAZA_LIFT, PLAZA_COLOR)
    const landmark = frameAt([0, 0], 1.2, 1.2)
    prism(parts.structure, landmark, 0, options.landmarkHeight, MARKER_COLOR, MARKER_COLOR)
    parts.footprints.push(...buildingFootprints(rectangleRing(landmark)))
    for (const point of Object.values(options.places)) prism(parts.structure, frameAt(point, 0.15, 0.15), 0, 2.2, PLACE_MARKER_COLOR, PLACE_MARKER_COLOR)
  }
  return { build, flatRadius: options.flatRadius, waterBodies: options.waterBodies ?? [], places: options.places }
}
