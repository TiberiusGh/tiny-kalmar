import { createSkinnedCreatureRig } from './skinnedCreatureRig'

export function createZebraRig() {
  return createSkinnedCreatureRig({
    model: 'zebra',
    height: 1,
    clips: { idle: 'Idle', walk: 'Walk', run: 'Run' },
    walkClipSpeed: 0.45,
    runSpeedThreshold: 0.9,
    neckBone: 'Neck',
    headBone: 'Head',
    grazingNeckAngle: 1.1,
    grazingHeadAngle: 0.4,
  })
}
