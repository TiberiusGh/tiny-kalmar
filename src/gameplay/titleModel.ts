import { BoxGeometry, BufferAttribute, CanvasTexture, Color, Group, MathUtils, Mesh, MeshBasicMaterial, SRGBColorSpace, Vector3, type BufferGeometry, type PerspectiveCamera } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PLANET_FILL_SHARE } from '../camera/introCamera'
import { toonMaterial } from '../render/toonMaterial'

interface Groove {
  left: number
  top: number
  right: number
  bottom: number
}

const TILE_FACE = new Color('#f4f2e6')
const TILE_SIDE = new Color('#a6b8ae')
const BUTTON_FACE = '#f2cf4b'
const BUTTON_TOP = '#c9922f'
const BUTTON_TEXT = '#fffaf0'
const OUTLINE = '#2b2a33'
const TILE_SIZE = 10
const TILE_GAP = 1.1
const TILE_DEPTH = 4.2
const TITLE_DISTANCE = 6
const TITLE_WIDTH_OF_PLANET = 0.7
const TITLE_TILT_RADIANS = 0.3
const TITLE_TURN_RADIANS = 0.28
const TILE_WOBBLE_RADIANS = 0.02
const BUTTON_SIZE = new Vector3(13, 4.4, 2.6)
const BUTTON_WIDTH_OF_PLANET = 0.24
const BUTTON_BELOW_PLANET_SHARE = 0.03
const BUTTON_TILT_RADIANS = 0.35
const BUTTON_ROLL_RADIANS = -0.03
const BOB_RADIANS_PER_SECOND = 1.6
const BOB_HEIGHT = 0.3
const PLAY_OUT_SECONDS = 0.45
const LABEL_CANVAS_WIDTH = 512
const LABEL_CANVAS_HEIGHT = 180
const LABEL_FONT = `${LABEL_CANVAS_HEIGHT * 0.6}px 'Lilita One', 'Trebuchet MS', sans-serif`

const GROOVES: Record<string, Groove[]> = {
  K: [
    { left: 4.5, top: 0, right: 5.5, bottom: 3.7 },
    { left: 4.5, top: 6.3, right: 5.5, bottom: 10 },
    { left: 5.5, top: 4.5, right: 10, bottom: 5.5 },
  ],
  A: [
    { left: 4.5, top: 6.2, right: 5.5, bottom: 10 },
    { left: 4.5, top: 2.5, right: 5.5, bottom: 4.3 },
  ],
  L: [
    { left: 3.6, top: 0, right: 4.6, bottom: 6.4 },
    { left: 3.6, top: 6.4, right: 10, bottom: 7.4 },
  ],
  M: [
    { left: 2.8, top: 2.7, right: 3.8, bottom: 10 },
    { left: 6.2, top: 2.7, right: 7.2, bottom: 10 },
    { left: 4.5, top: 0, right: 5.5, bottom: 4.6 },
  ],
  R: [
    { left: 4.5, top: 2.5, right: 5.5, bottom: 4.1 },
    { left: 4.5, top: 6.6, right: 5.5, bottom: 10 },
    { left: 7.2, top: 5, right: 10, bottom: 6 },
  ],
}
const TITLE_ROWS = ['KAL', 'MAR']

function isInsideGroove(x: number, y: number, grooves: Groove[]) {
  return grooves.some((groove) => x > groove.left && x < groove.right && y > groove.top && y < groove.bottom)
}

function breakpoints(grooves: Groove[], first: keyof Groove, second: keyof Groove) {
  return [...new Set([0, TILE_SIZE, ...grooves.flatMap((groove) => [groove[first], groove[second]])])].sort((a, b) => a - b)
}

function raisedRuns(grooves: Groove[]) {
  const xs = breakpoints(grooves, 'left', 'right')
  const ys = breakpoints(grooves, 'top', 'bottom')
  const runs: Groove[] = []
  for (let row = 0; row < ys.length - 1; row++) {
    let runStart: number | null = null
    for (let column = 0; column < xs.length; column++) {
      const isSolid = column < xs.length - 1 && !isInsideGroove((xs[column] + xs[column + 1]) / 2, (ys[row] + ys[row + 1]) / 2, grooves)
      if (isSolid && runStart === null) runStart = xs[column]
      if (!isSolid && runStart !== null) {
        runs.push({ left: runStart, top: ys[row], right: xs[column], bottom: ys[row + 1] })
        runStart = null
      }
    }
  }
  return runs
}

function blockGeometry(area: Groove, back: number, front: number) {
  const geometry = new BoxGeometry(area.right - area.left, area.bottom - area.top, front - back)
  geometry.translate((area.left + area.right) / 2 - TILE_SIZE / 2, TILE_SIZE / 2 - (area.top + area.bottom) / 2, (back + front) / 2)
  return geometry
}

