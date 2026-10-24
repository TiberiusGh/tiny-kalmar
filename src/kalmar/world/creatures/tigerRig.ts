import { createSkinnedCreatureRig } from './skinnedCreatureRig'

export function createTigerRig() {
  return createSkinnedCreatureRig({
    model: 'tiger',
    height: 0.5,
    clips: { idle: null, walk: 'Run', run: null },
    walkClipSpeed: 0.8,
    runSpeedThreshold: Infinity,
    neckBone: 'Bip01_Neck_05',
    headBone: 'Bip01_Head_06',
    footBones: ['Bip01_L_Toe0Nub_034', 'Bip01_R_Toe0Nub_040', 'Bip01_L_Finger0Nub_022', 'Bip01_R_Finger0Nub_028'],
    grazingNeckAngle: 0.6,
    grazingHeadAngle: 0.3,
  })
}
