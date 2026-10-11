import { Euler, Vector3, type Object3D } from 'three'
import { crownObject } from './avatarAccessories'
import { royalCapeObject } from './royalCape'
import { beardObject, glassesObject, sideHairObject } from './faceProps'
import { guardHelmetObject, halberdObject, sceptreObject } from './royalProps'

export type Accessory = 'crown' | 'cape' | 'sceptre' | 'guardHelmet' | 'halberd' | 'glasses' | 'beard' | 'sideHair'

interface AccessoryPlacement {
  boneName: string
  position: Vector3
  rotation: Euler
  scale: number
  build(): Object3D
}

export const ACCESSORY_PLACEMENTS: Record<Accessory, AccessoryPlacement> = {
  crown: { boneName: 'Head', position: new Vector3(0, 0.2, 0.01), rotation: new Euler(), scale: 1, build: crownObject },
  cape: { boneName: 'Chest', position: new Vector3(0, 0.05, -0.1), rotation: new Euler(), scale: 1, build: royalCapeObject },
  sceptre: { boneName: 'WristR', position: new Vector3(0, 0, 0), rotation: new Euler(Math.PI, 0, 0), scale: 1.1, build: sceptreObject },
  guardHelmet: { boneName: 'Head', position: new Vector3(0, 0.1, 0), rotation: new Euler(), scale: 1, build: guardHelmetObject },
  glasses: { boneName: 'Head', position: new Vector3(0, 0.115, 0.128), rotation: new Euler(), scale: 1, build: glassesObject },
  beard: { boneName: 'Head', position: new Vector3(0, 0, 0), rotation: new Euler(), scale: 1, build: beardObject },
  sideHair: { boneName: 'Head', position: new Vector3(0, 0, 0), rotation: new Euler(), scale: 1, build: sideHairObject },
  halberd: { boneName: 'WristR', position: new Vector3(0, 0, 0), rotation: new Euler(Math.PI, 0, 0), scale: 1.8, build: halberdObject },
}

export const ACCESSORIES = Object.keys(ACCESSORY_PLACEMENTS) as Accessory[]
