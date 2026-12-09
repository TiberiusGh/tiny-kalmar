import { FOLIAGE_SWAY_UNIFORMS, PLAYER_SIGHT_UNIFORMS } from './foliageSway'
import {
  Color,
  DepthTexture,
  FrontSide,
  HalfFloatType,
  Mesh,
  NearestFilter,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Material,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { createAdaptiveResolution } from './adaptiveResolution'
import {
  compositeFragmentShader,
  compositeVertexShader,
  normalIdFragmentShader,
  normalIdVertexShader,
} from './outlineShaders'

const OUTLINE_COLOR = '#363a3c'
const REFERENCE_HEIGHT = 1080
const LINE_WIDTH_AT_REFERENCE_HEIGHT = 0.85
const MIN_LINE_WIDTH = 1
const NORMAL_BACKGROUND_COLOR = new Color(0.5, 0.5, 1)

function isExcludedFromOutline(object: Object3D) {
  return object.userData.excludeFromOutline === true
}

function isNonMeshRenderable(object: Object3D) {
  return 'isSprite' in object || 'isPoints' in object || 'isLine' in object
}

function hasTransparentMaterial(object: Object3D) {
  if (!(object instanceof Mesh)) return false
  const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material]
  return materials.some((entry) => entry.transparent)
}

function shouldHideInNormalPass(object: Object3D) {
  return isExcludedFromOutline(object) || isNonMeshRenderable(object) || hasTransparentMaterial(object)
}

function stableObjectId(object: Object3D) {
  const hashed = Math.abs(Math.sin(object.id * 12.9898) * 43758.5453) % 1
  return 0.1 + 0.9 * hashed
}

function createRenderTargets(width: number, height: number) {
  const colorTarget = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples: 0 })
  const normalIdTarget = new WebGLRenderTarget(width, height, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthTexture: new DepthTexture(width, height),
  })
  const outputTarget = new WebGLRenderTarget(width, height, { depthBuffer: false })
  return { colorTarget, normalIdTarget, outputTarget }
}

function createNormalIdMaterial() {
  return new ShaderMaterial({
    uniforms: { objectId: { value: 0 }, swayWeight: { value: 0 }, ...FOLIAGE_SWAY_UNIFORMS, ...PLAYER_SIGHT_UNIFORMS },
    vertexShader: normalIdVertexShader,
    fragmentShader: normalIdFragmentShader,
    side: FrontSide,
    vertexColors: true,
  })
}

function createCompositeMaterial(camera: PerspectiveCamera) {
  return new ShaderMaterial({
    uniforms: {
      colorTexture: { value: null },
      normalIdTexture: { value: null },
      depthTexture: { value: null },
      resolution: { value: new Vector2(1, 1) },
      cameraNear: { value: camera.near },
      cameraFar: { value: camera.far },
      lineWidth: { value: MIN_LINE_WIDTH },
      outlineColor: { value: new Color(OUTLINE_COLOR).convertLinearToSRGB() },
      cameraProjection: { value: camera.projectionMatrix },
      cameraProjectionInverse: { value: camera.projectionMatrixInverse },
      tiltShift: { value: 0 },
    },
    vertexShader: compositeVertexShader,
    fragmentShader: compositeFragmentShader,
    depthTest: false,
    depthWrite: false,
  })
}

