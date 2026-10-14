import { Group, Mesh, Quaternion, Vector3 } from 'three'
import { TriangleSoup } from '../../buildings/triangleSoup'
import { surfacePoint } from '../../buildings/primitives'
import { mergedMesh } from '../../meshParts'
import { withSurfaceMapping, type SurfaceMapping } from '../../surfaceMapping'
import { WHEEL_HUB } from '../pockets/farjestaden'
import { addGondola, addWheelRotor, gondolaColor, gondolaPivot, GONDOLA_ANGLES_DEGREES, HUB_HEIGHT } from '../pockets/farjestaden/ferrisWheel'

const REVOLUTION_SECONDS = 70
const GONDOLA_SWING_AMPLITUDE = 0.05
const GONDOLA_SWING_SPEED = 1.1
const AXIS_PROBE_DISTANCE = 0.1

interface Gondola {
  mesh: Mesh
  offsetFromHub: Vector3
}

function recentred(soup: TriangleSoup, name: string, origin: Vector3) {
  const mesh = mergedMesh(name, [soup.toGeometry().translate(-origin.x, -origin.y, -origin.z)], true, 'none')
  mesh.position.copy(origin)
  return mesh
}

function eastAxisAt(hubPosition: Vector3) {
  const west = surfacePoint([WHEEL_HUB[0] - AXIS_PROBE_DISTANCE, WHEEL_HUB[1]], 0)
  const east = surfacePoint([WHEEL_HUB[0] + AXIS_PROBE_DISTANCE, WHEEL_HUB[1]], 0)
  const axis = east.sub(west)
  return axis.addScaledVector(hubPosition.clone().normalize(), -axis.dot(hubPosition.clone().normalize())).normalize()
}

export function createFerrisWheel(mapping: SurfaceMapping) {
  return withSurfaceMapping(mapping, () => {
    const hubPosition = surfacePoint(WHEEL_HUB, HUB_HEIGHT)
    const axis = eastAxisAt(hubPosition)
    const rotorSoup = new TriangleSoup()
    addWheelRotor(rotorSoup, WHEEL_HUB)
    const rotor = recentred(rotorSoup, 'ferris-wheel-rotor', hubPosition)
    const gondolas = GONDOLA_ANGLES_DEGREES.map((angle, index): Gondola => {
      const soup = new TriangleSoup()
      addGondola(soup, WHEEL_HUB, angle, gondolaColor(index))
      const rim = gondolaPivot(WHEEL_HUB, angle)
      const pivot = surfacePoint(rim.point, rim.height)
      return { mesh: recentred(soup, `ferris-wheel-gondola-${index}`, pivot), offsetFromHub: pivot.clone().sub(hubPosition) }
    })
    const group = new Group()
    group.name = 'ferris-wheel'
    group.add(rotor, ...gondolas.map((gondola) => gondola.mesh))
    const wheelTurn = new Quaternion()
    const swing = new Quaternion()

    return {
      group,
      hubPosition,
      gondolas,
      update(elapsedSeconds: number) {
        wheelTurn.setFromAxisAngle(axis, (elapsedSeconds / REVOLUTION_SECONDS) * Math.PI * 2)
        rotor.quaternion.copy(wheelTurn)
        gondolas.forEach((gondola, index) => {
          gondola.mesh.position.copy(gondola.offsetFromHub).applyQuaternion(wheelTurn).add(hubPosition)
          swing.setFromAxisAngle(axis, Math.sin(elapsedSeconds * GONDOLA_SWING_SPEED + index) * GONDOLA_SWING_AMPLITUDE)
          gondola.mesh.quaternion.copy(swing)
        })
      },
    }
  })
}
