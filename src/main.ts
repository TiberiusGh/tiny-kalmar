import { DirectionalLight, Fog, HemisphereLight, PCFShadowMap, PerspectiveCamera, Scene, Timer, Vector3, WebGLRenderer } from 'three'
import '@fontsource/lilita-one'
import { createCollider } from './physics/collider'
import { createCharacterController, type CharacterState } from './character/controller'
import { createAvatar } from './character/avatar'
import { GESTURE_NAMES } from './character/avatarGestures'
import { createLanguageSwitch, t } from './i18n'
import { loadAvatarAssets } from './character/avatarAssets'
import { loadOutfit, saveOutfit } from './character/outfit'
import { createOutfitMenu } from './character/outfitMenu'
import { createFollowCamera } from './camera/followCamera'
import { createIntroCamera } from './camera/introCamera'
import { createKeyboard, idleMovement, type MovementInput } from './input/keyboard'
import { combineMovement } from './input/combineMovement'
import { createTouchControls } from './input/touchControls'
import { isTouchDevice } from './input/touchDevice'
import { createKalmarPlanet } from './kalmar/kalmarPlanet'
import { createKalmarWorld } from './kalmar/world/world'
import { placeDirection } from './kalmar/world/places'
import { placementMapping } from './kalmar/world/globe'
import { standingPositionOn } from './kalmar/world/standing'
import { standUpSpot } from './kalmar/world/standUpSpot'
import { spreadSpawnDirection } from './character/spawn'
import { createLampHalos } from './render/lampHalos'
import { browserLeafTexture } from './render/leafTextures'
import { createLampLights, findLampPositions } from './render/lampLights'
import { waterUniforms } from './render/waterSurface'
import { createToonPipeline } from './render/toonPipeline'
import { createSky, SKY_HORIZON_COLOR } from './render/sky'
import { createTimeOfDay } from './render/timeOfDay'
import { createMultiplayer, EMOTE_EMOJIS } from './network/multiplayer'
import { createGameplay } from './gameplay/gameplay'
import { createTitleScreen } from './gameplay/titleScreen'
import { createLoadingScreen } from './gameplay/loadingScreen'
import { createActivities } from './gameplay/activities/activities'
import { ringBell } from './gameplay/activities/bellSound'
import { createTownsfolk } from './gameplay/townsfolk'
import { routeClearance } from './gameplay/routeClearance'
import { createCoasterRiders } from './gameplay/coasterRiders'
import { createBirds } from './world/birds'
import { createChimneySmoke } from './world/chimneySmoke'
import { createFallingLeaves } from './world/fallingLeaves'
import { applySeason, currentSeason, type Season } from './render/season'
import { createSnowfall } from './render/snowfall'
import { createCreatures } from './kalmar/world/creatures/creatures'
import { loadCreatureModels } from './kalmar/world/creatures/creatureModels'
import { createRides } from './kalmar/world/rides/rides'
import { kalmarFlocks } from './kalmar/world/skyLife'
import { pockets, type Pocket } from './kalmar/world/layout'
import { pathRoutes } from './kalmar/world/pathRoutes'
import { createMuteButton, createSoundscape } from './audio/soundscape'
import { ambienceAmountsAt, footstepSurfaceAt } from './kalmar/world/surfaceSound'
import { logConsoleGreeting } from './consoleGreeting'

const SUN_DISTANCE = 30
const SHADOW_REACH_ABOVE = 18
const SHADOW_REACH_BELOW = 18
const SUN_REFERENCE_AXIS = new Vector3(0, 1, 0)
const CAPSULE_RADIUS = 0.22
const CAPSULE_HEIGHT = 1.1
const MAX_PIXEL_RATIO = isTouchDevice() ? 1.25 : 1.5
const SHADOW_MAP_SIZE = isTouchDevice() ? 1024 : 2048
const SHADOW_INTENSITY = 0.7
const EMOTE_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']
const GESTURE_KEYS = ['Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']
const PLANET_SILHOUETTE_MARGIN = 3

