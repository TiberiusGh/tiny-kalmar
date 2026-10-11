import type { Planet } from '../../planet/planet'
import { placeDirection } from '../../kalmar/world/places'
import type { InteractionPoint } from '../interactions'
import { ringBell } from './bellSound'

const BELL_SPOT_OFFSET: [number, number] = [0, 1.2]
const BELL_SPOT_RADIUS = 1.8

export function cathedralBellInteraction(options: { planet: Planet; announceRinging: () => void }): InteractionPoint {
  return {
    position: options.planet.surfacePosition(placeDirection('Kalmar domkyrka', BELL_SPOT_OFFSET)),
    radius: BELL_SPOT_RADIUS,
    label: { sv: 'Ring i klockan', en: 'Ring the bell' },
    onActivate() {
      ringBell(0)
      options.announceRinging()
    },
  }
}
