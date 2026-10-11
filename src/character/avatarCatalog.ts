import type { Localized } from '../i18n/localized'
import manifestJson from '../../public/avatar/manifest.json'

export type PartSlot = 'head' | 'top' | 'bottom' | 'shoes'
export type MaterialRole = 'skin' | 'skinShade' | 'hair' | 'primary' | 'fixed'

export interface PartMaterial {
  role: MaterialRole
  color?: string
}

export interface PartDefinition {
  id: string
  label: Localized
  file: string
  materials: Record<string, PartMaterial>
  npcOnly?: boolean
}

interface Manifest {
  animations: string
  slots: Record<PartSlot, PartDefinition[]>
}

export const PART_SLOTS: PartSlot[] = ['head', 'top', 'bottom', 'shoes']
export const manifest = manifestJson as unknown as Manifest

export function partsFor(slot: PartSlot) {
  return manifest.slots[slot]
}

export function partIdsFor(slot: PartSlot) {
  return partsFor(slot).map((part) => part.id)
}

export function playerPartIdsFor(slot: PartSlot) {
  return partsFor(slot)
    .filter((part) => part.npcOnly !== true)
    .map((part) => part.id)
}

export function findPart(slot: PartSlot, id: string) {
  return partsFor(slot).find((part) => part.id === id)
}