function serverUrl() {
  if (import.meta.env.DEV) return developmentServerUrl()
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${location.host}/ws`
}

function developmentServerUrl() {
  const override = new URLSearchParams(location.search).get('server')
  if (override) return override
  return `ws://${location.hostname}:3005/ws`
}

function createRenderer(container: HTMLElement) {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  container.appendChild(renderer.domElement)
  return renderer
}

function createSun(scene: Scene) {
  const sun = new DirectionalLight('#fff4e0', 2.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
  sun.shadow.camera.left = -14
  sun.shadow.camera.right = 14
  sun.shadow.camera.top = 14
  sun.shadow.camera.bottom = -14
  sun.shadow.camera.near = SUN_DISTANCE - SHADOW_REACH_ABOVE
  sun.shadow.camera.far = SUN_DISTANCE + SHADOW_REACH_BELOW
  sun.shadow.bias = -0.0015
  sun.shadow.normalBias = 0.3
  sun.shadow.intensity = SHADOW_INTENSITY
  const hemisphere = new HemisphereLight('#dff6ff', '#6b8f5e', 1.3)
  scene.add(sun, sun.target)
  scene.add(hemisphere)
  return { sun, hemisphere }
}

function leafColorIn(season: Season) {
  if (season === 'autumn') return '#d9822b'
  return '#8fbe6f'
}

function isLineOfSightBlocked(from: Vector3, to: Vector3) {
  const offset = to.clone().sub(from)
  const distance = offset.length()
  return collider.raycastFirst(from, offset.normalize(), distance - 0.3) !== null
}

const sunEast = new Vector3(1, 0, 0)

function transportedSunEast(up: Vector3) {
  sunEast.addScaledVector(up, -sunEast.dot(up))
  if (sunEast.lengthSq() < 1e-6) sunEast.crossVectors(SUN_REFERENCE_AXIS, up)
  return sunEast.normalize()
}

function sunDirectionAbove(position: Vector3, elevation: number) {
  const up = position.clone().normalize()
  const east = transportedSunEast(up).clone()
  const north = new Vector3().crossVectors(up, east)
  return east.multiplyScalar(0.3).addScaledVector(north, 0.22).addScaledVector(up, elevation).normalize()
}

function keepSunAbovePlayer(sun: DirectionalLight, character: CharacterState, elevation: number) {
  const sunDirection = sunDirectionAbove(character.position, elevation)
  sun.target.position.copy(character.position)
  sun.position.copy(character.position).addScaledVector(sunDirection, SUN_DISTANCE)
  waterUniforms.sunDirection.value.copy(sunDirection)
}

const GESTURE_ICONS = ['🤚', '⚖️', '🙌', '👉', '💃']

function emoteChoices() {
  const emojiChoices = EMOTE_EMOJIS.map((icon, index) => ({ icon, onChoose: () => multiplayer.emote(index) }))
  const gestureChoices = GESTURE_NAMES.map((name, index) => ({
    icon: GESTURE_ICONS[index],
    caption: t(`gesture.${name}`),
    onChoose: () => multiplayer.gesture(index),
  }))
  return [...emojiChoices, ...gestureChoices]
}

logConsoleGreeting()
const loadingScreen = createLoadingScreen()
const avatarAssetsReady = loadAvatarAssets()
const creatureModelsReady = loadCreatureModels()

const container = document.getElementById('app')!
const renderer = createRenderer(container)
const scene = new Scene()
const fog = new Fog(SKY_HORIZON_COLOR, 32, 90)
scene.fog = fog
const camera = new PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500)
const { sun, hemisphere } = createSun(scene)
const sky = createSky(scene)
const timeOfDay = createTimeOfDay({ sun, hemisphere, fog, sky })