function paintByFacing(geometry: BufferGeometry, frontColor: Color, sideColor: Color) {
  const normals = geometry.getAttribute('normal')
  const colors = new Float32Array(normals.count * 3)
  for (let index = 0; index < normals.count; index++) {
    const color = normals.getZ(index) > 0.5 ? frontColor : sideColor
    colors.set([color.r, color.g, color.b], index * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  return geometry
}

function tileMesh(letter: string) {
  const blocks = raisedRuns(GROOVES[letter]).map((run) => paintByFacing(blockGeometry(run, -TILE_DEPTH, 0), TILE_FACE, TILE_SIDE))
  const mesh = new Mesh(mergeGeometries(blocks), new MeshBasicMaterial({ vertexColors: true }))
  mesh.rotation.z = MathUtils.randFloatSpread(TILE_WOBBLE_RADIANS * 2)
  return mesh
}

function tilesGroup() {
  const group = new Group()
  const step = TILE_SIZE + TILE_GAP
  TITLE_ROWS.forEach((row, rowIndex) => {
    row.split('').forEach((letter, column) => {
      const mesh = tileMesh(letter)
      mesh.position.set((column - (row.length - 1) / 2) * step, ((TITLE_ROWS.length - 1) / 2 - rowIndex) * step, 0)
      group.add(mesh)
    })
  })
  return group
}

function drawLabel(canvas: HTMLCanvasElement, label: string) {
  const context = canvas.getContext('2d')!
  context.fillStyle = BUTTON_FACE
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.font = LABEL_FONT
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  context.lineWidth = 16
  context.strokeStyle = OUTLINE
  context.strokeText(label.toUpperCase(), canvas.width / 2, canvas.height / 2 + 6)
  context.fillStyle = BUTTON_TEXT
  context.fillText(label.toUpperCase(), canvas.width / 2, canvas.height / 2 + 6)
}

function labelTexture(label: string) {
  const canvas = document.createElement('canvas')
  canvas.width = LABEL_CANVAS_WIDTH
  canvas.height = LABEL_CANVAS_HEIGHT
  drawLabel(canvas, label)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  document.fonts.load(LABEL_FONT).then(() => {
    drawLabel(canvas, label)
    texture.needsUpdate = true
  })
  return texture
}

function buttonMesh(label: string) {
  const geometry = new BoxGeometry(BUTTON_SIZE.x, BUTTON_SIZE.y, BUTTON_SIZE.z)
  const side = toonMaterial({ color: BUTTON_FACE })
  const top = new MeshBasicMaterial({ color: BUTTON_TOP })
  const front = new MeshBasicMaterial({ map: labelTexture(label) })
  const mesh = new Mesh(geometry, [side, side, top, side, front, side])
  mesh.rotation.set(BUTTON_TILT_RADIANS, 0, BUTTON_ROLL_RADIANS)
  return mesh
}

function easeIn(progress: number) {
  return progress * progress * progress
}

export function createTitleModel(options: { camera: PerspectiveCamera; buttonLabel: string }) {
  const { camera } = options
  const titleRoot = new Group()
  const tiles = tilesGroup()
  tiles.rotation.set(TITLE_TILT_RADIANS, TITLE_TURN_RADIANS, 0)
  titleRoot.add(tiles)
  const button = buttonMesh(options.buttonLabel)
  titleRoot.position.z = -TITLE_DISTANCE
  button.position.z = -TITLE_DISTANCE
  camera.add(titleRoot, button)

  const titleWidth = 3 * TILE_SIZE + 2 * TILE_GAP
  let elapsedSeconds = 0
  let playOutElapsed: number | null = null

  function visibleSize() {
    const height = 2 * TITLE_DISTANCE * Math.tan(MathUtils.degToRad(camera.fov / 2))
    return { width: height * camera.aspect, height }
  }

  function layout(shrink: number) {
    const visible = visibleSize()
    const planetDiameter = PLANET_FILL_SHARE * Math.min(visible.width, visible.height)
    titleRoot.scale.setScalar(((planetDiameter * TITLE_WIDTH_OF_PLANET) / titleWidth) * shrink)
    const buttonScale = (planetDiameter * BUTTON_WIDTH_OF_PLANET) / BUTTON_SIZE.x
    button.scale.setScalar(buttonScale * shrink)
    const bob = Math.sin(elapsedSeconds * BOB_RADIANS_PER_SECOND) * BOB_HEIGHT * buttonScale
    button.position.y = -planetDiameter / 2 - visible.height * BUTTON_BELOW_PLANET_SHARE - (BUTTON_SIZE.y * buttonScale) / 2 + bob
  }

  function update(deltaSeconds: number) {
    elapsedSeconds += deltaSeconds
    if (playOutElapsed !== null) playOutElapsed += deltaSeconds
    const progress = playOutElapsed === null ? 0 : Math.min(playOutElapsed / PLAY_OUT_SECONDS, 1)
    layout(1 - easeIn(progress))
    if (progress >= 1) camera.remove(titleRoot, button)
  }

  function buttonScreenRect() {
    const corners = [-1, 1].flatMap((x) => [-1, 1].map((y) => new Vector3((x * BUTTON_SIZE.x) / 2, (y * BUTTON_SIZE.y) / 2, BUTTON_SIZE.z / 2)))
    const projected = corners.map((corner) => button.localToWorld(corner).project(camera))
    const xs = projected.map((point) => ((point.x + 1) / 2) * window.innerWidth)
    const ys = projected.map((point) => ((1 - point.y) / 2) * window.innerHeight)
    return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) }
  }

  function playOut() {
    playOutElapsed = 0
  }

  return { update, buttonScreenRect, playOut }
}
