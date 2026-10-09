import { Color } from 'three'
import type { SeededRandom } from '../../world/seededRandom'
import { FACADE_COLORS, HOUSE_ROOF_COLORS, PLINTH_DARKNESS, type BuildingStyle } from '../buildings/palette'
import { levelsToHeight } from '../projection'
import type { HouseDistrict } from './cityLayout'

const FALU_FACADE_COLORS = ['#a23a2a', '#b04632', '#933626', '#a8402e']
const FALU_ROOF_COLORS = ['#3f4247', '#55504c', '#4a3f3b']
const FALU_PLINTH_COLOR = '#f3ecdc'
const LEVEL_RANGE = { minimum: 2, maximum: 4 }
const SEED_RANGE = 1000000

function differentIndex(itemCount: number, previousIndex: number, random: SeededRandom) {
  if (itemCount < 2) return 0
  const index = random.integer(0, itemCount - 1)
  if (index !== previousIndex) return index
  return (index + 1) % itemCount
}

function styleFrom(facade: Color, plinth: Color, roof: string, levels: number, random: SeededRandom): BuildingStyle {
  return { facade, plinth, roof: new Color(roof), wallHeight: levelsToHeight(levels), seed: random.integer(0, SEED_RANGE) }
}

function pastelStyle(previousFacadeIndex: number, random: SeededRandom) {
  const facadeIndex = differentIndex(FACADE_COLORS.length, previousFacadeIndex, random)
  const facade = new Color(FACADE_COLORS[facadeIndex])
  const style = styleFrom(facade, facade.clone().multiplyScalar(PLINTH_DARKNESS), random.pick(HOUSE_ROOF_COLORS), random.integer(LEVEL_RANGE.minimum, LEVEL_RANGE.maximum), random)
  return { style, facadeIndex }
}

function faluStyle(previousFacadeIndex: number, random: SeededRandom) {
  const facadeIndex = differentIndex(FALU_FACADE_COLORS.length, previousFacadeIndex, random)
  const style = styleFrom(new Color(FALU_FACADE_COLORS[facadeIndex]), new Color(FALU_PLINTH_COLOR), random.pick(FALU_ROOF_COLORS), random.integer(LEVEL_RANGE.minimum, LEVEL_RANGE.maximum - 1), random)
  return { style, facadeIndex }
}

export function houseStyleRow(count: number, district: HouseDistrict, random: SeededRandom) {
  const styles: BuildingStyle[] = []
  let previousFacadeIndex = -1
  for (let house = 0; house < count; house++) {
    const next = district === 'falu' ? faluStyle(previousFacadeIndex, random) : pastelStyle(previousFacadeIndex, random)
    styles.push(next.style)
    previousFacadeIndex = next.facadeIndex
  }
  return styles
}

export function civicStyle(roofColor: string, random: SeededRandom, wallHeight: number): BuildingStyle {
  const facade = new Color('#f6f3ea')
  return { facade, plinth: facade.clone().multiplyScalar(PLINTH_DARKNESS), roof: new Color(roofColor), wallHeight, seed: random.integer(0, SEED_RANGE) }
}
