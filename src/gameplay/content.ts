import { Vector3 } from 'three'
import type { Localized } from '../i18n'

export interface NpcDefinition {
  id: string
  name: string
  color: string
  voicePitch: number
  direction: Vector3
  facingYaw: number
  idleLines: Localized[]
  walkLoopRadius?: number
}

export interface QuestStepDefinition {
  npcId: string
  goal: Localized
  lines: Localized[]
  icon: string
  toast: Localized
}

export interface QuestDefinition {
  id: string
  title: Localized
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
    idleLines: [
      { sv: 'Färskt bröd, färskt bröd!', en: 'Fresh bread, fresh bread!' },
      { sv: 'Ugnen sover aldrig på en liten planet.', en: 'The oven never sleeps on a small planet.' },
    ],
  },
  {
    id: 'lighthouseKeeper',
    name: 'Captain Moss',
    color: '#5b8fb9',
    voicePitch: 170,
    direction: directionFromSpawn(70, 110),
    facingYaw: -1.2,
    idleLines: [
      { sv: 'Ljuset snurrar en gång varje minut.', en: 'The light turns once every minute.' },
      { sv: 'Jag har räknat varje våg. Två gånger.', en: 'I have counted every wave. Twice.' },
    ],
  },
  {
    id: 'gardener',
    name: 'Fern',
    color: '#7fb069',
    voicePitch: 330,
    direction: directionFromSpawn(45, 200),
    facingYaw: 0.6,
    idleLines: [
      { sv: 'Passa på tusenskönan, tack!', en: 'Mind the daisies, please!' },
      { sv: 'Allt växer lite snabbare här.', en: 'Everything grows a bit faster here.' },
    ],
  },
  {
    id: 'astronomer',
    name: 'Stella',
    color: '#9b7fd1',
    voicePitch: 390,
    direction: directionFromSpawn(95, 290),
    facingYaw: 3.0,
    idleLines: [
      { sv: 'Stjärnorna ser nära ut i kväll.', en: 'The stars look close tonight.' },
      { sv: 'Tekniskt sett är vi alla väldigt små.', en: 'Technically, we are all very small.' },
    ],
  },
  {
    id: 'postmaster',
    name: 'Olive',
    color: '#e56b6f',
    voicePitch: 300,
    direction: directionFromSpawn(55, 330),
    facingYaw: -2.0,
    idleLines: [{ sv: 'Varje paket hittar sitt hem.', en: 'Every parcel finds its home.' }],
  },
  {
    id: 'fisher',
    name: 'Pip',
    color: '#4fa3a5',
    voicePitch: 220,
    direction: directionFromSpawn(115, 40),
    facingYaw: 1.4,
    idleLines: [
      { sv: 'Psst. Fiskarna kan höra dig.', en: 'Shh. The fish can hear you.' },
      { sv: 'Inte en enda bett sedan tisdag.', en: 'Not a single bite since Tuesday.' },
    ],
  },
  {
    id: 'kid',
    name: 'Nico',
    color: '#f4d35e',
    voicePitch: 470,
    direction: directionFromSpawn(80, 160),
    facingYaw: -0.4,
    idleLines: [
      { sv: 'Jag sprang hela vägen runt planeten!', en: 'I ran all the way around the planet!' },
      { sv: 'Vänta, jag hamnade där jag började.', en: 'Wait, I ended up where I started.' },
    ],
  },
  {
    id: 'hiker',
    name: 'Barnaby',
    color: '#b5835a',
    voicePitch: 200,
    direction: directionFromSpawn(60, 250),
    facingYaw: 0,
    idleLines: [
      { sv: 'Härlig dag för ett varv.', en: 'Lovely day for a lap.' },
      { sv: 'Tionde varvet idag. Personligt rekord.', en: 'Tenth lap today. Personal best.' },
    ],
    walkLoopRadius: 0.14,
  },
  {
    id: 'beekeeper',
    name: 'Juniper',
    color: '#d9b43c',
    voicePitch: 360,
    direction: directionFromSpawn(105, 340),
    facingYaw: 0,
    idleLines: [
      { sv: 'Bina är på bra humör.', en: 'The bees are in a good mood.' },
      { sv: 'Gå långsamt. De gillar långsamhet.', en: 'Walk slowly. They like slow.' },
    ],
    walkLoopRadius: 0.1,
  },
]

