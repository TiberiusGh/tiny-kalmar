import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { pointFromFrame, rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBike } from '../../furniture'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { recordSolid } from '../../solidFootprints'

const RACK_COLOR = new Color('#6b727c')
const POLE_COLOR = new Color('#e8e2d0')
const BIKE_SPACING = 0.5
const WARM_WHITE = new Color('#f6f2e8')

export function addKiosk(parts: PocketParts, centre: UnitPoint, headingDegrees: number, wallColor: Color, awningColor: Color) {
  asEntity('kiosk', () => {
    const frame = frameAt(centre, 0.8, 0.55, headingDegrees)
    recordSolid('kiosk', frame)
    prism(parts.structure, frame, 0, 1.2, wallColor, wallColor)
    pyramidRoof(parts.structure, rectangleRing(frame), 1.2, 0.45, 0.12, awningColor)
    const counter = frameAt(pointFromFrame(frame, 0, -0.62), 0.7, 0.07, headingDegrees)
    prism(parts.structure, counter, 0.55, 0.62, WARM_WHITE, WARM_WHITE)
    prism(parts.details, frameAt(pointFromFrame(frame, 0, -0.56), 0.5, 0.01, headingDegrees), 0.65, 1.0, awningColor, awningColor)
  })
}

export function addBikeRack(parts: PocketParts, start: UnitPoint, headingDegrees: number, bikeCount: number) {
  const length = bikeCount * BIKE_SPACING
  const rack = frameAt(pointFromFrame(frameAt(start, 0, 0, headingDegrees), length / 2, 0), length / 2, 0.04, headingDegrees)
  prism(parts.structure, rack, 0, 0.2, RACK_COLOR, RACK_COLOR)
  for (let bike = 0; bike < bikeCount; bike++) {
    const bikePoint = pointFromFrame(rack, -length / 2 + (bike + 0.5) * BIKE_SPACING, 0.25)
    addBike(parts.structure, bikePoint, headingDegrees + 90)
  }
}

export function addParasol(parts: PocketParts, point: UnitPoint, color: Color) {
  lathe(parts.structure, point, [{ radius: 0.04, height: 0 }, { radius: 0.04, height: 1.3 }], 5, POLE_COLOR)
  lathe(parts.structure, point, [{ radius: 0.8, height: 1.15 }, { radius: 0.5, height: 1.45 }, { radius: 0, height: 1.62 }], 8, color)
}

export function addFlag(parts: PocketParts, point: UnitPoint, color: Color) {
  asEntity('flagPole', () => {
    recordSolid('flagPole', frameAt(point, 0.06, 0.06))
    lathe(parts.structure, point, [{ radius: 0.05, height: 0 }, { radius: 0.04, height: 2.6 }], 5, POLE_COLOR)
    prism(parts.structure, frameAt([point[0] + 0.3, point[1]], 0.3, 0.02), 1.9, 2.55, color, color)
  })
}

export function addCafeTable(parts: PocketParts, point: UnitPoint, tableColor: Color) {
  asEntity('cafeTable', () => {
    recordSolid('cafeTable', frameAt(point, 0.69, 0.4))
    lathe(parts.structure, point, [{ radius: 0.05, height: 0 }, { radius: 0.05, height: 0.55 }], 5, RACK_COLOR)
    lathe(parts.structure, point, [{ radius: 0.4, height: 0.55 }, { radius: 0.4, height: 0.62 }, { radius: 0, height: 0.62 }], 8, tableColor)
    for (const side of [-1, 1]) prism(parts.structure, frameAt([point[0] + side * 0.55, point[1]], 0.14, 0.14), 0, 0.32, tableColor, tableColor)
  })
}
