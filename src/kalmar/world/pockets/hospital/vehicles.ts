import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const WINDOW_COLOR = new Color('#2f3f50')
const AMBULANCE_COLORS = {
  body: new Color('#f4f4ef'),
  stripe: new Color('#e6c229'),
  light: new Color('#2f6bd6'),
  cross: new Color('#d9322e'),
}

export function addCar(parts: PocketParts, centre: UnitPoint, headingDegrees: number, bodyColor: Color) {
  prism(parts.structure, frameAt(centre, 0.5, 0.25, headingDegrees), 0.08, 0.42, bodyColor, bodyColor)
  prism(parts.structure, frameAt(centre, 0.27, 0.23, headingDegrees), 0.42, 0.66, WINDOW_COLOR, bodyColor)
}

export function addAmbulance(parts: PocketParts, centre: UnitPoint, headingDegrees: number) {
  const { body, stripe, light, cross } = AMBULANCE_COLORS
  prism(parts.structure, frameAt(centre, 0.78, 0.4, headingDegrees), 0.1, 0.95, body, body)
  prism(parts.structure, frameAt(centre, 0.15, 0.3, headingDegrees), 0.95, 1.05, light, light)
  prism(parts.details, frameAt(centre, 0.79, 0.41, headingDegrees), 0.4, 0.55, stripe, stripe)
  prism(parts.details, frameAt(centre, 0.2, 0.41, headingDegrees), 0.62, 0.86, cross, cross)
}
