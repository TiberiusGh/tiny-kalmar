import { Matrix4, Quaternion, Vector3, type Scene } from 'three'
import type { Avatar } from '../character/avatar'
import { GENDERS, seededOutfit, switchGender, type Outfit } from '../character/outfit'
import type { Planet } from '../planet/planet'
import type { PathRoute } from '../kalmar/world/pathRoutes'
import type { Pocket } from '../kalmar/world/layout'
import { createTownsperson, type Townsperson } from './townsperson'
import { buildWalkGraph, type WalkGraph } from './walkGraph'

const WALKER_COUNT = 10
const MINIMUM_START_ROUTE_DISTANCE = 12
const START_FRACTION_STEP = 0.37
const VISIBLE_DISTANCE = 18
const MAXIMUM_FRAME_SECONDS = 0.1

interface Walker {
  person: Townsperson
  avatar: Avatar
}

interface Frame {
  deltaSeconds: number
  playerPosition: Vector3
}

function orientationFrom(forward: Vector3, up: Vector3) {
  const right = new Vector3().crossVectors(forward, up).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, forward.clone().negate()))
}

function startRouteIndices(graph: WalkGraph) {
  const indices = graph.routes.map((_, index) => index)
  return indices.filter((index) => graph.routes[index].totalDistance >= MINIMUM_START_ROUTE_DISTANCE)
}

export function townsfolkOutfit(index: number) {
  return switchGender(seededOutfit(`townsfolk-${index}`), GENDERS[index % GENDERS.length])
}

function createWalkers(graph: WalkGraph, createAvatar: (outfit: Outfit) => Avatar) {
  const startRoutes = startRouteIndices(graph)
  const walkerCount = Math.min(WALKER_COUNT, startRoutes.length)
  return Array.from({ length: walkerCount }, (_, index): Walker => ({
    avatar: createAvatar(townsfolkOutfit(index)),
    person: createTownsperson({
      graph,
      seed: index + 1,
      startRouteIndex: startRoutes[Math.floor((index * startRoutes.length) / walkerCount)],
      startFraction: (index * START_FRACTION_STEP) % 1,
    }),
  }))
}

export function createTownsfolk(options: {
  scene: Scene
  planet: Planet
  routes: PathRoute[]
  pockets: Pocket[]
  createAvatar: (outfit: Outfit) => Avatar
}) {
  const { scene, planet, routes, pockets, createAvatar } = options
  const walkers = createWalkers(buildWalkGraph(routes, pockets), createAvatar)
  const obstacles = walkers.map((walker) => walker.person.direction)
  const playerDirection = new Vector3()
  obstacles.push(playerDirection)
  for (const walker of walkers) scene.add(walker.avatar.object)

  function updateWalker(walker: Walker, frame: Frame) {
    const { person, avatar } = walker
    person.update(frame.deltaSeconds, obstacles)
    const position = planet.surfacePosition(person.direction)
    if (position.distanceTo(frame.playerPosition) > VISIBLE_DISTANCE) {
      avatar.object.visible = false
      return
    }
    avatar.object.visible = true
    avatar.object.position.copy(position)
    avatar.object.quaternion.copy(orientationFrom(person.forward, person.direction))
    avatar.update({ deltaSeconds: frame.deltaSeconds, horizontalSpeed: person.speed, inAir: false })
  }

  function update(frame: Frame) {
    playerDirection.copy(frame.playerPosition).normalize()
    const steppedFrame = { ...frame, deltaSeconds: Math.min(frame.deltaSeconds, MAXIMUM_FRAME_SECONDS) }
    for (const walker of walkers) updateWalker(walker, steppedFrame)
  }

  return { update, people: walkers.map((walker) => walker.person) }
}
