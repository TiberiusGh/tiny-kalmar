import { Matrix4, Quaternion, Vector3, type Scene } from 'three'
import type { Avatar } from '../character/avatar'
import { GENDERS, seededOutfit, switchGender, type Outfit } from '../character/outfit'
import type { PathRoute } from '../kalmar/world/pathRoutes'
import type { Pocket } from '../kalmar/world/layout'
import { createTownsperson, type Townsperson } from './townsperson'
import type { RouteClearance } from './routeClearance'
import { buildWalkGraphBetweenFrames, type WalkGraph } from './walkGraph'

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

function createWalkers(graph: WalkGraph, clearance: RouteClearance, createAvatar: (outfit: Outfit) => Avatar) {
  const startRoutes = startRouteIndices(graph)
  const walkerCount = Math.min(WALKER_COUNT, startRoutes.length)
  return Array.from({ length: walkerCount }, (_, index): Walker => ({
    avatar: createAvatar(townsfolkOutfit(index)),
    person: createTownsperson({
      graph,
      seed: index + 1,
      startRouteIndex: startRoutes[Math.floor((index * startRoutes.length) / walkerCount)],
      startFraction: (index * START_FRACTION_STEP) % 1,
      floorNear: clearance.floorNear,
    }),
  }))
}

export function createTownsfolk(options: {
  scene: Scene
  routes: PathRoute[]
  pockets: Pocket[]
  clearance: RouteClearance
  createAvatar: (outfit: Outfit) => Avatar
}) {
  const { scene, routes, pockets, clearance, createAvatar } = options
  const walkers: Walker[] = []
  const playerDirection = new Vector3()
  const obstacles = [playerDirection]

  async function sendWalkersOut() {
    const graph = await buildWalkGraphBetweenFrames(routes, pockets, clearance)
    for (const walker of createWalkers(graph, clearance, createAvatar)) {
      walker.avatar.object.visible = false
      scene.add(walker.avatar.object)
      walkers.push(walker)
      obstacles.push(walker.person.direction)
    }
  }
  void sendWalkersOut()

  function updateWalker(walker: Walker, frame: Frame) {
    const { person, avatar } = walker
    person.update(frame.deltaSeconds, obstacles)
    const position = person.direction.clone().multiplyScalar(person.feetRadius())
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

  return { update }
}
