import { describe, expect, test } from 'vitest'
import { decodeState, EMOTE_COUNT, EMOTE_ID_LIMIT, encodeState } from '../src/network/protocol'

describe('emote ids', () => {
  test('a gesture id placed after the emoji ids survives a round trip', () => {
    const gestureId = EMOTE_COUNT + 1
    expect(decodeState(encodeState({ emote: gestureId }))).toEqual({ emote: gestureId })
  })

  test('ids past the last gesture are rejected', () => {
    expect(decodeState(encodeState({ emote: EMOTE_ID_LIMIT }))).toBeNull()
  })
})
