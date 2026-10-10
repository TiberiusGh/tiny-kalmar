import type { en } from './en'

export const sv: Record<keyof typeof en, any> = {
  hud: {
    controlsHint: 'WASD gå · Shift spring · Space hoppa · dra för att titta · E prata · Q uppdrag · L utstyrsel · 1–5 emojis',
    touchHint: 'Dra nedtill för att gå · dra upptill för att titta · nyp för zoom',
    questsPill: '📜 Uppdrag {completed}/{total}',
    questCount: '{completed}/{total}',
  },
  touch: {
    talk: 'Prata',
  },
  dialog: {
    prompt: 'E ▸',
  },
  toast: {
    questComplete: 'Uppdrag klart: {title}',
  },
  endCard: {
    title: '🎉 Alla leveranser gjorda!',
    body: 'Varje brev, glass och modellskepp hittade fram. Tack för att du var budbärare i lilla Kalmar. Nu kan du köpa en glass åt dig själv.',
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
