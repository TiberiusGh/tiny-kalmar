import { describe, expect, test } from 'vitest'
import { STATION_FACADE, stationDoorLayout } from '../src/kalmar/world/pockets/station'

const WINDOW_FRAME_MARGIN = 0.06
const MINIMUM_GAP = 0.05

describe('station facade', () => {
  const { windowRow, awning, sign, upperTrimBottom } = STATION_FACADE
  const windowTop = windowRow.bottomHeight + windowRow.height

  test('awnings sit above the window row instead of cutting across it', () => {
    expect(awning.bottom).toBeGreaterThanOrEqual(windowTop + MINIMUM_GAP)
  })

  test('the sign sits between the window row and the upper trim band', () => {
    expect(sign.bottom).toBeGreaterThanOrEqual(windowTop + MINIMUM_GAP)
    expect(sign.top).toBeLessThanOrEqual(upperTrimBottom - MINIMUM_GAP)
  })

  test('the door replaces the window slot at its centre', () => {
    const { slots, doorSlot, doorFraction } = stationDoorLayout()
    expect((doorSlot + 0.5) / slots).toBeCloseTo(doorFraction, 5)
  })

  test('windows beside the door leave room for the door frame', () => {
    const { wallLength, slots, door } = stationDoorLayout()
    const slotWidth = wallLength / slots
    const gapBesideDoor = slotWidth - door.width / 2 - windowRow.width / 2 - WINDOW_FRAME_MARGIN
    expect(gapBesideDoor).toBeGreaterThan(0)
  })
})
