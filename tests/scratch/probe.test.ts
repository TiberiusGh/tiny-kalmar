import { test } from 'vitest'
import { Vector3 } from 'three'
import { placementMapping } from '../../src/kalmar/world/globe'
import { pockets } from '../../src/kalmar/world/layout'
import { testWorld } from '../support/worldFixture'
import { placementAxes, unitsInFrame } from '../../src/kalmar/world/globe'

test('probe', () => {
  const { planet, builtPockets, meadowTrees } = testWorld()
  const pocket = pockets.fredriksskans
  const mapping = placementMapping(pocket)
  const radiusAt = (p: [number, number]) => planet.surfacePosition(mapping.directionAt(p)).length()
  for (const p of [[-3.4,4.9],[-4,5.6],[-4.5,6.3],[-5,7.2],[-5.5,8],[-6,9]] as [number,number][]) console.log(p, radiusAt(p).toFixed(3))
  const axes = placementAxes(pockets.kattrumpan)
  const local = (v: Vector3) => unitsInFrame(axes, v.clone().normalize())
  for (const built of builtPockets) for (const tree of built.trees) {
    tree.trunk.computeBoundingBox()
    const c = tree.trunk.boundingBox!.getCenter(new Vector3())
    const l = local(c)
    if (true) console.log('trunk', built.id, l)
  }
  for (const t of meadowTrees) { t.trunk.computeBoundingBox(); const l = local(t.trunk.boundingBox!.getCenter(new Vector3())); if (Math.hypot(l[0]+4.5, l[1]-6.3) < 3) console.log('meadow', l) }
  for (const built of builtPockets) if (built.structure) { built.structure.computeBoundingBox(); const b = built.structure.boundingBox!; const l = local(b.getCenter(new Vector3())); if (Math.hypot(l[0]+4.5,l[1]-6.3)<15) console.log('struct', built.id, l) }
})
