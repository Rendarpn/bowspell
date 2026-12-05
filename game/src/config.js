// BOWSPELL tuning, palette, scoring rules and screen geometry in one place.
// Every number the game, its screenshots and its source outline show comes
// from here, so a tuning change moves the game and the pictures together.
export const CONFIG = {
  canvas: { width: 1280, height: 800 },
  run: { wordsPerRun: 8, secondsPerWord: 30, lives: 3 },
  scoring: {
    pointsPerLetter: 10,
    bullseyeBonus: 25,
    // Speed bonus by seconds used to finish a word (limit 30 seconds).
    speedTiers: [
      { upTo: 10, bonus: 50 },
      { upTo: 15, bonus: 40 },
      { upTo: 20, bonus: 30 },
      { upTo: 25, bonus: 20 },
      { upTo: 28, bonus: 10 },
    ],
    // Streak multiplier, from the streak BEFORE the word starts.
    multiplierTiers: [
      { upTo: 2, mult: 1 },
      { upTo: 4, mult: 2 },
      { upTo: Infinity, mult: 3 },
    ],
  },
  tiers: [
    // Rounds 1-2: short words, slow ring, 1 junk disc, no wind.
    { name: 'easy', ringSpeed: 0.12, junk: 1, wind: 0 },
    // Rounds 3-5: longer words, medium ring, 2 junk discs, no wind.
    { name: 'medium', ringSpeed: 0.2, junk: 2, wind: 0 },
    // Rounds 6-8: long words, fast ring, 3 junk discs, wind 1-3.
    { name: 'hard', ringSpeed: 0.3, junk: 3, wind: 2 },
  ],
  // Bullseye: impact within 25% of a disc radius from its centre.
  bullseyeFraction: 0.25,
  // Catch radius: an arrow only counts as a hit when it lands within this
  // multiple of a disc radius from a disc centre; anything further is a MISS.
  catchRadiusFraction: 1,
  // Wind pushes a flying arrow sideways, pixels per wind step per second.
  windDrift: 90,
  arrowFlightSeconds: 0.28,
  palette: {
    bamboo: '#3a6b3a',
    bambooLight: '#5a8a5a',
    straw: '#e8c85a',
    strawBright: '#f2c94c',
    wood: '#6b4f36',
    sky: '#a8d8e8',
    brick: '#c25a3d',
    cream: '#f2e8d5',
    ink: '#2a1f14',
    panel: 'rgba(32, 26, 16, 0.74)',
    panelEdge: '#e8c85a',
    goldDisc: '#f2c94c',
    goldDiscEdge: '#8a6a1f',
    plainDisc: '#f2e8d5',
    plainDiscEdge: '#6b4f36',
    junkDisc: '#c25a3d',
    ribbonHit: '#f2c94c',
    ribbonMiss: 'rgba(42, 31, 20, 0.72)',
  },
  fonts: {
    body: 'NotoBow',
    display: 'CaveatBow',
    symbols: 'DejaVuBow',
  },
  // Straw-target centres on the hand-painted backdrops, canvas pixels.
  // The backdrops are 1920x1280 drawn cover at 1280x800 (scale 2/3, dy -27).
  targets: {
    start: { x: 913, y: 426, ring: 100, disc: 40, bow: { x: 427, y: 653 } },
    play: { x: 720, y: 345, ring: 160, disc: 44, bow: { x: 413, y: 573 } },
    action: { x: 661, y: 396, ring: 175, disc: 40, bow: { x: 413, y: 573 } },
  },
  // Text sizes (px at 1280x800) agreed with the approved concept panels.
  sizes: {
    rules: 42,
    tagline: 52,
    clue: 46,
    hud: 48,
    timer: 54,
    nextLetter: 48,
    windChip: 48,
    finalLabel: 64,
    boardTitle: 48,
    boardWord: 44,
    missedLabel: 40,
    feat: 38,
    discLetter: 58,
    ribbonLetter: 58,
    button: 48,
    title: 118,
    bigScore: 130,
    wordPop: 110,
  },
};

export function tierForWord(wordIndex) {
  if (wordIndex < 2) return CONFIG.tiers[0];
  if (wordIndex < 5) return CONFIG.tiers[1];
  return CONFIG.tiers[2];
}

export function formatScore(n) {
  return String(n).replace(/\B(?=(\d{3})+$)/g, '.');
}
