import { Color, type MeshToonMaterial } from 'three'
import { toonMaterial } from '../render/toonMaterial'
import type { PartMaterial, PartSlot } from './avatarCatalog'
import type { Outfit } from './outfit'

const SKIN_SHADE_FACTOR = 0.85

const materialsByColor = new Map<string, MeshToonMaterial>()

function colorMaterial(color: string) {
  const cachedMaterial = materialsByColor.get(color)
  if (cachedMaterial) return cachedMaterial
  const material = toonMaterial({ color, variation: 'none' })
  materialsByColor.set(color, material)
  return material
}

function shadedSkinColor(skinColor: string) {
  return `#${new Color(skinColor).multiplyScalar(SKIN_SHADE_FACTOR).getHexString()}`
}

function primaryColor(slot: PartSlot, outfit: Outfit) {
  if (slot === 'top') return outfit.topColor
  if (slot === 'bottom') return outfit.bottomColor
  if (slot === 'shoes') return outfit.shoesColor
  return outfit.hairColor
}

function roleColor(slot: PartSlot, partMaterial: PartMaterial, outfit: Outfit) {
  if (partMaterial.role === 'skin') return outfit.skinColor
  if (partMaterial.role === 'skinShade') return shadedSkinColor(outfit.skinColor)
  if (partMaterial.role === 'hair') return outfit.hairColor
  if (partMaterial.role === 'primary') return primaryColor(slot, outfit)
  return partMaterial.color!
}

export function roleMaterial(slot: PartSlot, partMaterial: PartMaterial, outfit: Outfit) {
  return colorMaterial(roleColor(slot, partMaterial, outfit))
}
