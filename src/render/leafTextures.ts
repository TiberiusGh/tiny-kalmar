import { SRGBColorSpace, TextureLoader, type Texture } from 'three'

const LEAF_TEXTURE_URL_PREFIX = `${import.meta.env.BASE_URL}nature/`
const loader = new TextureLoader()
const loaded = new Map<string, Texture>()

export function browserLeafTexture(name: string) {
  if (!loaded.has(name)) {
    const texture = loader.load(`${LEAF_TEXTURE_URL_PREFIX}${name}.png`)
    texture.colorSpace = SRGBColorSpace
    texture.flipY = false
    loaded.set(name, texture)
  }
  return loaded.get(name)!
}
