import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { chooseInteraction, nearestInteractionInRange, type InteractionPoint } from '../src/gameplay/interactions'

function pointAt(x: number, radius: number): InteractionPoint {
  return { position: new Vector3(x, 0, 0), radius, label: { sv: 'x', en: 'x' }, onActivate: () => {} }
}

const player = new Vector3(0, 0, 0)

describe('nearestInteractionInRange', () => {
  test('picks the nearest point whose radius contains the player', () => {
    const far = pointAt(2, 3)
    const near = pointAt(1, 3)
    expect(nearestInteractionInRange([far, near], player)).toBe(near)
  })

  test('ignores points out of range', () => {
    expect(nearestInteractionInRange([pointAt(5, 1)], player)).toBeUndefined()
  })
})

describe('chooseInteraction', () => {
  test('returns the nearest point when no npc can be talked to', () => {
    const point = pointAt(1, 2)
    expect(chooseInteraction({ points: [point], playerPosition: player, canTalkToNpc: false })).toBe(point)
  })

  test('gives priority to a talkable npc', () => {
    expect(chooseInteraction({ points: [pointAt(1, 2)], playerPosition: player, canTalkToNpc: true })).toBeUndefined()
  })
})