export const questDefinitions: QuestDefinition[] = [
  {
    id: 'lostLetter',
    title: { sv: 'Det förlorade brevet', en: 'The Lost Letter' },
    steps: [
      {
        npcId: 'baker',
        goal: { sv: 'Hämta brevet från Biscuit', en: 'Pick up the letter from Biscuit' },
        icon: '✉️',
        toast: { sv: 'Brev mottagit', en: 'Letter received' },
        lines: [
          { sv: 'Åh, en budbarare! Perfekt tid.', en: 'Oh, a messenger! Perfect timing.' },
          { sv: 'Det här brevet har legat i min förkläde i dagar. Det är till Captain Moss vid fyren.', en: 'This letter has been in my apron for days. It is for Captain Moss at the lighthouse.' },
          { sv: 'Kan du ta det till honom? Han har väntat.', en: 'Could you take it to him? He has been waiting.' },
        ],
      },
      {
        npcId: 'lighthouseKeeper',
        goal: { sv: 'Leverera brevet till Captain Moss', en: 'Deliver the letter to Captain Moss' },
        icon: '✉️',
        toast: { sv: 'Levererat!', en: 'Delivered!' },
        lines: [
          { sv: 'Ett brev? För mig?', en: 'A letter? For me?' },
          { sv: '...Det är från min syster. Hon säger att hon bakar en tårta åt mig.', en: '...It is from my sister. She says she is baking me a cake.' },
          { sv: 'Säg till Biscuit att jag tackar.', en: 'Tell Biscuit I said thank you.' },
        ],
      },
      {
        npcId: 'baker',
        goal: { sv: 'Berätta för Biscuit att brevet kom fram', en: 'Tell Biscuit the letter arrived' },
        icon: '🥐',
        toast: { sv: 'Varm croissant mottagen', en: 'Warm croissant received' },
        lines: [
          { sv: 'Han läste det? Underbart!', en: 'He read it? Wonderful!' },
          { sv: 'Här, en croissant. Fortfarande varm. Säg inte till någon att det är den sista.', en: 'Here, a croissant. Still warm. Do not tell anyone it is the last one.' },
        ],
      },
    ],
  },
  {
    id: 'freshFlowers',
    title: { sv: 'Blommor för stjärnorna', en: 'Flowers for the Stars' },
    steps: [
      {
        npcId: 'gardener',
        goal: { sv: 'Få en blomma från Fern', en: 'Get a flower from Fern' },
        icon: '🌸',
        toast: { sv: 'Blomma mottagen', en: 'Flower received' },
        lines: [
          { sv: 'Den här blomde precis i morse.', en: 'This one bloomed just this morning.' },
          { sv: 'Stella glömde att vattna sitt fönsterbräde igen. Kan du ta med henne den här blomman?', en: 'Stella forgot to water her windowsill again. Could you bring her this flower?' },
        ],
      },
      {
        npcId: 'astronomer',
        goal: { sv: 'Ta blomman till Stella', en: 'Bring the flower to Stella' },
        icon: '🌸',
        toast: { sv: 'Levererat!', en: 'Delivered!' },
        lines: [
          { sv: 'En blomma! Jag undrade precis vad som fattades på mitt skrivbord.', en: 'A flower! I was just wondering what was missing from my desk.' },
          { sv: 'Säg till Fern att konstellationerna tackar.', en: 'Tell Fern the constellations say thank you.' },
        ],
      },
    ],
  },
  {
    id: 'nightParcel',
    title: { sv: 'Nattpaket', en: 'The Night Parcel' },
    steps: [
      {
        npcId: 'postmaster',
        goal: { sv: 'Hämta paketet från Olive', en: 'Collect the parcel from Olive' },
        icon: '📦',
        toast: { sv: 'Paket mottagit', en: 'Package received' },
        lines: [
          { sv: 'Ett paket, hantera med försiktighet.', en: 'One parcel, handle with care.' },
          { sv: 'Det skramlar lite. Det är normalt. Troligen.', en: 'It rattles a little. That is normal. Probably.' },
          { sv: 'Det är adresserat till Pip, nere vid vattnet.', en: 'It is addressed to Pip, down by the water.' },
        ],
      },
      {
        npcId: 'fisher',
        goal: { sv: 'Leverera paketet till Pip', en: 'Deliver the parcel to Pip' },
        icon: '📦',
        toast: { sv: 'Levererat!', en: 'Delivered!' },
        lines: [
          { sv: 'Mina nya fiskkrokar! Äntligen.', en: 'My new fishing hooks! Finally.' },
          { sv: 'Här, jag fångade den här tidigare. Nico har frågat efter en fisk hela veckan.', en: 'Here, I caught this one earlier. Nico has been asking for a fish all week.' },
        ],
      },
      {
        npcId: 'kid',
        goal: { sv: 'Ge fisken till Nico', en: 'Give the fish to Nico' },
        icon: '🐟',
        toast: { sv: 'Fisk levererad!', en: 'Fish delivered!' },
        lines: [
          { sv: 'En riktig fisk! Den glittrar så!', en: 'A real fish! It is so shiny!' },
          { sv: 'Jag ska kalla honom... Sir Splash.', en: 'I am going to name him... Sir Splash.' },
          { sv: 'Du är den bästa budbararen på hela planeten.', en: 'You are the best messenger on the whole planet.' },
        ],
      },
    ],
  },
]
