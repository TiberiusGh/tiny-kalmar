import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { createTownsperson, type Townsperson } from '../src/gameplay/townsperson'
import { buildWalkGraph } from '../src/gameplay/walkGraph'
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

const graph = buildWalkGraph(pathRoutes, Object.values<Pocket>(pockets))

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
