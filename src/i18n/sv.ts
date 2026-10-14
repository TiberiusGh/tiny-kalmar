import type { en } from './en'

export const sv: Record<keyof typeof en, any> = {
  hud: {
    controlsHint: 'WASD gå · Shift spring · Space hoppa · dra för att titta · E prata · Q uppdrag · L utstyrsel · 1–5 emojis · 6–9 gester · klicka på dig själv',
    touchHint: 'Dra nedtill för att gå · dra upptill för att titta · nyp för zoom · tryck på dig själv för emojis',
    questsPill: '📜 Uppdrag {completed}/{total}',
    questCount: '{completed}/{total}',
  },
  intro: {
    tagline: 'Kalmar och Öland på en liten planet',
    begin: 'Börja',
    continue: 'Fortsätt',
    speaker: 'Du',
    monologue: [
      'God morgon, Kalmar! Måsar över slottet och salt vind från Kalmarsund.',
      'Fyra ärenden på listan i dag, och halva stan verkar behöva en hjälpande hand.',
      'Okej. Bäst att sätta igång!',
    ],
  },
  touch: {
    talk: 'Prata',
  },
  gesture: {
    wave: 'Vinka',
    sixSeven: '6-7',
    cheer: 'Hurra',
    greet: 'Hälsa',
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
    skin: 'Hud',
    hair: 'Hår',
    top: 'Överdel',
    bottom: 'Underdel',
    shoes: 'Skor',
    random: 'Slumpa',
    settings: 'Inställningar',
    hint: 'L för att slå på/av, Esc för att stänga',
  },
  multiplayer: {
    offline: 'offline',
    online: 'online',
    singlePlayer: '1 spelare',
    multiplePlayer: '{count} spelare',
  },
} as const
