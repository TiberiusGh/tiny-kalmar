import type { en } from './en'

export const sv: Record<keyof typeof en, any> = {
  hud: {
    controlsHint: 'WASD gå · Shift spring · Space hoppa · dra för att titta · E prata · L utstyrsel · 1–5 emojis',
    questCount: '{completed}/{total}',
  },
  dialog: {
    prompt: 'E ▸',
  },
  toast: {
    letterReceived: 'Brev mottagit',
    delivered: 'Levererat!',
    packageReceived: 'Paket mottagit',
    fishDelivered: 'Fisk levererad!',
    warmCroissantReceived: 'Varm croissant mottagen',
    flowerReceived: 'Blomma mottagen',
    questComplete: 'Uppdrag klart: {title}',
  },
  endCard: {
    title: '🎉 Alla leveranser gjorda!',
    body: 'Varje brev, blomma och paket hittade sitt hem. Tack för att du gick runt den lilla planeten.',
    button: 'Fortsätt utforska',
  },
  outfit: {
    title: 'Utstyrsel',
    hair: 'Hår',
    hairColor: 'Hårfärg',
    skin: 'Hud',
    shirt: 'Skjorta',
    pants: 'Byxor',
    shoes: 'Skor',
    hat: 'Hatt',
    random: 'Slumpa',
    hint: 'L för att slå på/av, Esc för att stänga',
    styles: {
      hairStyles: ['Buzz', 'Messy', 'Spiky', 'Knut', 'Långt', 'Afro'],
      hats: ['Inget', 'Mössa', 'Keps', 'Hög hatt'],
    },
  },
  multiplayer: {
    offline: 'offline',
    online: 'online',
    singlePlayer: '1 spelare',
    multiplePlayer: '{count} spelare',
  },
} as const
