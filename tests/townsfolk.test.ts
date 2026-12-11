import { Vector3 } from 'three'
import { clearedWalkGraph, worldClearance } from './support/walkGraph'
import { describe, expect, test } from 'vitest'
import { createTownsperson, type Townsperson } from '../src/gameplay/townsperson'
import { buildWalkGraph, buildWalkGraphBetweenFrames } from '../src/gameplay/walkGraph'
import { SEA_RADIUS } from '../src/kalmar/projection'
import { pockets, type Pocket } from '../src/kalmar/world/layout'
import { pathRoutes } from '../src/kalmar/world/pathRoutes'

const TICK_SECONDS = 1 / 30
const SIMULATED_MINUTES = 10
const DEVIATION_CHECK_INTERVAL_TICKS = 30
const MAXIMUM_STEP_UNITS = 1.4 * TICK_SECONDS
const MAXIMUM_TURN_RADIANS = 3.2 * TICK_SECONDS + 0.01
const MAXIMUM_ROUTE_DEVIATION = 3
const MINIMUM_DISTINCT_NODES = 4
const PERSON_COUNT = 6
const CROWD_COUNT = 12
const SPIN_WINDOW_TICKS = 4 / TICK_SECONDS
const SPIN_WINDOW_STRIDE_TICKS = 15
const STANDING_SPEED = 0.35
const MAXIMUM_TURN_WHILE_STANDING = Math.PI * 2
const MAXIMUM_DIRECTION_FLIPS = 20
const VISIBLE_TURN_PER_TICK = 0.01

const graph = clearedWalkGraph()

function arcDistance(from: Vector3, to: Vector3) {
  return from.angleTo(to) * SEA_RADIUS
}

function nearestRouteDeviation(direction: Vector3) {
  let nearest = Infinity
  for (const route of graph.routes) {
    for (const sample of route.directions) nearest = Math.min(nearest, arcDistance(direction, sample))
  }
  return nearest
}

function headingChange(previousForward: Vector3, previousDirection: Vector3, forward: Vector3) {
  const flattened = forward.clone().addScaledVector(previousDirection, -forward.dot(previousDirection)).normalize()
  return previousForward.angleTo(flattened)
}

function createPerson(index: number) {
  return createTownsperson({
    graph,
    seed: index + 1,
    startRouteIndex: (index * 7) % graph.routes.length,
    startFraction: (index * 0.37) % 1,
    floorNear: worldClearance().floorNear,
  })
}

function worstOf(values: Map<Townsperson, number>, person: Townsperson, value: number) {
  values.set(person, Math.max(values.get(person) ?? 0, value))
}

describe('walk graph', () => {
  test('joins world paths and pocket lanes into shared junctions', () => {
    const junctions = graph.nodeDepartures.filter((departures) => departures.length >= 3)
    expect(graph.routes.length).toBeGreaterThan(pathRoutes.length)
    expect(junctions.length).toBeGreaterThan(10)
  })
})

describe('townsfolk', () => {
  const people = Array.from({ length: PERSON_COUNT }, (_, index) => createPerson(index))
  const obstacles = people.map((person) => person.direction)
  const worstStep = new Map<Townsperson, number>()
  const worstTurn = new Map<Townsperson, number>()
  const worstDeviation = new Map<Townsperson, number>()
  const tickCount = (SIMULATED_MINUTES * 60) / TICK_SECONDS

  for (let tick = 0; tick < tickCount; tick++) {
    for (const person of people) {
      const previousDirection = person.direction.clone()
      const previousForward = person.forward.clone()
      person.update(TICK_SECONDS, obstacles)
      worstOf(worstStep, person, arcDistance(previousDirection, person.direction))
      worstOf(worstTurn, person, headingChange(previousForward, previousDirection, person.forward))
      if (tick % DEVIATION_CHECK_INTERVAL_TICKS === 0) worstOf(worstDeviation, person, nearestRouteDeviation(person.direction))
    }
  }

  test('never move farther in a tick than their walking speed allows', () => {
    for (const person of people) expect(worstStep.get(person)).toBeLessThan(MAXIMUM_STEP_UNITS)
  })

  test('never turn faster than the turn rate', () => {
    for (const person of people) expect(worstTurn.get(person)).toBeLessThan(MAXIMUM_TURN_RADIANS)
  })

  test('visit several different junctions', () => {
    for (const person of people) expect(person.visitedNodes.size).toBeGreaterThanOrEqual(MINIMUM_DISTINCT_NODES)
  })

  test('stay on their routes', () => {
    for (const person of people) expect(worstDeviation.get(person)).toBeLessThan(MAXIMUM_ROUTE_DEVIATION)
  })

  test('give the same walk for the same seed', () => {
    const first = createPerson(2)
    const second = createPerson(2)
    for (let tick = 0; tick < 2000; tick++) {
      first.update(TICK_SECONDS, [first.direction])
      second.update(TICK_SECONDS, [second.direction])
    }
    expect(first.direction.distanceTo(second.direction)).toBe(0)
  })
})

