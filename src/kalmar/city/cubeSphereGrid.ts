import { Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { TangentAxes } from '../surfaceMapping'

export const CELLS_PER_FACE_SIDE = 7
export const STREET_WIDTH = 2

export interface CityCell {
  index: number
  face: number
  column: number
  row: number
  centre: Vector3
  axes: TangentAxes
  eastSize: number
  northSize: number
}

interface CubeFace {
  normal: Vector3
  columnAxis: Vector3
  rowAxis: Vector3
}

const CUBE_FACES: CubeFace[] = [
  { normal: new Vector3(1, 0, 0), columnAxis: new Vector3(0, 1, 0), rowAxis: new Vector3(0, 0, 1) },
  { normal: new Vector3(-1, 0, 0), columnAxis: new Vector3(0, 0, 1), rowAxis: new Vector3(0, 1, 0) },
  { normal: new Vector3(0, 1, 0), columnAxis: new Vector3(0, 0, 1), rowAxis: new Vector3(1, 0, 0) },
  { normal: new Vector3(0, -1, 0), columnAxis: new Vector3(1, 0, 0), rowAxis: new Vector3(0, 0, 1) },
  { normal: new Vector3(0, 0, 1), columnAxis: new Vector3(1, 0, 0), rowAxis: new Vector3(0, 1, 0) },
  { normal: new Vector3(0, 0, -1), columnAxis: new Vector3(0, 1, 0), rowAxis: new Vector3(1, 0, 0) },
]

const STEP_ANGLE = Math.PI / 2 / CELLS_PER_FACE_SIDE

function gridAngle(index: number) {
  return -Math.PI / 4 + (index + 0.5) * STEP_ANGLE
}

function faceDirection(face: CubeFace, columnAngle: number, rowAngle: number) {
  return face.normal.clone().addScaledVector(face.columnAxis, Math.tan(columnAngle)).addScaledVector(face.rowAxis, Math.tan(rowAngle)).normalize()
}

function tangentAxes(up: Vector3, columnAxis: Vector3): TangentAxes {
  const east = columnAxis.clone().addScaledVector(up, -columnAxis.dot(up)).normalize()
  return { up, east, north: new Vector3().crossVectors(up, east) }
}

function arcUnits(from: Vector3, to: Vector3) {
  return from.angleTo(to) * SEA_RADIUS
}

function cityCell(faceIndex: number, column: number, row: number): CityCell {
  const face = CUBE_FACES[faceIndex]
  const [columnAngle, rowAngle] = [gridAngle(column), gridAngle(row)]
  const centre = faceDirection(face, columnAngle, rowAngle)
  return {
    index: (faceIndex * CELLS_PER_FACE_SIDE + row) * CELLS_PER_FACE_SIDE + column,
    face: faceIndex,
    column,
    row,
    centre,
    axes: tangentAxes(centre, face.columnAxis),
    eastSize: arcUnits(faceDirection(face, columnAngle - STEP_ANGLE / 2, rowAngle), faceDirection(face, columnAngle + STEP_ANGLE / 2, rowAngle)),
    northSize: arcUnits(faceDirection(face, columnAngle, rowAngle - STEP_ANGLE / 2), faceDirection(face, columnAngle, rowAngle + STEP_ANGLE / 2)),
  }
}

export function allCityCells() {
  return CUBE_FACES.flatMap((_, faceIndex) =>
    Array.from({ length: CELLS_PER_FACE_SIDE * CELLS_PER_FACE_SIDE }, (__, cellNumber) =>
      cityCell(faceIndex, cellNumber % CELLS_PER_FACE_SIDE, Math.floor(cellNumber / CELLS_PER_FACE_SIDE)),
    ),
  )
}

export function isCubeCornerCell(cell: CityCell) {
  const lastIndex = CELLS_PER_FACE_SIDE - 1
  const isEdgeColumn = cell.column === 0 || cell.column === lastIndex
  const isEdgeRow = cell.row === 0 || cell.row === lastIndex
  return isEdgeColumn && isEdgeRow
}
