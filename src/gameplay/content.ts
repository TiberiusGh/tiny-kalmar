import { Vector3 } from 'three'

export interface NpcDefinition {
  id: string
  name: string
  color: string
  voicePitch: number
  direction: Vector3
  facingYaw: number
  idleLines: string[]
  walkLoopRadius?: number
}

export interface QuestStepDefinition {
  npcId: string
  goal: string
  lines: string[]
  icon: string
  toast: string
}

export interface QuestDefinition {
  id: string
  title: string
  steps: QuestStepDefinition[]
}

function directionFromSpawn(angleDegrees: number, azimuthDegrees: number) {
  const angle = (angleDegrees * Math.PI) / 180
  const azimuth = (azimuthDegrees * Math.PI) / 180
  return new Vector3(Math.sin(angle) * Math.cos(azimuth), Math.cos(angle), Math.sin(angle) * Math.sin(azimuth))
}

export const npcDefinitions: NpcDefinition[] = [
  {
    id: 'baker',
    name: 'Biscuit',
    color: '#f2a65a',
    voicePitch: 260,
    direction: directionFromSpawn(35, 20),
    facingYaw: 2.4,
    idleLines: ['Fresh bread, fresh bread!', 'The oven never sleeps on a small planet.'],
  },
  {
    id: 'lighthouseKeeper',
    name: 'Captain Moss',
    color: '#5b8fb9',
    voicePitch: 170,
    direction: directionFromSpawn(70, 110),
    facingYaw: -1.2,
    idleLines: ['The light turns once every minute.', 'I have counted every wave. Twice.'],
  },
  {
    id: 'gardener',
    name: 'Fern',
    color: '#7fb069',
    voicePitch: 330,
    direction: directionFromSpawn(45, 200),
    facingYaw: 0.6,
    idleLines: ['Mind the daisies, please!', 'Everything grows a bit faster here.'],
  },
  {
    id: 'astronomer',
    name: 'Stella',
    color: '#9b7fd1',
    voicePitch: 390,
    direction: directionFromSpawn(95, 290),
    facingYaw: 3.0,
    idleLines: ['The stars look close tonight.', 'Technically, we are all very small.'],
  },
  {
    id: 'postmaster',
    name: 'Olive',
    color: '#e56b6f',
    voicePitch: 300,
    direction: directionFromSpawn(55, 330),
    facingYaw: -2.0,
    idleLines: ['Every parcel finds its home.'],
  },
  {
    id: 'fisher',
    name: 'Pip',
    color: '#4fa3a5',
    voicePitch: 220,
    direction: directionFromSpawn(115, 40),
    facingYaw: 1.4,
    idleLines: ['Shh. The fish can hear you.', 'Not a single bite since Tuesday.'],
  },
  {
    id: 'kid',
    name: 'Nico',
    color: '#f4d35e',
    voicePitch: 470,
    direction: directionFromSpawn(80, 160),
    facingYaw: -0.4,
    idleLines: ['I ran all the way around the planet!', 'Wait, I ended up where I started.'],
  },
  {
    id: 'hiker',
    name: 'Barnaby',
    color: '#b5835a',
    voicePitch: 200,
    direction: directionFromSpawn(60, 250),
    facingYaw: 0,
    idleLines: ['Lovely day for a lap.', 'Tenth lap today. Personal best.'],
    walkLoopRadius: 0.14,
  },
  {
    id: 'beekeeper',
    name: 'Juniper',
    color: '#d9b43c',
    voicePitch: 360,
    direction: directionFromSpawn(105, 340),
    facingYaw: 0,
    idleLines: ['The bees are in a good mood.', 'Walk slowly. They like slow.'],
    walkLoopRadius: 0.1,
  },
]

export const questDefinitions: QuestDefinition[] = [
  {
    id: 'lostLetter',
    title: 'The Lost Letter',
    steps: [
      {
        npcId: 'baker',
        goal: 'Pick up the letter from Biscuit',
        icon: '✉️',
        toast: 'Letter received',
        lines: [
          'Oh, a messenger! Perfect timing.',
          'This letter has been in my apron for days. It is for Captain Moss at the lighthouse.',
          'Could you take it to him? He has been waiting.',
        ],
      },
      {
        npcId: 'lighthouseKeeper',
        goal: 'Deliver the letter to Captain Moss',
        icon: '✉️',
        toast: 'Delivered!',
        lines: [
          'A letter? For me?',
          '...It is from my sister. She says she is baking me a cake.',
          'Tell Biscuit I said thank you.',
        ],
      },
      {
        npcId: 'baker',
        goal: 'Tell Biscuit the letter arrived',
        icon: '🥐',
        toast: 'Warm croissant received',
        lines: [
          'He read it? Wonderful!',
          'Here, a croissant. Still warm. Do not tell anyone it is the last one.',
        ],
      },
    ],
  },
  {
    id: 'freshFlowers',
    title: 'Flowers for the Stars',
    steps: [
      {
        npcId: 'gardener',
        goal: 'Get a flower from Fern',
        icon: '🌸',
        toast: 'Flower received',
        lines: [
          'This one bloomed just this morning.',
          'Stella forgot to water her windowsill again. Could you bring her this flower?',
        ],
      },
      {
        npcId: 'astronomer',
        goal: 'Bring the flower to Stella',
        icon: '🌸',
        toast: 'Delivered!',
        lines: [
          'A flower! I was just wondering what was missing from my desk.',
          'Tell Fern the constellations say thank you.',
        ],
      },
    ],
  },
  {
    id: 'nightParcel',
    title: 'The Night Parcel',
    steps: [
      {
        npcId: 'postmaster',
        goal: 'Collect the parcel from Olive',
        icon: '📦',
        toast: 'Package received',
        lines: [
          'One parcel, handle with care.',
          'It rattles a little. That is normal. Probably.',
          'It is addressed to Pip, down by the water.',
        ],
      },
      {
        npcId: 'fisher',
        goal: 'Deliver the parcel to Pip',
        icon: '📦',
        toast: 'Delivered!',
        lines: [
          'My new fishing hooks! Finally.',
          'Here, I caught this one earlier. Nico has been asking for a fish all week.',
        ],
      },
      {
        npcId: 'kid',
        goal: 'Give the fish to Nico',
        icon: '🐟',
        toast: 'Fish delivered!',
        lines: [
          'A real fish! It is so shiny!',
          'I am going to name him... Sir Splash.',
          'You are the best messenger on the whole planet.',
        ],
      },
    ],
  },
]