await loadingScreen.showStage('planet')
const planet = createKalmarPlanet()
scene.add(planet.group)
await loadingScreen.showStage('town')
const props = createKalmarWorld(browserLeafTexture)
scene.add(props.group)
await loadingScreen.showStage('animals')
await creatureModelsReady
const creatures = createCreatures({ solidsByPocket: props.solidsByPocket })
scene.add(creatures.group)
const rides = createRides()
scene.add(rides.group)
const lampPositions = findLampPositions(props.group)
const lampLights = createLampLights(lampPositions)
const lampHalos = createLampHalos(lampPositions)
scene.add(lampHalos.object)
const collider = createCollider([planet.collisionGeometry, ...props.collisionGeometries])

function standingPosition(direction: Vector3) {
  return standingPositionOn(collider, planet.surfacePosition, direction)
}

const groundedPlanet = { ...planet, surfacePosition: standingPosition }

const controller = createCharacterController({
  collider,
  spawnPosition: planet.surfacePosition(spreadSpawnDirection(planet.spawnDirection, planet.radius)),
  capsuleRadius: CAPSULE_RADIUS,
  capsuleHeight: CAPSULE_HEIGHT,
  waterSurfaceRadius: planet.waterRadius,
})

await avatarAssetsReady
let outfit = loadOutfit()
const avatar = createAvatar(outfit)
scene.add(avatar.object)

const multiplayer = createMultiplayer({
  scene,
  createAvatar,
  serverUrl: serverUrl(),
  localAvatar: avatar,
  onRemoteBell: ringBell,
  onRemoteDessi: (towardsOland) => activities.startRemoteDessi(towardsOland),
})
const activities = createActivities({
  scene,
  planet,
  avatar,
  seats: props.benchSeats,
  coaster: rides.coaster,
  teleport: controller.teleport,
  standUpSpot: (seat) => standUpSpot(collider, seat),
  addObstacle: controller.addObstacle,
  announce: multiplayer.announce,
})
const outfitMenu = createOutfitMenu({
  initialOutfit: outfit,
  settings: [createLanguageSwitch(), createMuteButton()],
  onChange: (changedOutfit) => {
    outfit = changedOutfit
    avatar.setOutfit(changedOutfit)
    saveOutfit(changedOutfit)
  },
})
const gameplay = createGameplay({
  scene,
  camera,
  planet: groundedPlanet,
  footprints: props.footprints,
  createAvatar,
  isLineOfSightBlocked,
  emoteChoices: emoteChoices(),
  interactionPoints: activities.interactionPoints,
  isPlayerBusy: activities.isPlayerBusy,
})

const coasterRiders = createCoasterRiders({ scene, coaster: rides.coaster, createAvatar })
await loadingScreen.showStage('townsfolk')
const townsfolk = createTownsfolk({
  scene,
  routes: pathRoutes,
  pockets: Object.values<Pocket>(pockets),
  clearance: routeClearance(collider, planet.surfacePosition),
  createAvatar,
})
const birds = createBirds({ scene, flocks: kalmarFlocks() })
const chimneySmoke = createChimneySmoke({ scene, chimneyTops: props.chimneyTops })
const season = currentSeason()
applySeason(season)
const fallingLeaves = createFallingLeaves({
  scene,
  sources: season === 'winter' ? [] : props.leafSources,
  leafColor: leafColorIn(season),
  groundRadiusAt: (direction) => planet.terrainRadiusAt(direction),
})
const snowfall = season === 'winter' ? createSnowfall() : null
if (snowfall) scene.add(snowfall.object)
const soundscape = createSoundscape({ footstepSurfaceAt, ambienceAmountsAt })

const keyboard = createKeyboard()
const followCamera = createFollowCamera(camera, collider, renderer.domElement)
const touchControls = createTouchControls({
  onOrbit: followCamera.orbit,
  onZoom: followCamera.zoom,
  onTalk: gameplay.interact,
})
await loadingScreen.showStage('finishing')
const pipeline = createToonPipeline({ renderer, scene, camera })

const introCamera = createIntroCamera({ planetRadius: planet.radius + PLANET_SILHOUETTE_MARGIN, fog })
const titleScreen = createTitleScreen({ isReturningPlayer: gameplay.hasStartedQuests(), onBegin: beginIntroZoom })

function beginIntroZoom() {
  multiplayer.start()
  introCamera.startZoom(startPlaying)
}

