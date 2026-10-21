import type { Color } from 'three'
import { blob, limb, type Triple } from './creatureParts'

export interface BodyEllipsoid {
  radii: Triple
  centre: Triple
}

export interface StripeSpec {
  color: Color
  along: number
  thickness: number
  halfLength: number
  arcAngles: number[]
}

const STRIPE_DEPTH = 0.03
const STRIPE_SINK = 0.012

function silhouetteAt(ellipsoids: BodyEllipsoid[], along: number) {
  const slices = ellipsoids.flatMap(({ radii, centre }) => {
    const offset = (along - centre[0]) / radii[0]
    if (Math.abs(offset) >= 1) return []
    const roundness = Math.sqrt(1 - offset ** 2)
    return [{ halfHeight: radii[1] * roundness, halfWidth: radii[2] * roundness, centreHeight: centre[1] }]
  })
  return slices.reduce((widest, slice) => (slice.halfWidth > widest.halfWidth ? slice : widest))
}

function stripeSegment(ellipsoids: BodyEllipsoid[], stripe: StripeSpec, arcAngle: number) {
  const { halfHeight, halfWidth, centreHeight } = silhouetteAt(ellipsoids, stripe.along)
  const surfaceHeight = Math.cos(arcAngle) * (halfHeight - STRIPE_SINK)
  const surfaceWidth = Math.sin(arcAngle) * (halfWidth - STRIPE_SINK)
  const tangentTilt = arcAngle - Math.PI / 2
  return blob(stripe.color, [stripe.thickness, stripe.halfLength, STRIPE_DEPTH], [stripe.along, centreHeight + surfaceHeight, surfaceWidth], [tangentTilt, 0, 0])
}

export function legRing(color: Color, legTopRadius: number, legBottomRadius: number, legLength: number, depth: number, thickness: number) {
  const radius = legTopRadius + ((legBottomRadius - legTopRadius) * depth) / legLength + STRIPE_DEPTH / 2
  return limb(color, radius, radius, thickness, [0, -depth + thickness / 2, 0])
}

export function wrappingStripe(ellipsoids: BodyEllipsoid[], stripe: StripeSpec) {
  return stripe.arcAngles.flatMap((arcAngle) => [stripeSegment(ellipsoids, stripe, arcAngle), stripeSegment(ellipsoids, stripe, -arcAngle)])
}
