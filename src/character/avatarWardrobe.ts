import { SkinnedMesh, type Object3D } from 'three'
import { ACCESSORIES, ACCESSORY_PLACEMENTS, type Accessory } from './accessoryCatalog'
import type { AvatarAssets } from './avatarAssets'
import { PART_SLOTS, findPart, type PartMaterial, type PartSlot } from './avatarCatalog'
import { roleMaterial } from './avatarMaterials'
import type { AvatarRig } from './avatarRig'
import type { Outfit } from './outfit'

interface PlacedMesh {
  mesh: SkinnedMesh
  partMaterial: PartMaterial
  materialName: string
}

const EYEBROWS_MATERIAL_NAME = 'Eyebrows'

function isScalpHair({ partMaterial, materialName }: PlacedMesh) {
  return partMaterial.role === 'hair' && materialName !== EYEBROWS_MATERIAL_NAME
}

interface PlacedPart {
  partId: string
  placedMeshes: PlacedMesh[]
}

export function createWardrobe(rig: AvatarRig, assets: AvatarAssets) {
  const placedParts = new Map<PartSlot, PlacedPart>()
  const attachedAccessories = new Map<Accessory, Object3D>()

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
      return { mesh, partMaterial: definition.materials[partMesh.materialName], materialName: partMesh.materialName }
    })
    return { partId, placedMeshes }
  }

  function dress(slot: PartSlot, outfit: Outfit) {
    if (placedParts.get(slot)?.partId !== outfit[slot]) {
      removePart(slot)
      placedParts.set(slot, placePart(slot, outfit[slot]))
    }
    placedParts.get(slot)!.placedMeshes.forEach((placedMesh) => {
      placedMesh.mesh.material = roleMaterial(slot, placedMesh.partMaterial, outfit)
      placedMesh.mesh.visible = !(outfit.hidesScalpHair && isScalpHair(placedMesh))
    })
  }

  function attachAccessory(accessory: Accessory) {
    const placement = ACCESSORY_PLACEMENTS[accessory]
    const object = placement.build()
    object.position.copy(placement.position)
    object.rotation.copy(placement.rotation)
    object.scale.setScalar(placement.scale)
    rig.bones.get(placement.boneName)!.add(object)
    attachedAccessories.set(accessory, object)
    return object
  }

  function showAccessory(accessory: Accessory, worn: boolean) {
    if (worn && !attachedAccessories.has(accessory)) attachAccessory(accessory)
    const object = attachedAccessories.get(accessory)
    if (object) object.visible = worn
  }

  function apply(outfit: Outfit) {
    PART_SLOTS.forEach((slot) => dress(slot, outfit))
    ACCESSORIES.forEach((accessory) => showAccessory(accessory, outfit.accessories?.includes(accessory) === true))
  }

  return { apply }
}
