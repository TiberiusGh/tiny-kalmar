import { Quaternion, Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import type { Avatar } from '../src/character/avatar'
import type { CharacterState } from '../src/character/controller'
import { createCoasterRide, PLAYER_SEAT_INDEX } from '../src/gameplay/activities/coasterRide'
import { createRides } from '../src/kalmar/world/rides/rides'

const TICK_SECONDS = 1 / 30
const STANDING_STILL = { forward: 0, right: 0, sprint: false, jumpRequested: false }

function fakeAvatar() {
  const seatedChanges: boolean[] = []
  const avatar = { setSeated: (isSeated: boolean) => seatedChanges.push(isSeated) } as unknown as Avatar
  return { avatar, seatedChanges }
}

function standingCharacter(): CharacterState {
  return { position: new Vector3(), up: new Vector3(0, 1, 0), quaternion: new Quaternion(), horizontalSpeed: 0, inAir: false }
}

describe('riding Äppelmasken', () => {
  const rides = createRides()
  const { avatar, seatedChanges } = fakeAvatar()
  const character = standingCharacter()
  const ride = createCoasterRide({ coaster: rides.coaster, avatar, teleport: () => {}, announce: () => {} })
  rides.update({ elapsedSeconds: 0, deltaSeconds: 6 })
  ride.interactionPoint.onActivate()
  const lapsBefore = rides.coaster.lapsCompleted()
  let farthestFromStation = 0
  let ticksUntilOff = 0

  while (ticksUntilOff < 120 / TICK_SECONDS && (ride.isWaiting() || ride.isRiding())) {
    rides.update({ elapsedSeconds: ticksUntilOff * TICK_SECONDS, deltaSeconds: TICK_SECONDS })
    ride.update({ character, movement: STANDING_STILL })
    if (ride.isRiding()) {
      expect(character.position.distanceTo(rides.coaster.seats[PLAYER_SEAT_INDEX].position)).toBeLessThan(1e-6)
      farthestFromStation = Math.max(farthestFromStation, character.position.distanceTo(rides.coaster.boardingPosition))
    }
    ticksUntilOff += 1
  }

  test('waits for the train, rides one full lap and steps off on the platform', () => {
    expect(seatedChanges).toEqual([true, false])
    expect(rides.coaster.lapsCompleted()).toBe(lapsBefore + 1)
    expect(farthestFromStation).toBeGreaterThan(2)
    expect(character.position.distanceTo(rides.coaster.exitPosition)).toBeLessThan(1e-6)
  })

  test('walking away while waiting cancels the boarding', () => {
    const waitingRide = createCoasterRide({ coaster: rides.coaster, avatar: fakeAvatar().avatar, teleport: () => {}, announce: () => {} })
    waitingRide.interactionPoint.onActivate()
    while (rides.coaster.isDwelling()) rides.update({ elapsedSeconds: 0, deltaSeconds: TICK_SECONDS })
    waitingRide.update({ character: standingCharacter(), movement: { ...STANDING_STILL, forward: 1 } })
    expect(waitingRide.isWaiting()).toBe(false)
    expect(waitingRide.isRiding()).toBe(false)
  })
})