export function createToonPipeline(options: { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera }) {
  const { renderer, scene, camera } = options

  const initialSize = renderer.getDrawingBufferSize(new Vector2())
  let { colorTarget, normalIdTarget, outputTarget } = createRenderTargets(initialSize.x, initialSize.y)
  const normalIdMaterial = createNormalIdMaterial()
  const compositeMaterial = createCompositeMaterial(camera)
  const compositeQuad = new FullScreenQuad(compositeMaterial)
  const antialiasPass = new SMAAPass()
  antialiasPass.renderToScreen = true

  let cssWidth = renderer.domElement.clientWidth || window.innerWidth
  let cssHeight = renderer.domElement.clientHeight || window.innerHeight
  let basePixelRatio = renderer.getPixelRatio()
  let lastFrameMilliseconds = performance.now()

  const adaptiveResolution = createAdaptiveResolution({
    onMultiplierChange: () => applySize(),
  })

  function applySize() {
    renderer.setPixelRatio(basePixelRatio * adaptiveResolution.multiplier)
    renderer.setSize(cssWidth, cssHeight)
    const bufferSize = renderer.getDrawingBufferSize(new Vector2())
    colorTarget.setSize(bufferSize.x, bufferSize.y)
    normalIdTarget.setSize(bufferSize.x, bufferSize.y)
    outputTarget.setSize(bufferSize.x, bufferSize.y)
    antialiasPass.setSize(bufferSize.x, bufferSize.y)
    compositeMaterial.uniforms.resolution.value.copy(bufferSize)
    compositeMaterial.uniforms.lineWidth.value = lineWidthFor(bufferSize.y)
  }

  function lineWidthFor(bufferHeight: number) {
    return Math.max(MIN_LINE_WIDTH, LINE_WIDTH_AT_REFERENCE_HEIGHT * (bufferHeight / REFERENCE_HEIGHT))
  }

  function renderColorPass() {
    renderer.setRenderTarget(colorTarget)
    renderer.render(scene, camera)
  }

  function prepareObjectsForNormalPass(restoreCallbacks: Array<() => void>) {
    function visit(object: Object3D) {
      if (!object.visible) return
      if (shouldHideInNormalPass(object)) {
        object.visible = false
        restoreCallbacks.push(() => (object.visible = true))
        return
      }
      if (object instanceof Mesh) assignObjectIdOnRender(object, restoreCallbacks)
      object.children.forEach(visit)
    }
    visit(scene)
  }

  function assignObjectIdOnRender(object: Object3D, restoreCallbacks: Array<() => void>) {
    const originalOnBeforeRender = object.onBeforeRender
    const objectId = stableObjectId(object)
    object.onBeforeRender = (...args) => {
      normalIdMaterial.uniforms.objectId.value = objectId
      normalIdMaterial.uniforms.swayWeight.value = object.userData.swaysInWind === true ? 1 : 0
      normalIdMaterial.uniformsNeedUpdate = true
      originalOnBeforeRender.apply(object, args)
    }
    restoreCallbacks.push(() => (object.onBeforeRender = originalOnBeforeRender))
  }

  function renderNormalIdPass() {
    const restoreCallbacks: Array<() => void> = []
    prepareObjectsForNormalPass(restoreCallbacks)

    const previousBackground = scene.background
    const previousOverrideMaterial = scene.overrideMaterial
    const previousShadowAutoUpdate = renderer.shadowMap.autoUpdate
    const previousClearColor = renderer.getClearColor(new Color())
    const previousClearAlpha = renderer.getClearAlpha()

    scene.background = null
    scene.overrideMaterial = normalIdMaterial
    renderer.shadowMap.autoUpdate = false
    renderer.setClearColor(NORMAL_BACKGROUND_COLOR, 0)

    renderer.setRenderTarget(normalIdTarget)
    renderer.render(scene, camera)

    scene.background = previousBackground
    scene.overrideMaterial = previousOverrideMaterial
    renderer.shadowMap.autoUpdate = previousShadowAutoUpdate
    renderer.setClearColor(previousClearColor, previousClearAlpha)
    restoreCallbacks.forEach((restore) => restore())
  }

  function renderComposite() {
    compositeMaterial.uniforms.colorTexture.value = colorTarget.texture
    compositeMaterial.uniforms.normalIdTexture.value = normalIdTarget.texture
    compositeMaterial.uniforms.depthTexture.value = normalIdTarget.depthTexture
    compositeMaterial.uniforms.cameraNear.value = camera.near
    compositeMaterial.uniforms.cameraFar.value = camera.far
    renderer.setRenderTarget(outputTarget)
    compositeQuad.render(renderer)
  }

  function renderAntialiased() {
    antialiasPass.render(renderer, outputTarget, outputTarget, 0, false)
  }

  function trackFrameTime() {
    const nowMilliseconds = performance.now()
    adaptiveResolution.recordFrame((nowMilliseconds - lastFrameMilliseconds) / 1000)
    lastFrameMilliseconds = nowMilliseconds
  }

  function render() {
    trackFrameTime()
    renderColorPass()
    renderNormalIdPass()
    renderComposite()
    renderAntialiased()
  }

  function setSize(width: number, height: number, pixelRatio: number) {
    cssWidth = width
    cssHeight = height
    basePixelRatio = pixelRatio / adaptiveResolution.multiplier
    applySize()
  }

  applySize()

  function setTiltShift(amount: number) {
    compositeMaterial.uniforms.tiltShift.value = amount
  }

  return { render, setSize, setTiltShift }
}
