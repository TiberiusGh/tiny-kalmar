import { createSkinnedCreatureRig } from './skinnedCreatureRig'

export function createZebraRig() {
  return createSkinnedCreatureRig({
    model: 'zebra',
    height: 0.9,
    clips: { idle: 'Idle', walk: 'Walk', run: 'Run' },
    walkClipSpeed: 0.45,
    runSpeedThreshold: 0.9,
    neckBone: 'Neck',
    headBone: 'Head',
    footBones: ['FrontFootL', 'FrontFootR', 'BackFootL', 'BackFootR'],
    grazingNeckAngle: 1.1,
    grazingHeadAngle: 0.4,
  })
}
