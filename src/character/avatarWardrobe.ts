import { SkinnedMesh } from 'three'
import type { AvatarAssets } from './avatarAssets'
import { PART_SLOTS, findPart, type PartMaterial, type PartSlot } from './avatarCatalog'
import { roleMaterial } from './avatarMaterials'
import type { AvatarRig } from './avatarRig'
import type { Outfit } from './outfit'

interface PlacedMesh {
  mesh: SkinnedMesh
  partMaterial: PartMaterial
}

interface PlacedPart {
  partId: string
  placedMeshes: PlacedMesh[]
}

export function createWardrobe(rig: AvatarRig, assets: AvatarAssets) {
  const placedParts = new Map<PartSlot, PlacedPart>()

  function removePart(slot: PartSlot) {
    placedParts.get(slot)?.placedMeshes.forEach(({ mesh }) => mesh.removeFromParent())
    placedParts.delete(slot)
  }

  function placePart(slot: PartSlot, partId: string): PlacedPart {
    const definition = findPart(slot, partId)!
    const placedMeshes = assets.partMeshes.get(partId)!.map((partMesh) => {
      const mesh = new SkinnedMesh(partMesh.geometry)
      mesh.castShadow = true
      mesh.frustumCulled = false
      rig.root.add(mesh)
      mesh.bind(rig.skeleton, partMesh.bindMatrix)
      return { mesh, partMaterial: definition.materials[partMesh.materialName] }
    })
    return { partId, placedMeshes }
  }

  function dress(slot: PartSlot, outfit: Outfit) {
    if (placedParts.get(slot)?.partId !== outfit[slot]) {
      removePart(slot)
      placedParts.set(slot, placePart(slot, outfit[slot]))
    }
    placedParts.get(slot)!.placedMeshes.forEach(({ mesh, partMaterial }) => {
      mesh.material = roleMaterial(slot, partMaterial, outfit)
    })
  }

  function apply(outfit: Outfit) {
    PART_SLOTS.forEach((slot) => dress(slot, outfit))
  }

  return { apply }
}
