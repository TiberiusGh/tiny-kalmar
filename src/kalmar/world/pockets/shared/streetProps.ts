import { Color } from 'three'
import { pointFromFrame, rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBike } from '../../furniture'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const CAR_HALF_LENGTH = 0.8
const CAR_HALF_WIDTH = 0.38
const CAR_BODY_TOP = 0.42
const CAR_CABIN_TOP = 0.78
const WHEEL_COLOR = new Color('#2b2f35')
const GLASS_COLOR = new Color('#9bd0ea')
const RACK_COLOR = new Color('#6b727c')
const POLE_COLOR = new Color('#e8e2d0')
const BIKE_SPACING = 0.5
const WARM_WHITE = new Color('#f6f2e8')

export function addCar(parts: PocketParts, point: UnitPoint, headingDegrees: number, bodyColor: Color) {
  const frame = frameAt(point, CAR_HALF_LENGTH, CAR_HALF_WIDTH, headingDegrees)
  prism(parts.structure, frame, 0.1, CAR_BODY_TOP, bodyColor, bodyColor)
  const cabinCentre = pointFromFrame(frame, -0.1, 0)
  prism(parts.structure, frameAt(cabinCentre, 0.42, CAR_HALF_WIDTH - 0.04, headingDegrees), CAR_BODY_TOP, CAR_CABIN_TOP, GLASS_COLOR, bodyColor)
  for (const along of [-0.5, 0.5]) {
    for (const side of [-1, 1]) {
      prism(parts.structure, frameAt(pointFromFrame(frame, along, side * CAR_HALF_WIDTH), 0.14, 0.04, headingDegrees), 0, 0.25, WHEEL_COLOR, WHEEL_COLOR)
    }
  }
}

export function addKiosk(parts: PocketParts, centre: UnitPoint, headingDegrees: number, wallColor: Color, awningColor: Color) {
  const frame = frameAt(centre, 0.8, 0.55, headingDegrees)
  prism(parts.structure, frame, 0, 1.2, wallColor, wallColor)
  pyramidRoof(parts.structure, rectangleRing(frame), 1.2, 0.45, 0.12, awningColor)
  const counter = frameAt(pointFromFrame(frame, 0, -0.62), 0.7, 0.07, headingDegrees)
  prism(parts.structure, counter, 0.55, 0.62, WARM_WHITE, WARM_WHITE)
  prism(parts.details, frameAt(pointFromFrame(frame, 0, -0.56), 0.5, 0.01, headingDegrees), 0.65, 1.0, awningColor, awningColor)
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
  lathe(parts.structure, point, [{ radius: 0.05, height: 0 }, { radius: 0.04, height: 2.6 }], 5, POLE_COLOR)
  prism(parts.structure, frameAt([point[0] + 0.3, point[1]], 0.3, 0.02), 1.9, 2.55, color, color)
}

export function addCafeTable(parts: PocketParts, point: UnitPoint, tableColor: Color) {
  lathe(parts.structure, point, [{ radius: 0.05, height: 0 }, { radius: 0.05, height: 0.55 }], 5, RACK_COLOR)
  lathe(parts.structure, point, [{ radius: 0.4, height: 0.55 }, { radius: 0.4, height: 0.62 }, { radius: 0, height: 0.62 }], 8, tableColor)
  for (const side of [-1, 1]) prism(parts.structure, frameAt([point[0] + side * 0.55, point[1]], 0.14, 0.14), 0, 0.32, tableColor, tableColor)
}
