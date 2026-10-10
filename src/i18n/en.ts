export const en = {
  hud: {
    controlsHint: 'WASD move · Shift sprint · Space jump · drag to look · E talk · Q quests · L outfit · 1–5 emotes',
    touchHint: 'Drag low to walk · drag high to look · pinch to zoom',
    questsPill: '📜 Quests {completed}/{total}',
    questCount: '{completed}/{total}',
  },
  touch: {
    talk: 'Talk',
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
    hair: 'Hair',
    hairColor: 'Hair colour',
    skin: 'Skin',
    shirt: 'Shirt',
    pants: 'Pants',
    shoes: 'Shoes',
    hat: 'Hat',
    random: 'Random',
    hint: 'L to toggle, Esc to close',
    styles: {
      hairStyles: ['Buzz', 'Messy', 'Spiky', 'Bun', 'Long', 'Afro'],
      hats: ['None', 'Beanie', 'Cap', 'Top hat'],
    },
  },
  multiplayer: {
    offline: 'offline',
    online: 'online',
    singlePlayer: '1 player',
    multiplePlayer: '{count} players',
  },
} as const
