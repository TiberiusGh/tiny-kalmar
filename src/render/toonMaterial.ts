import { Color, DataTexture, MeshToonMaterial, NearestFilter, RedFormat, type ColorRepresentation } from 'three'

let sharedGradientMap: DataTexture | null = null

function threeToneGradientMap() {
  if (sharedGradientMap) return sharedGradientMap
  sharedGradientMap = new DataTexture(new Uint8Array([150, 210, 255]), 3, 1, RedFormat)
  sharedGradientMap.minFilter = NearestFilter
  sharedGradientMap.magFilter = NearestFilter
  sharedGradientMap.needsUpdate = true
  return sharedGradientMap
}

export function toonMaterial(options: { color?: ColorRepresentation; vertexColors?: boolean } = {}) {
  return new MeshToonMaterial({
    color: new Color(options.color ?? 0xffffff),
    vertexColors: options.vertexColors ?? false,
    gradientMap: threeToneGradientMap(),
  })
}
