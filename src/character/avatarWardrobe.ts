import { Mesh, SkinnedMesh } from 'three'
import { CROWN_OFFSET, CROWN_SCALE, crownMesh } from './avatarAccessories'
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
  let crown: Mesh | undefined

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

  function attachCrown() {
    if (crown) return
    crown = crownMesh()
    crown.position.copy(CROWN_OFFSET)
    crown.scale.setScalar(CROWN_SCALE)
    rig.headBone.add(crown)
  }

  function showCrown(worn: boolean) {
    if (worn) attachCrown()
    if (crown) crown.visible = worn
  }

  function apply(outfit: Outfit) {
    PART_SLOTS.forEach((slot) => dress(slot, outfit))
    showCrown(outfit.accessory === 'crown')
  }

  return { apply }
}
