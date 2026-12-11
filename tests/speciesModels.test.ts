import { Box3, Mesh, Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { speciesProfiles, type Species } from '../src/kalmar/world/creatures/speciesProfiles'
import { loadCreatureModelsFromDisk } from './support/creatureModels'

await loadCreatureModelsFromDisk()

const MINIMUM_HEIGHT = 0.25
const MAXIMUM_HEIGHT = 1.6

function standingState() {
  return {
    point: [0, 0] as [number, number],
    heading: 0,
    activity: 'standing' as const,
    speed: 0,
    walkedDistance: 0,
    headLowering: 0,
    headYaw: 0,
    legLifted: false,
  }
}

function triangleCount(rig: ReturnType<typeof speciesProfiles.sheep.createRig>) {
  let triangles = 0
  rig.root.traverse((object) => {
    if (object instanceof Mesh) triangles += object.geometry.getAttribute('position').count / 3
  })
  return triangles
}

describe('species models', () => {
  const allSpecies = Object.keys(speciesProfiles) as Species[]

  test.each(allSpecies)('%s builds a model with geometry', (species) => {
    const rig = speciesProfiles[species].createRig(1)
    expect(triangleCount(rig)).toBeGreaterThan(100)
  })

  test.each(allSpecies)('%s stands at a sensible height', (species) => {
    const rig = speciesProfiles[species].createRig(1)
    rig.pose(standingState(), 0, 1)
    rig.root.updateMatrixWorld(true)
    const height = new Box3().setFromObject(rig.root).getSize(new Vector3()).y
    expect(height).toBeGreaterThan(MINIMUM_HEIGHT)
    expect(height).toBeLessThan(MAXIMUM_HEIGHT)
  })
})
