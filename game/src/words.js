// BOWSPELL word bank: 24 common English words with one-line clues, in three
// difficulty bands. A run takes 2 easy + 3 medium + 3 hard words, in order.
// Every word here is a plain dictionary word; the locked 8-word showcase run
// is APPLE, FOREST, ARROW, RIVER, LANTERN, BULLSEYE, QUIVER, ARCHERY.
export const WORD_BANK = [
  { word: 'APPLE', clue: 'A fruit that keeps the doctor away', tier: 0 },
  { word: 'ARROW', clue: 'What a bow looses', tier: 0 },
  { word: 'FOREST', clue: 'Where the fox lives', tier: 0 },
  { word: 'RIVER', clue: 'It flows to the sea', tier: 0 },
  { word: 'SUN', clue: 'It rises in the morning', tier: 0 },
  { word: 'MOON', clue: 'It lights the night sky', tier: 0 },
  { word: 'STAR', clue: 'It twinkles above the trees', tier: 0 },
  { word: 'TREE', clue: 'The fox naps beneath it', tier: 0 },
  { word: 'LANTERN', clue: 'It lights the dark path', tier: 1 },
  { word: 'BRIDGE', clue: 'It crosses the river', tier: 1 },
  { word: 'FEATHER', clue: 'It helps the arrow fly straight', tier: 1 },
  { word: 'HARVEST', clue: "Autumn's gathering", tier: 1 },
  { word: 'MEADOW', clue: 'A field of wild grass', tier: 1 },
  { word: 'STREAM', clue: 'A small river', tier: 1 },
  { word: 'CAMPFIRE', clue: 'It crackles under the stars', tier: 1 },
  { word: 'RAINBOW', clue: 'It arcs after the rain', tier: 1 },
  { word: 'BULLSEYE', clue: 'The center of the target', tier: 2 },
  { word: 'QUIVER', clue: 'It holds the arrows', tier: 2 },
  { word: 'ARCHERY', clue: "The fox's sport", tier: 2 },
  { word: 'BLACKBIRD', clue: 'A dark singer', tier: 2 },
  { word: 'FIREFLY', clue: 'A light that flies at night', tier: 2 },
  { word: 'THUNDER', clue: 'It follows the lightning', tier: 2 },
  { word: 'MOUNTAIN', clue: 'The fox climbs it at dawn', tier: 2 },
  { word: 'SUNFLOWER', clue: 'It turns to face the sun', tier: 2 },
];

// The locked showcase run behind the four screenshots, in play order.
export const SHOWCASE_RUN = [
  'APPLE', 'FOREST', 'ARROW', 'RIVER', 'LANTERN', 'BULLSEYE', 'QUIVER', 'ARCHERY',
];

export function wordByName(name) {
  return WORD_BANK.find((entry) => entry.word === name);
}

import { shuffleWith } from './random.js';

export function runWords(rand) {
  const byTier = [0, 1, 2].map((tier) => WORD_BANK.filter((entry) => entry.tier === tier));
  const picked = [
    ...shuffleWith(byTier[0], rand).slice(0, 2),
    ...shuffleWith(byTier[1], rand).slice(0, 3),
    ...shuffleWith(byTier[2], rand).slice(0, 3),
  ];
  return picked;
}
