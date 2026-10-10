import type { UnitPoint } from '../sphericalGeometry'
import type { PlotPlacement } from './antipodeFrame'
import type { PlotKit } from './plotParts'
import { arena } from './plots/arena'
import { beach } from './plots/beach'
import { lighthouse } from './plots/lighthouse'
import { manor } from './plots/manor'
import { olandsBridge } from './plots/olandsBridge'
import { station } from './plots/station'
import { university } from './plots/university'

export interface FarsidePlot extends PlotPlacement {
  kit: PlotKit
}

export type PlotId = keyof typeof farsidePlots

export type PathWaypoint = UnitPoint | { plot: PlotId; point: UnitPoint } | { townBridge: string }

export interface FarsidePath {
  halfWidth: number
  waypoints: PathWaypoint[]
}

export const farsidePlots = {
  olandsBridge: { kit: olandsBridge, point: [-16, -2], rotationDegrees: 0 },
  station: { kit: station, point: [16, 8], rotationDegrees: 0 },
  arena: { kit: arena, point: [11, -20], rotationDegrees: 90 },
  university: { kit: university, point: [8, 24], rotationDegrees: 0 },
  manor: { kit: manor, point: [-33, 12], rotationDegrees: 0 },
  beach: { kit: beach, point: [-40, -24], rotationDegrees: 0 },
  lighthouse: { kit: lighthouse, point: [-17, -44], rotationDegrees: 0 },
} satisfies Record<string, FarsidePlot>

export const farsidePaths: FarsidePath[] = [
  {
    halfWidth: 0.8,
    waypoints: [{ townBridge: 'Östra bron' }, [22, -6], { plot: 'station', point: [10, -10] }, { plot: 'station', point: [-17, -10] }, { plot: 'olandsBridge', point: [18.4, 0] }],
  },
  {
    halfWidth: 0.8,
    waypoints: [{ plot: 'olandsBridge', point: [-18.4, 0] }, [-33, 0], [-42, -2], [-50, -5]],
  },
  {
    halfWidth: 0.7,
    waypoints: [[-33, 0], { plot: 'manor', point: [0, -14] }, { plot: 'manor', point: [0, -9] }],
  },
  {
    halfWidth: 0.7,
    waypoints: [[-33, 0], [-42, -10], [-46, -20], { plot: 'beach', point: [-6, -5] }, { plot: 'beach', point: [0.4, 0] }],
  },
  {
    halfWidth: 0.7,
    waypoints: [{ plot: 'beach', point: [-6, -5] }, [-42, -40], [-32, -47], { plot: 'lighthouse', point: [0, -6] }, [-6, -48], [3, -40], [4, -31]],
  },
  {
    halfWidth: 0.7,
    waypoints: [{ townBridge: 'Norra bron' }, [4, -31], { plot: 'arena', point: [-13, 0] }, { plot: 'arena', point: [-13, 8] }, { plot: 'station', point: [-17, -10] }],
  },
  {
    halfWidth: 0.7,
    waypoints: [{ townBridge: 'Södra bron' }, [22, 35], [22, 14], { plot: 'university', point: [0, -9] }, [1, 17], { plot: 'station', point: [-17, -10] }],
  },
]
