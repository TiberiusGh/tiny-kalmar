export const en = {
  hud: {
    controlsHint: 'WASD move · Shift sprint · Space jump · drag to look · E talk · Q quests · L outfit · 1–5 emojis · 6–9 gestures · click yourself',
    touchHint: 'Drag low to walk · drag high to look · pinch to zoom · tap yourself to emote',
    questsPill: '📜 Quests {completed}/{total}',
    questCount: '{completed}/{total}',
  },
  intro: {
    tagline: 'Kalmar and Öland on a tiny planet',
    begin: 'Begin',
    continue: 'Continue',
    speaker: 'You',
    monologue: [
      'Morning, Kalmar! Gulls over the castle and a salty wind off Kalmarsund.',
      'Four errands on my list today, and half the town seems to need a hand.',
      'Right. Better get going!',
    ],
  },
  touch: {
    talk: 'Talk',
  },
  gesture: {
    wave: 'Wave',
    sixSeven: '6-7',
    cheer: 'Cheer',
    greet: 'Greet',
  },
  dialog: {
    prompt: 'E ▸',
  },
  toast: {
    questComplete: 'Quest complete: {title}',
  },
  endCard: {
    title: '🎉 All deliveries made!',
    body: 'Every letter, ice cream and model ship found its way. Thanks for being a messenger in tiny Kalmar. Now go buy yourself an ice cream.',
    button: 'Keep exploring',
  },
  outfit: {
    title: 'Outfit',
    skin: 'Skin',
    hair: 'Hair',
    top: 'Top',
    bottom: 'Bottoms',
    shoes: 'Shoes',
    random: 'Random',
    settings: 'Settings',
    hint: 'L to toggle, Esc to close',
  },
  multiplayer: {
    offline: 'offline',
    online: 'online',
    singlePlayer: '1 player',
    multiplePlayer: '{count} players',
  },
} as const
