import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'

const CLOTH_TRIANGLE_CORNERS = [0, 1, 2, 0, 2, 3]

export class WavingFlagGeometry {
  private readonly positions: number[] = []
  private readonly normals: number[] = []
  private readonly colors: number[] = []
  private readonly windWeights: number[] = []

  addCloth(corners: Vector3[], windWeights: number[], sideways: Vector3, color: Color) {
    for (const cornerIndex of CLOTH_TRIANGLE_CORNERS) {
      const corner = corners[cornerIndex]
      this.positions.push(corner.x, corner.y, corner.z)
      this.normals.push(sideways.x, sideways.y, sideways.z)
      this.colors.push(color.r, color.g, color.b)
      this.windWeights.push(windWeights[cornerIndex])
    }
  }

  isEmpty() {
    return this.positions.length === 0
  }

  toGeometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('flagWindWeight', new Float32BufferAttribute(this.windWeights, 1))
    return geometry
  }
}

export interface SignsOfLife {
  chimneyTops: Vector3[]
  flags: WavingFlagGeometry
}

export function emptySignsOfLife(): SignsOfLife {
  return { chimneyTops: [], flags: new WavingFlagGeometry() }
}

let activeSignsOfLife: SignsOfLife | null = null

export function withSignsOfLife<Result>(signs: SignsOfLife, build: () => Result): Result {
  const previous = activeSignsOfLife
  activeSignsOfLife = signs
  try {
    return build()
  } finally {
    activeSignsOfLife = previous
  }
}

export function recordChimneyTop(top: Vector3) {
  activeSignsOfLife?.chimneyTops.push(top)
}

export function addFlagCloth(fallbackSoup: TriangleSoup, corners: Vector3[], windWeights: number[], sideways: Vector3, color: Color) {
  if (activeSignsOfLife) return activeSignsOfLife.flags.addCloth(corners, windWeights, sideways, color)
  const [a, b, c, d] = corners
  fallbackSoup.addQuad(a, b, c, d, color)
  fallbackSoup.addQuad(a, d, c, b, color)
}