function startPlaying() {
  titleScreen.revealGame()
  gameplay.showControlsHint()
}

window.addEventListener('keydown', (event) => {
  if (gameplay.isDialogOpen() || outfitMenu.isOpen() || introCamera.isActive()) return
  const emoteIndex = EMOTE_KEYS.indexOf(event.code)
  if (emoteIndex >= 0) multiplayer.emote(emoteIndex)
  const gestureIndex = GESTURE_KEYS.indexOf(event.code)
  if (gestureIndex >= 0) multiplayer.gesture(gestureIndex)
})

function teleportToPocket(pocketId: keyof typeof pockets, east: number, north: number) {
  const direction = placementMapping(pockets[pocketId]).directionAt([east, north])
  controller.teleport(planet.surfacePosition(direction).addScaledVector(direction, 0.3))
}

if (import.meta.env.DEV)
  Object.assign(window, {
    tinyPlanet: { townsfolk, activities, scene, camera, avatar, controller, planet, placeDirection, collider, teleportToPocket, followCamera },
  })

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  pipeline.setSize(window.innerWidth, window.innerHeight, renderer.getPixelRatio())
})

const timer = new Timer()
timer.connect(document)

function isMoving(movement: MovementInput) {
  return movement.right !== 0 || movement.forward !== 0 || movement.jumpRequested
}

function frame(timestamp: number) {
  timer.update(timestamp)
  const deltaSeconds = Math.min(timer.getDelta(), 0.1)
  const elapsedSeconds = timer.getElapsed()
  const isInputBlocked = gameplay.isDialogOpen() || introCamera.isActive()
  touchControls.update({ isInputBlocked, actionLabel: gameplay.touchActionLabel() })
  const movement = isInputBlocked ? idleMovement : combineMovement(keyboard.readMovement(), touchControls.readMovement())
  if (isMoving(movement)) outfitMenu.close()

  const character = controller.update(deltaSeconds, movement, followCamera.forward())
  activities.update({ deltaSeconds, character, movement })
  soundscape.update({
    deltaSeconds,
    position: character.position,
    horizontalSpeed: character.horizontalSpeed,
    inAir: character.inAir,
  })
  avatar.object.position.copy(character.position)
  avatar.object.quaternion.copy(character.quaternion)
  avatar.update({ deltaSeconds, horizontalSpeed: character.horizontalSpeed, inAir: character.inAir })

  followCamera.update(character, deltaSeconds)
  activities.applyCamera(camera)
  introCamera.update(deltaSeconds)
  followCamera.turn(introCamera.cameraYawStep(deltaSeconds))
  introCamera.applyCamera(camera, { up: character.up, heading: followCamera.heading() })
  pipeline.setTiltShift(introCamera.overviewShare())
  sky.update({ camera, up: character.up, elapsedSeconds })
  const lighting = timeOfDay.update(elapsedSeconds)
  keepSunAbovePlayer(sun, character, lighting.sunElevation)
  lampLights.update(character.position)
  lampHalos.update()
  props.update({ elapsedSeconds, characterPosition: character.position, characterSpeed: character.horizontalSpeed })
  gameplay.update({ deltaSeconds, elapsedSeconds, playerPosition: character.position })
  townsfolk.update({ deltaSeconds, playerPosition: character.position })
  birds.update(elapsedSeconds)
  chimneySmoke.update(elapsedSeconds)
  fallingLeaves.update({ deltaSeconds, playerPosition: character.position })
  snowfall?.update({ centre: camera.position, up: character.up, elapsedSeconds, deltaSeconds })
  creatures.update({ deltaSeconds, elapsedSeconds, characterPosition: character.position })
  rides.update({ deltaSeconds, elapsedSeconds, characterPosition: character.position })
  coasterRiders.update({ deltaSeconds, isVisible: rides.group.visible })
  multiplayer.update({ deltaSeconds, elapsedSeconds, local: { ...character, outfit } })

  pipeline.render()
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
requestAnimationFrame(() => loadingScreen.finish())
