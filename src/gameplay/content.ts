import type { Localized } from '../i18n'
import type { Outfit } from '../character/outfit'
import type { UnitPoint } from '../kalmar/sphericalGeometry'

export interface NpcLocation {
  place: string
  offset: UnitPoint
}

export interface DialogLink {
  label: Localized
  url: string
}

export interface WalkOval {
  halfLong: number
  halfShort: number
  turnDegrees: number
}

export interface StoryLine {
  text: Localized
  links: DialogLink[]
}

export interface NpcDefinition {
  id: string
  name: string
  color: string
  voicePitch: number
  location: NpcLocation
  facingYaw: number
  idleLines: Localized[]
  walkLoopRadius?: number
  walkOval?: WalkOval
  story?: StoryLine[]
  outfit?: Partial<Outfit>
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

export const npcDefinitions: NpcDefinition[] = [
  {
    id: 'sexton',
    name: 'Klockar-Sten',
    color: '#6d597a',
    voicePitch: 180,
    location: { place: 'Kalmar domkyrka', offset: [-3, 0] },
    facingYaw: 2.4,
    outfit: {
      gender: 'men',
      head: 'head-beard',
      top: 'top-jacket',
      topColor: '#33333d',
      bottom: 'bottom-jeans',
      bottomColor: '#33333d',
      shoes: 'shoes-loafers',
      shoesColor: '#33333d',
    },
    idleLines: [
      { sv: 'Psst. Domkyrkan har bra akustik. Även för viskningar.', en: 'Psst. The cathedral has great acoustics. Even for whispers.' },
      {
        sv: 'Jag har många trappsteg och en tung nyckelknippa. Det är ett heltidsjobb.',
        en: 'I have lots of steps and a heavy bunch of keys. It is a full-time job.',
      },
      { sv: 'Barockens mästare Tessin ritade det här. Jag putsar det.', en: 'Tessin the baroque master designed this. I polish it.' },
    ],
  },
  {
    id: 'iceCreamSeller',
    name: 'Glass-Greta',
    color: '#f28fad',
    voicePitch: 340,
    location: { place: 'Larmtorget', offset: [1.5, 0.5] },
    facingYaw: -1.2,
    outfit: { gender: 'women', head: 'head-bob', top: 'top-tee', topColor: '#f2f2f2', bottom: 'bottom-skirt', bottomColor: '#4a90e2', shoes: 'shoes-sneakers' },
    idleLines: [
      { sv: 'Glass! Glass! Måsarna fick inte smaka.', en: 'Ice cream! Ice cream! The seagulls did not get a taste.' },
      { sv: 'Det är sommar i Kalmar. Eller så är det bara glassens fel.', en: 'It is summer in Kalmar. Or maybe it is just the ice cream.' },
      { sv: 'Dagens smak: lakrits och havssalt.', en: 'Flavour of the day: liquorice and sea salt.' },
    ],
  },
  {
    id: 'fisher',
    name: 'Fiskar-Folke',
    color: '#4fa3a5',
    voicePitch: 210,
    location: { place: 'Kajen', offset: [0, 0] },
    facingYaw: 1.4,
    outfit: {
      gender: 'men',
      head: 'head-farmer',
      top: 'top-overalls',
      topColor: '#2f4a7a',
      bottom: 'bottom-jeans',
      bottomColor: '#2f4a7a',
      shoes: 'shoes-boots',
      shoesColor: '#33333d',
    },
    idleLines: [
      { sv: 'Psst. Abborren kan höra dig.', en: 'Shh. The perch can hear you.' },
      { sv: 'Inte ett napp sedan tisdag. Sundet vilar.', en: 'Not a single bite since Tuesday. The strait is resting.' },
      { sv: 'Där borta ligger Öland. Någonstans.', en: 'Over there lies Öland. Somewhere.' },
    ],
  },
  {
    id: 'museumGuide',
    name: 'Guiden Maja',
    color: '#3d8361',
    voicePitch: 310,
    location: { place: 'Unionsmonumentet', offset: [-1.5, -1] },
    facingYaw: 0.6,
    outfit: {
      gender: 'women',
      head: 'head-updo',
      top: 'top-jacket',
      topColor: '#2f4a7a',
      bottom: 'bottom-skirt',
      bottomColor: '#2f4a7a',
      shoes: 'shoes-loafers',
    },
    idleLines: [
      {
        sv: 'Här skrev man ihop tre länder år 1397. Stämplade nog tre gånger.',
        en: 'Three countries were glued together here in 1397. Probably stamped three times.',
      },
      { sv: 'Kronan sjönk 1676. Vi har kanonerna kvar.', en: 'The Kronan sank in 1676. We still have the cannons.' },
      { sv: 'Fråga mig vad som helst. Utom var toaletten ligger.', en: 'Ask me anything. Except where the toilet is.' },
    ],
  },
  {
    id: 'castleGuard',
    name: 'Slottsvakt Sture',
    color: '#b5483a',
    voicePitch: 150,
    location: { place: 'Slottsön', offset: [0, 0] },
    facingYaw: 2.28,
    outfit: {
      gender: 'men',
      head: 'head-short',
      hairColor: '#5a3825',
      top: 'top-jacket',
      topColor: '#2f64c8',
      bottom: 'bottom-jeans',
      bottomColor: '#fecc02',
      shoes: 'shoes-boots',
      shoesColor: '#33333d',
      accessories: ['guardHelmet', 'halberd'],
    },
    idleLines: [
      { sv: 'Halt! ...Nej, skämt. Gå på.', en: 'Halt! ...Just kidding. Carry on.' },
      { sv: 'Jag har stått här sedan 1100-talet. Känns det som.', en: 'I have stood here since the 1100s. Feels like it.' },
      { sv: 'Vallgraven är full av historia. Och lite vatten.', en: 'The moat is full of history. And some water.' },
    ],
  },
  {
    id: 'queenMargareta',
    name: 'Drottning Margareta',
    color: '#7b2d8e',
    voicePitch: 280,
    location: { place: 'Kalmar slott', offset: [0.7, -2.35] },
    walkOval: { halfLong: 1.8, halfShort: 1.15, turnDegrees: 90 },
    facingYaw: 2.03,
    outfit: {
      gender: 'women',
      head: 'head-updo',
      hairColor: '#d9c58a',
      top: 'top-gown',
      topColor: '#8e4fc8',
      bottom: 'bottom-gown',
      bottomColor: '#8e4fc8',
      shoes: 'shoes-loafers',
      shoesColor: '#33333d',
      accessories: ['crown', 'cape', 'sceptre'],
    },
    idleLines: [
      { sv: 'Jag förenade Norden. Sedan blev jag trött.', en: 'I united the North. Then I got tired.' },
      { sv: 'Ja, kronan är tung. Nej, jag lånar inte ut den.', en: 'Yes, the crown is heavy. No, I will not lend it.' },
      { sv: 'Fika är också diplomati.', en: 'Coffee and cake is diplomacy too.' },
    ],
  },
  {
    id: 'tourist',
    name: 'Turisten Tom',
    color: '#e9c46a',
    voicePitch: 230,
    location: { place: 'Stortorget', offset: [5, -1.5] },
    facingYaw: -0.4,
    outfit: {
      gender: 'men',
      head: 'head-spiky',
      top: 'top-tank',
      topColor: '#f2d64b',
      bottom: 'bottom-shorts',
      bottomColor: '#c9b79c',
      shoes: 'shoes-sandals',
    },
    idleLines: [
      { sv: 'Kartan säger att jag står i havet.', en: 'The map says I am standing in the sea.' },
      { sv: 'Alla gator här ser likadana ut. Charmiga, men likadana.', en: 'All the streets here look the same. Charming, but the same.' },
      { sv: 'Jag har gått fem varv runt torget. Det är ett bra torg.', en: 'I have walked five laps around the square. It is a good square.' },
    ],
    walkLoopRadius: 1.4,
  },
  {
    id: 'seagullKid',
    name: 'Måsse',
    color: '#f4d35e',
    voicePitch: 470,
    location: { place: 'Gamla vattentornet', offset: [2.4, -0.6] },
    facingYaw: 0.2,
    outfit: {
      gender: 'men',
      head: 'head-short',
      top: 'top-hoodie',
      topColor: '#3fb8af',
      bottom: 'bottom-shorts',
      bottomColor: '#2f4a7a',
      shoes: 'shoes-sneakers',
    },
    idleLines: [
      { sv: 'Jag har tagit tid. Måsar flyger snabbare när man har pommes.', en: 'I timed them. Seagulls fly faster when you have chips.' },
      { sv: 'Den där heter Kenneth. Han är min ärkefiende.', en: 'That one is Kenneth. He is my arch-enemy.' },
      { sv: 'Skrik! Skrik! Jag pratar måsiska.', en: 'Screech! Screech! I speak seagull.' },
    ],
    walkLoopRadius: 1.2,
  },
  {
    id: 'musician',
    name: 'Gitarr-Gunnar',
    color: '#5b8fb9',
    voicePitch: 195,
    location: { place: 'Lilla Torget', offset: [-1, 0] },
    facingYaw: 2.0,
    outfit: { gender: 'men', head: 'head-spiky', top: 'top-vest', bottom: 'bottom-ripped' },
    idleLines: [
      { sv: 'Den här sången handlar om Kalmar. Alla tolv verserna.', en: 'This song is about Kalmar. All twelve verses.' },
      { sv: 'Lägg en slant i gitarrfodralet. Eller en kanelbulle.', en: 'Put a coin in the guitar case. Or a cinnamon bun.' },
      { sv: 'Måsarna är min körsektion. Ostämd, men entusiastisk.', en: 'The seagulls are my choir. Out of tune, but enthusiastic.' },
    ],
  },
  {
    id: 'tiberius',
    name: 'Tiberius',
    color: '#4a90e2',
    voicePitch: 170,
    location: { place: 'Psykiatrin', offset: [0, 0] },
    facingYaw: 0,
    story: [
      {
        text: {
          sv: 'Hej, jag heter Tiberius! Jag byggde den här lilla Kalmar-planeten. Jag är blivande mjukvaruutvecklare med sjukhuserfarenhet som legitimerad sjuksköterska, och jag läser webbprogrammering på Linnéuniversitetet.',
          en: "Hi, I'm Tiberius! I made this tiny Kalmar planet. I'm an aspiring software engineer with hospital experience as a registered nurse, and I study web programming at Linnaeus University.",
        },
        links: [],
      },
      {
        text: {
          sv: 'Screams mäter hur högljudd vår nyfödda är i rummet med en ESP32. Inget rått ljud sparas. Byggt med C, MQTT, InfluxDB och Grafana.',
          en: 'Screams measures how loud our newborn makes the room, using an ESP32. No raw audio is stored. Built with C, MQTT, InfluxDB and Grafana.',
        },
        links: [
          { label: { sv: 'Webbsida', en: 'Website' }, url: 'https://screams.tiberiusgh.com' },
          { label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/TiberiusGh/1dv027-iot' },
        ],
      },
      {
        text: {
          sv: 'Medistat håller koll på läkemedelsuttag och berikar dem med Sveriges nationella receptstatistik. Byggt med TypeScript, NestJS och React.',
          en: "Medistat is a medication dispensing tracker, enriched with Sweden's national prescription statistics. Built with TypeScript, NestJS and React.",
        },
        links: [
          { label: { sv: 'Webbsida', en: 'Website' }, url: 'https://medistat.tiberiusgh.com' },
          { label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/Medistat-Tiberiusgh' },
        ],
      },
      {
        text: {
          sv: 'Memora är en flashkortsapp byggd med vanilla Web Components och inloggning med flera leverantörer.',
          en: 'Memora is a flashcard app built with vanilla Web Components and sign-in with several providers.',
        },
        links: [
          { label: { sv: 'Webbsida', en: 'Website' }, url: 'https://memora.tiberiusgh.com' },
          { label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/Memora-Tiberiusgh' },
        ],
      },
      {
        text: {
          sv: 'Magic Wand: vinka mot ett smart uttag för att tända lampan. Ett ESP32-projekt som min partner godkände.',
          en: 'Magic Wand: wave at a smart plug to switch the lamp on. An ESP32 project my partner approved of.',
        },
        links: [{ label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/TiberiusGh/magic-wand' }],
      },
      {
        text: {
          sv: 'Personal Web Desktop är ett macOS-inspirerat skrivbord som körs i webbläsaren.',
          en: 'Personal Web Desktop is a macOS-inspired desktop that runs in the browser.',
        },
        links: [
          { label: { sv: 'Webbsida', en: 'Website' }, url: 'https://pwd.tiberiusgh.com' },
          { label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/TiberiusGh/Personal-Web-Desktop-PWD' },
        ],
      },
      {
        text: {
          sv: 'CRUD Snippets är en hanterare för kodsnuttar med inloggning. Byggd med Node.js, Express och MongoDB.',
          en: 'CRUD Snippets is a code-snippet manager with sign-in. Built with Node.js, Express and MongoDB.',
        },
        links: [
          { label: { sv: 'Webbsida', en: 'Website' }, url: 'https://crud.tiberiusgh.com' },
          { label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/TiberiusGh/crud' },
        ],
      },
      {
        text: {
          sv: 'Läs mer om mig och alla mina projekt på min sida. Tack för att du spelade!',
          en: 'Read more about me and all my projects on my site. Thanks for playing!',
        },
        links: [
          { label: { sv: 'tiberiusgh.com', en: 'tiberiusgh.com' }, url: 'https://tiberiusgh.com' },
          { label: { sv: 'GitHub', en: 'GitHub' }, url: 'https://github.com/TiberiusGh' },
        ],
      },
    ],
    outfit: {
      gender: 'men',
      head: 'head-short',
      hairColor: '#2b1d14',
      skinColor: '#f7d7bd',
      top: 'top-tee',
      topColor: '#b9d8ee',
      bottom: 'bottom-jeans',
      bottomColor: '#b9d8ee',
      shoes: 'shoes-sneakers',
      shoesColor: '#f2f2f2',
      accessories: ['glasses', 'beard', 'sideHair'],
      hidesScalpHair: true,
    },
    idleLines: [
      {
        sv: 'Hej! Blivande mjukvaruutvecklare, legitimerad sjuksköterska i grunden. Och ja, jag byggde hela den här planeten.',
        en: 'Hi! Aspiring software engineer, registered nurse by background. And yes, I built this whole planet.',
      },
      {
        sv: 'På dagarna sjukvård, på kvällarna datavetenskap. Jag pluggar till 2027.',
        en: 'Healthcare by day, computer science by night. I study until 2027.',
      },
      {
        sv: 'Jag byggde en ljudmätare med en ESP32. Den mäter ljudnivån men sparar aldrig något ljud.',
        en: 'I built a noise meter with an ESP32. It measures the volume but never stores any sound.',
      },
      {
        sv: 'Hemma tänder jag lampan genom att vinka åt den. Godkänd av min partner, vilket är det svåraste testet.',
        en: 'At home I turn the lamp on by waving at it. Approved by my partner, which is the hardest test there is.',
      },
      {
        sv: 'Jag har byggt ett helt macOS-skrivbord som körs i webbläsaren. Kolla in tiberiusgh.com!',
        en: 'I built a whole macOS-style desktop that runs in the browser. Check out tiberiusgh.com!',
      },
      { sv: 'Ta hand om dig själv, och om varandra.', en: 'Take care of yourself, and of each other.' },
    ],
  },
]

export const questDefinitions: QuestDefinition[] = [
  {
    id: 'kingsLetter',
    title: { sv: 'Kungens brev', en: "The King's Letter" },
    steps: [
      {
        npcId: 'sexton',
        goal: { sv: 'Hämta det förseglade brevet hos Klockar-Sten i domkyrkan', en: 'Pick up the sealed letter from Klockar-Sten at the cathedral' },
        icon: '✉️',
        toast: { sv: 'Förseglat brev mottaget', en: 'Sealed letter received' },
        lines: [
          { sv: 'Ah, en budbärare! Du kommer lägligt.', en: 'Ah, a messenger! You come just in time.' },
          {
            sv: 'Det här brevet har legat bakom altaret sedan 1397. Ingen vågade posta det.',
            en: 'This letter has been behind the altar since 1397. Nobody dared to post it.',
          },
          {
            sv: 'Det ska till drottning Margareta på Kalmar slott. Över bron, förbi vakten.',
            en: 'It is for Queen Margareta at Kalmar Castle. Over the bridge, past the guard.',
          },
        ],
      },
      {
        npcId: 'castleGuard',
        goal: { sv: 'Visa brevet för slottsvakten vid slottsön', en: 'Show the letter to the castle guard by the castle islet' },
        icon: '🗝️',
        toast: { sv: 'Porten öppnas', en: 'The gate opens' },
        lines: [
          { sv: 'Halt! Vem där? ...Åh, en budbärare med kunglig post.', en: 'Halt! Who goes there? ...Oh, a messenger with royal mail.' },
          {
            sv: 'Tre kronor på sigillet. Det ser äkta ut. Eller så är det en chokladkaka.',
            en: 'Three crowns on the seal. Looks genuine. Or it is a chocolate bar.',
          },
          { sv: 'Gå in. Drottningen sitter i Rikssalen och ser dramatisk ut.', en: 'Go in. The queen is in the great hall looking dramatic.' },
        ],
      },
      {
        npcId: 'queenMargareta',
        goal: { sv: 'Lämna brevet till drottning Margareta i slottet', en: 'Hand the letter to Queen Margareta in the castle' },
        icon: '👑',
        toast: { sv: 'Levererat till drottningen!', en: 'Delivered to the queen!' },
        lines: [
          { sv: 'Ett brev! Efter 600 år. Posten har blivit snabbare.', en: 'A letter! After 600 years. The post has gotten faster.' },
          {
            sv: '...Det står bara: "Kan vi ses och prata om unionen?" Underskrivet: Alla.',
            en: '...It only says: "Can we meet and talk about the union?" Signed: Everyone.',
          },
          {
            sv: 'Kalmarunionen höll i 126 år. Det är längre än de flesta grupparbeten.',
            en: 'The Kalmar Union lasted 126 years. That is longer than most group projects.',
          },
          { sv: 'Tack, kära budbärare. Du är hedersriddare i dag.', en: 'Thank you, dear messenger. You are an honorary knight today.' },
        ],
      },
    ],
  },
  {
    id: 'iceCreamForFisher',
    title: { sv: 'Glass till fiskaren', en: 'Ice Cream for the Fisher' },
    steps: [
      {
        npcId: 'iceCreamSeller',
        goal: { sv: 'Hämta en glass av Glass-Greta på Larmtorget', en: 'Get an ice cream from Glass-Greta at Larmtorget' },
        icon: '🍦',
        toast: { sv: 'Glass mottagen', en: 'Ice cream received' },
        lines: [
          {
            sv: 'En budbärare! Perfekt. Folke har inte ätit något sötare än tång på hela veckan.',
            en: 'A messenger! Perfect. Folke has not had anything sweeter than seaweed all week.',
          },
          {
            sv: 'Här är en lakrits- och havssaltglass. Spring! Det är sommar och den smälter fort.',
            en: 'Here is a liquorice and sea salt cone. Run! It is summer and it melts fast.',
          },
          { sv: 'Fiskar-Folke står vid södra kajen, nära Jordbroporten.', en: 'Fiskar-Folke is on the southern quay, near Jordbroporten.' },
        ],
      },
      {
        npcId: 'fisher',
        goal: { sv: 'Leverera glassen till Fiskar-Folke på kajen', en: 'Deliver the ice cream to Fiskar-Folke on the quay' },
        icon: '🍦',
        toast: { sv: 'Glass levererad!', en: 'Ice cream delivered!' },
        lines: [
          { sv: 'Glass! Till mig? Och den är nästan hel!', en: 'Ice cream! For me? And it is almost whole!' },
          { sv: '...Okej, en mås tog en tredjedel. Men tanken räknas.', en: '...Okay, a seagull took a third. But it is the thought that counts.' },
          {
            sv: 'Ta den här snäckan till Greta. Den är värd mer än en fisk. Fiskar kan jag få gratis.',
            en: 'Take this shell to Greta. It is worth more than a fish. Fish I get for free.',
          },
        ],
      },
      {
        npcId: 'iceCreamSeller',
        goal: { sv: 'Ge snäckan till Glass-Greta', en: 'Give the shell to Glass-Greta' },
        icon: '🐚',
        toast: { sv: 'Gratis strut vunnen', en: 'Free cone won' },
        lines: [
          { sv: 'En snäcka från Folke! Han är så romantisk.', en: 'A shell from Folke! He is so romantic.' },
          { sv: 'Jag lägger den bland de andra. Här, en strut på huset.', en: 'I will put it with the others. Here, a cone on the house.' },
        ],
      },
    ],
  },
  {
    id: 'lostTourist',
    title: { sv: 'Den vilsna turisten', en: 'The Lost Tourist' },
    steps: [
      {
        npcId: 'tourist',
        goal: { sv: 'Prata med Turisten Tom vid Stortorget', en: 'Talk to Turisten Tom near Stortorget' },
        icon: '🗺️',
        toast: { sv: 'Uppdrag: hitta vattentornet', en: 'Mission: find the water tower' },
        lines: [
          { sv: 'Åh, ursäkta! Du ser ut som någon som kan sin planet.', en: 'Oh, excuse me! You look like someone who knows their planet.' },
          {
            sv: 'Jag letar efter Gamla vattentornet. Kartan visar bara en stor blå fläck.',
            en: 'I am looking for the Old Water Tower. The map just shows a big blue blob.',
          },
          {
            sv: 'Kan du fråga guiden Maja vid Unionsmonumentet? Hon kan allt om Kalmar.',
            en: 'Could you ask Maja the guide at the Union Monument? She knows everything about Kalmar.',
          },
        ],
      },
      {
        npcId: 'museumGuide',
        goal: { sv: 'Fråga guiden Maja vid Unionsmonumentet om vägen', en: 'Ask Maja the guide at the Union Monument for directions' },
        icon: '📍',
        toast: { sv: 'Vägbeskrivning mottagen', en: 'Directions received' },
        lines: [
          {
            sv: 'Gamla vattentornet? Lätt. Gå norrut tills du ser en grönskande park och en mås med attityd.',
            en: 'The Old Water Tower? Easy. Walk north until you see a leafy park and a seagull with attitude.',
          },
          {
            sv: 'Och glöm inte Kalmar läns museum. Där finns Kronan-kanonerna. De är väldigt sjunkna.',
            en: 'And do not forget Kalmar läns museum. The Kronan cannons are there. Very sunken.',
          },
          {
            sv: 'Här, jag ritade en pil på hans karta. Pilen är tjock. Man kan inte missa den.',
            en: 'Here, I drew an arrow on his map. The arrow is thick. You cannot miss it.',
          },
        ],
      },
      {
        npcId: 'tourist',
        goal: { sv: 'Ge Tom kartan med den tjocka pilen', en: 'Give Tom the map with the thick arrow' },
        icon: '🗺️',
        toast: { sv: 'Turisten hittade rätt!', en: 'The tourist found the way!' },
        lines: [
          { sv: 'En pil! En hel pil! Jag älskar den här planeten.', en: 'An arrow! A whole arrow! I love this planet.' },
          {
            sv: 'Jag går direkt. Efter att jag ätit en kanelbulle. Och ett varv till.',
            en: 'I am going straight away. After a cinnamon bun. And one more lap.',
          },
        ],
      },
    ],
  },
  {
    id: 'toyKey',
    title: { sv: 'Nyckeln i flaskan', en: 'The Key in the Bottle' },
    steps: [
      {
        npcId: 'seagullKid',
        goal: { sv: 'Träffa Måsse vid Gamla vattentornet', en: 'Meet Måsse by the Old Water Tower' },
        icon: '⛵',
        toast: { sv: 'Modellskepp mottaget', en: 'Model ship received' },
        lines: [
          { sv: 'Hallå, budbärare! Jag har byggt Kalmar Nyckel av en mjölkkartong!', en: 'Hey, messenger! I built the Kalmar Nyckel out of a milk carton!' },
          {
            sv: 'Den seglade till Amerika 1638. Min går bara i badkaret. Än.',
            en: 'The real one sailed to America in 1638. Mine only goes in the bathtub. For now.',
          },
          {
            sv: 'Den behöver en flagga, och Gitarr-Gunnar på Lilla Torget kan sy. Eller sjunga. Något av det.',
            en: 'It needs a flag, and Gitarr-Gunnar at Lilla Torget can sew. Or sing. One of those.',
          },
        ],
      },
      {
        npcId: 'musician',
        goal: { sv: 'Ge modellskeppet till Gitarr-Gunnar på Lilla Torget', en: 'Bring the model ship to Gitarr-Gunnar at Lilla Torget' },
        icon: '🎵',
        toast: { sv: 'Flagga fäst!', en: 'Flag attached!' },
        lines: [
          { sv: 'Ett skepp! Det måste få en sjömansvisa.', en: 'A ship! It needs a sea shanty.' },
          { sv: 'Ah, ho, och en flaska... nej, en mjölkkartong. Det rimmar sämre.', en: 'Ah, ho, and a bottle... no, a milk carton. It rhymes worse.' },
          {
            sv: 'Här, en liten flagga av gitarrsträngar och servett. Ge tillbaka den till Måsse.',
            en: 'Here, a tiny flag made of guitar strings and a napkin. Take it back to Måsse.',
          },
        ],
      },
      {
        npcId: 'seagullKid',
        goal: { sv: 'Ge det flaggade skeppet till Måsse', en: 'Give the flagged ship back to Måsse' },
        icon: '⛵',
        toast: { sv: 'Skeppet sjösatt!', en: 'Ship launched!' },
        lines: [
          { sv: 'En flagga! Nu är det officiellt en Nyckel.', en: 'A flag! Now it is officially a Key.' },
          { sv: 'Jag sjösätter den i vattnet, och Kenneth får inte röra den.', en: 'I will launch it in the water, and Kenneth is not allowed to touch it.' },
          { sv: 'Du är bästa budbäraren i hela Kalmar län.', en: 'You are the best messenger in all of Kalmar county.' },
        ],
      },
    ],
  },
]
