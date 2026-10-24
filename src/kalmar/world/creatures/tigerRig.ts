import { createSkinnedCreatureRig } from './skinnedCreatureRig'

export function createTigerRig() {
  return createSkinnedCreatureRig({
    model: 'tiger',
    height: 0.75,
    clips: { idle: null, walk: 'Run', run: null },
    walkClipSpeed: 2,
    runSpeedThreshold: Infinity,
    neckBone: 'Bip01_Neck_05',
    headBone: 'Bip01_Head_06',
    grazingNeckAngle: 0.6,
    grazingHeadAngle: 0.3,
  })
}