function signedHeadingChange(previousForward: Vector3, previousDirection: Vector3, forward: Vector3) {
  const flattened = forward.clone().addScaledVector(previousDirection, -forward.dot(previousDirection)).normalize()
  return Math.atan2(new Vector3().crossVectors(previousForward, flattened).dot(previousDirection), previousForward.dot(flattened))
}

function windows<Value>(series: Value[]) {
  const result: Value[][] = []
  for (let start = 0; start + SPIN_WINDOW_TICKS <= series.length; start += SPIN_WINDOW_STRIDE_TICKS) result.push(series.slice(start, start + SPIN_WINDOW_TICKS))
  return result
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

function directionFlips(turns: number[]) {
  return turns
    .slice(1)
    .filter(
      (turn, index) => Math.abs(turn) > VISIBLE_TURN_PER_TICK && Math.abs(turns[index]) > VISIBLE_TURN_PER_TICK && Math.sign(turn) !== Math.sign(turns[index]),
    ).length
}

describe('townsfolk in a crowd', () => {
  const crowd = Array.from({ length: CROWD_COUNT }, (_, index) => createPerson(index))
  const obstacles = crowd.map((person) => person.direction)
  const turns = crowd.map(() => [] as number[])
  const speeds = crowd.map(() => [] as number[])
  const tickCount = (SIMULATED_MINUTES * 60) / TICK_SECONDS

  for (let tick = 0; tick < tickCount; tick++) {
    crowd.forEach((person, index) => {
      const previousDirection = person.direction.clone()
      const previousForward = person.forward.clone()
      person.update(TICK_SECONDS, obstacles)
      turns[index].push(signedHeadingChange(previousForward, previousDirection, person.forward))
      speeds[index].push(person.speed)
    })
  }

  test('never spin on the spot', () => {
    const spins = crowd.flatMap((_, index) => {
      const speedWindows = windows(speeds[index])
      return windows(turns[index])
        .map((window, windowIndex) => ({ netTurn: Math.abs(sum(window)), meanSpeed: sum(speedWindows[windowIndex]) / window.length }))
        .filter(({ netTurn, meanSpeed }) => meanSpeed < STANDING_SPEED && netTurn > MAXIMUM_TURN_WHILE_STANDING)
        .map(({ netTurn }) => `person ${index} turned ${netTurn.toFixed(1)} rad in 4 s while standing`)
    })
    expect(spins.slice(0, 5)).toEqual([])
  })

  test('do not jitter left and right', () => {
    for (const series of turns) expect(Math.max(...windows(series).map(directionFlips))).toBeLessThanOrEqual(MAXIMUM_DIRECTION_FLIPS)
  })
})

describe('walk graph built between frames', () => {
  const someRoutes = pathRoutes.slice(0, 12)
  const somePockets = Object.values<Pocket>(pockets)
    .filter((pocket) => (pocket.kit.walkRoutes ?? []).length > 0)
    .slice(0, 2)

  test('lets other work run while it builds the same graph as building in one go', async () => {
    let otherTasks = 0
    const otherWork = setInterval(() => otherTasks++, 0)
    const betweenFrames = await buildWalkGraphBetweenFrames(someRoutes, somePockets, worldClearance())
    clearInterval(otherWork)
    expect(otherTasks).toBeGreaterThan(0)
    expect(betweenFrames).toEqual(buildWalkGraph(someRoutes, somePockets, worldClearance()))
  })
})
