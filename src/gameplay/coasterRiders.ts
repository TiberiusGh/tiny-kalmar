import type { Scene } from 'three'
import type { Avatar } from '../character/avatar'
import { orientationFrom } from '../character/controller'
import { GENDERS, seededOutfit, switchGender, type Outfit } from '../character/outfit'
import type { RollerCoasterTrain } from '../kalmar/world/rides/rollerCoasterRide'
import { PLAYER_SEAT_INDEX } from './activities/coasterRide'

const RIDER_SEATS = [0, 1, 3, 4, 5, 6, 8, 9, 11]

function riderOutfit(index: number) {
  return switchGender(seededOutfit(`coaster-rider-${index}`), GENDERS[index % GENDERS.length])
}

export function createCoasterRiders(options: { scene: Scene; coaster: RollerCoasterTrain; createAvatar: (outfit: Outfit) => Avatar }) {
  const riders = RIDER_SEATS.filter((seatIndex) => seatIndex !== PLAYER_SEAT_INDEX).map((seatIndex, index) => {
    const avatar = options.createAvatar(riderOutfit(index))
    avatar.setSeated(true)
    options.scene.add(avatar.object)
    return { avatar, seatIndex }
  })
  let cheeredCrests = options.coaster.crestCount()

  function cheerOnNewCrest() {
    if (options.coaster.crestCount() === cheeredCrests) return
    cheeredCrests = options.coaster.crestCount()
    riders.forEach(({ avatar }) => avatar.playGesture('cheer'))
  }

  function update(frame: { deltaSeconds: number; isVisible: boolean }) {
    riders.forEach(({ avatar }) => (avatar.object.visible = frame.isVisible))
    if (!frame.isVisible) return
    cheerOnNewCrest()
    for (const { avatar, seatIndex } of riders) {
      const seat = options.coaster.seats[seatIndex]
      avatar.object.position.copy(seat.position)
      avatar.object.quaternion.copy(orientationFrom(seat.forward, seat.up))
      avatar.update({ deltaSeconds: frame.deltaSeconds, horizontalSpeed: 0, inAir: false })
    }
  }

  return { update }
}
