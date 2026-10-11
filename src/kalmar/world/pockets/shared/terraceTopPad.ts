import type { Color } from 'three'
import type { OrientedFrame } from '../../../buildings/orientedFrame'
import { addPad } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const TOP_PAD_LIFT = 0.025

export function addTerraceTopPad(parts: PocketParts, frame: OrientedFrame, terraceHeight: number, color: Color) {
  addPad(parts.details, frame, terraceHeight + TOP_PAD_LIFT, color)
}
