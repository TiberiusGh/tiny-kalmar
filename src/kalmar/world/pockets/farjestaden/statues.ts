import { Color } from 'three'
import type { Vector3 } from 'three'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { box, doubleSidedQuad, localSpace, rod, rodPath, type LocalSpace } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { blob } from './shapes'

const GIRAFFE_POSITION: UnitPoint = [-4.1, 1.2]
const ELEPHANT_POSITION: UnitPoint = [-1.2, -4.35]
const PLINTH_HEIGHT = 0.1

const COLORS = {
  plinth: new Color('#9b958a'),
  giraffe: new Color('#e0b24a'),
  giraffeSpot: new Color('#8a5a2b'),
  elephant: new Color('#a3a3ab'),
  elephantEar: new Color('#8c8c96'),
  tusk: new Color('#f4f1e8'),
  eye: new Color('#1f1f1f'),
}

interface StatueSpace {
  at(along: number, across: number, height: number): Vector3
  blobAt(
    soup: TriangleSoup,
    along: number,
    across: number,
    height: number,
    horizontalRadius: number,
    verticalRadius: number,
    color: Color,
    segmentCount?: number,
  ): void
}

function scaledStatueSpace(space: LocalSpace, scale: number): StatueSpace {
  return {
    at: (along, across, height) => space.position(along * scale, across * scale, height * scale + PLINTH_HEIGHT),
    blobAt: (soup, along, across, height, horizontalRadius, verticalRadius, color, segmentCount) =>
      blob(
        soup,
        space.point(along * scale, across * scale),
        height * scale + PLINTH_HEIGHT,
        horizontalRadius * scale,
        verticalRadius * scale,
        color,
        segmentCount,
      ),
  }
}

function addPlinth(soup: TriangleSoup, space: LocalSpace, halfLength: number, halfWidth: number, along = 0) {
  box(soup, space, { along, across: 0, halfLength, halfWidth, bottom: 0, top: PLINTH_HEIGHT }, COLORS.plinth)
}

function addLegs(soup: TriangleSoup, statue: StatueSpace, alongs: number[], across: number, bodyHeight: number, radius: number, color: Color) {
  for (const along of alongs) {
    for (const side of [-1, 1]) rod(soup, statue.at(along, side * across, 0), statue.at(along, side * across, bodyHeight), radius, color, 5)
  }
}

function addGiraffe(soup: TriangleSoup, space: LocalSpace) {
  const statue = scaledStatueSpace(space, 1.3)
  addPlinth(soup, space, 0.6, 0.3)
  rod(soup, statue.at(-0.22, 0, 0.78), statue.at(0.2, 0, 0.78), 0.13, COLORS.giraffe, 6)
  statue.blobAt(soup, -0.22, 0, 0.78, 0.13, 0.13, COLORS.giraffe, 6)
  statue.blobAt(soup, 0.2, 0, 0.78, 0.13, 0.13, COLORS.giraffe, 6)
  addLegs(soup, statue, [-0.2, 0.18], 0.07, 0.72, 0.035, COLORS.giraffe)
  rod(soup, statue.at(0.2, 0, 0.85), statue.at(0.4, 0, 1.72), 0.055, COLORS.giraffe, 6)
  statue.blobAt(soup, 0.45, 0, 1.8, 0.075, 0.07, COLORS.giraffe, 6)
  statue.blobAt(soup, 0.53, 0, 1.76, 0.05, 0.04, COLORS.giraffe, 5)
  for (const side of [-1, 1]) {
    rod(soup, statue.at(0.43, side * 0.04, 1.84), statue.at(0.42, side * 0.05, 1.96), 0.014, COLORS.giraffeSpot, 3)
    statue.blobAt(soup, 0.46, side * 0.07, 1.82, 0.015, 0.015, COLORS.eye, 4)
  }
  rod(soup, statue.at(-0.28, 0, 0.88), statue.at(-0.33, 0, 0.5), 0.015, COLORS.giraffeSpot, 3)
  addGiraffeSpots(soup, statue)
}

function addGiraffeSpots(soup: TriangleSoup, statue: StatueSpace) {
  const spots: [number, number, number][] = [
    [-0.15, 0.125, 0.82],
    [0.02, 0.13, 0.74],
    [0.15, 0.12, 0.84],
    [-0.05, 0.12, 0.9],
    [0.28, 0.05, 1.1],
    [0.34, 0.05, 1.35],
  ]
  for (const [along, across, height] of spots) {
    for (const side of [-1, 1]) statue.blobAt(soup, along, side * across, height, 0.03, 0.027, COLORS.giraffeSpot, 4)
  }
}

function addElephantEar(soup: TriangleSoup, statue: StatueSpace, side: number) {
  const outline: [number, number, number][] = [
    [0.5, 0.2, 0.95],
    [0.6, 0.22, 1.0],
    [0.58, 0.38, 0.92],
    [0.52, 0.4, 0.7],
    [0.5, 0.3, 0.55],
    [0.5, 0.22, 0.65],
  ]
  doubleSidedQuad(
    soup,
    [outline[0], outline[1], outline[2], outline[5]].map(([along, across, height]) => statue.at(along, side * across, height)),
    COLORS.elephantEar,
  )
  doubleSidedQuad(
    soup,
    [outline[5], outline[2], outline[3], outline[4]].map(([along, across, height]) => statue.at(along, side * across, height)),
    COLORS.elephantEar,
  )
}

function addElephant(soup: TriangleSoup, space: LocalSpace) {
  const scale = 1.3
  const statue = scaledStatueSpace(space, scale)
  addPlinth(soup, space, 0.95, 0.4, 0.35)
  statue.blobAt(soup, -0.15, 0, 0.62, 0.3, 0.28, COLORS.elephant)
  statue.blobAt(soup, 0.15, 0, 0.62, 0.3, 0.28, COLORS.elephant)
  addLegs(soup, statue, [-0.25, 0.25], 0.15, 0.43, 0.08, COLORS.elephant)
  statue.blobAt(soup, 0.62, 0, 0.78, 0.2, 0.22, COLORS.elephant)
  rodPath(soup, [statue.at(0.78, 0, 0.7), statue.at(0.9, 0, 0.45), statue.at(0.88, 0, 0.22), statue.at(0.98, 0, 0.1)], 0.06, COLORS.elephant, 5)
  for (const side of [-1, 1]) {
    rod(soup, statue.at(0.76, side * 0.1, 0.62), statue.at(0.96, side * 0.13, 0.5), 0.022, COLORS.tusk, 4)
    statue.blobAt(soup, 0.74, side * 0.12, 0.85, 0.015, 0.02, COLORS.eye, 4)
    addElephantEar(soup, statue, side)
  }
  rod(soup, statue.at(-0.42, 0, 0.7), statue.at(-0.48, 0, 0.3), 0.02, COLORS.elephant, 3)
}

export function addStatues(parts: PocketParts) {
  asEntity('statue', () => addGiraffe(parts.structure, localSpace(GIRAFFE_POSITION, 0)))
  asEntity('statue', () => addElephant(parts.structure, localSpace(ELEPHANT_POSITION, 90)))
}
