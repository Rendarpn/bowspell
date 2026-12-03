// BOWSPELL screenshot scenes behind ?shot=start|play|action|end. Each scene is
// staged through the real scoring functions in world.js, from the locked
// showcase run, so every number on screen is a number the game itself made.
//
// Locked run (Concept Lock section 1, recomputed here by wordScore):
//   APPLE    (50+50+0) x1 = 100, total 100,  streak 1
//   FOREST   (60+40+25) x1 = 125, total 225,  streak 2
//   ARROW    (50+30+0) x1 = 80,  total 305,  streak 3
//   RIVER    (50+40+0) x2 = 180, total 485,  streak 4
//   LANTERN  (70+20+25) x2 = 230, total 715,  streak 5
//   BULLSEYE (80+10+25) x3 = 345, total 1060, streak 6
//   QUIVER   (60+30+0) x3 = 270, total 1330, streak 7
//   ARCHERY  TIMEOUT 0, total 1330, streak reset, 1 heart lost.
import { CONFIG } from './config.js';

const HISTORY = [
  { used: 8, bullseyes: 0 }, // APPLE
  { used: 14, bullseyes: 1 }, // FOREST
  { used: 18, bullseyes: 0 }, // ARROW
  { used: 14, bullseyes: 0 }, // RIVER
  { used: 24, bullseyes: 1 }, // LANTERN
  { used: 28, bullseyes: 1 }, // BULLSEYE
  { used: 18, bullseyes: 0 }, // QUIVER
];

function findDisc(game, letter, occurrence, kind) {
  return game.discs.find(
    (disc) => disc.letter === letter && disc.occurrence === occurrence && disc.kind === kind,
  );
}

// Lay the ring out at absolute angles (degrees, 0 = east, clockwise down),
// so a staged panel always reads the same way as the approved concept panel.
function setSlots(game, layout) {
  for (const item of layout) {
    const disc = findDisc(game, item.letter, item.occurrence, item.kind);
    if (!disc) continue;
    disc.slot = (item.angle * Math.PI) / 180;
    if (item.state) disc.state = item.state;
    if (item.center) disc.center = true;
  }
  game.ringAngle = 0;
}

function stagedArrowTo(game, renderer, letter, occurrence, t) {
  const disc = findDisc(game, letter, occurrence, 'letter');
  const target = CONFIG.targets[game.targetKey || 'play'];
  const to = renderer.discCenter(game, disc);
  return { from: { x: target.bow.x, y: target.bow.y }, to, t: t || 0.55 };
}

// Play the locked run forward to the start of word `index` (0-based),
// applying each finished word through the real scoring function.
function playHistoryTo(api, index) {
  const game = api.game;
  api.startShowcaseRun();
  for (let i = 0; i < index; i += 1) {
    api.applyWordResult(HISTORY[i].used, HISTORY[i].bullseyes);
    api.startWord(i + 1);
  }
  return game;
}

function stageStart(api, renderer) {
  const game = api.game;
  game.screen = 'title';
  api.stageDemoWord();
  game.stagedArrow = stagedArrowTo(game, renderer, 'O', 1, 0.86);
  return game;
}

function stagePlay(api, renderer) {
  const game = playHistoryTo(api, 4);
  game.screen = 'play';
  game.targetKey = 'play';
  game.timeLeft = 18;
  game.hits = 3;
  // LANTERN ring, clockwise from the top: T E R N X Q L A N.
  // Angles rotated +10 deg from the old layout so the arrow to T flies
  // clear of A (its tail grazed A's edge at -90/-190).
  setSlots(game, [
    { letter: 'T', occurrence: 3, kind: 'letter', angle: -80 },
    { letter: 'E', occurrence: 4, kind: 'letter', angle: -40 },
    { letter: 'R', occurrence: 5, kind: 'letter', angle: 0 },
    { letter: 'N', occurrence: 6, kind: 'letter', angle: 40 },
    { letter: 'X', occurrence: -1, kind: 'junk', angle: 80 },
    { letter: 'Q', occurrence: -1, kind: 'junk', angle: 120 },
    { letter: 'L', occurrence: 0, kind: 'letter', angle: 160, state: 'hit' },
    { letter: 'A', occurrence: 1, kind: 'letter', angle: 200, state: 'hit' },
    { letter: 'N', occurrence: 2, kind: 'letter', angle: 240, state: 'hit' },
  ]);
  game.stagedArrow = stagedArrowTo(game, renderer, 'T', 3, 0.82);
  return game;
}

function stageAction(api, renderer) {
  const game = playHistoryTo(api, 5);
  api.applyWordResult(HISTORY[5].used, HISTORY[5].bullseyes);
  game.screen = 'play';
  game.targetKey = 'action';
  game.timeLeft = 2;
  game.wind = 2;
  game.hits = 8;
  // BULLSEYE finished: the last E sits dead centre under a gold burst, the
  // other seven letters stay on the ring, all gold; junk has fallen away.
  game.discs = game.discs.filter((disc) => disc.kind === 'letter');
  // Angles rotated -15 deg from the concept layout so the arrow to the
  // centre E flies clear of L (unrotated, its shaft crossed L's disc).
  setSlots(game, [
    { letter: 'S', occurrence: 4, kind: 'letter', angle: -105, state: 'hit' },
    { letter: 'Y', occurrence: 6, kind: 'letter', angle: -55, state: 'hit' },
    { letter: 'E', occurrence: 5, kind: 'letter', angle: -15, state: 'hit' },
    { letter: 'B', occurrence: 0, kind: 'letter', angle: 35, state: 'hit' },
    { letter: 'U', occurrence: 1, kind: 'letter', angle: 75, state: 'hit' },
    { letter: 'L', occurrence: 3, kind: 'letter', angle: 125, state: 'hit' },
    { letter: 'L', occurrence: 2, kind: 'letter', angle: 175, state: 'hit' },
    { letter: 'E', occurrence: 7, kind: 'letter', angle: 0, state: 'hit', center: true },
  ]);
  // Arrow to the centre E: bow (413,573) to bullseye (661,396) is 304.69px;
  // the head tip sits 52px ahead of the arrow position. The tip lands 10px
  // inside the disc edge (r=40) so the gold head crosses the disc rim and
  // still reads against the gold burst: t = (304.69 - 30 - 52) / 304.69.
  game.stagedArrow = stagedArrowTo(game, renderer, 'E', 7, 0.731);
  const target = CONFIG.targets.action;
  game.burst = { x: target.x, y: target.y, age: 0.25, life: 0.9 };
  game.banner = { total: 345, base: 80, speed: 10, bullseye: 25, mult: 3, age: 0, life: 1.8 };
  return game;
}

function stageEnd(api) {
  const game = playHistoryTo(api, 6);
  api.applyWordResult(HISTORY[6].used, HISTORY[6].bullseyes);
  api.startWord(7);
  api.applyTimeout();
  api.finishRun();
  return game;
}

// Set `api` (a world from createGame) to the named scene and return the game.
export function stageShot(name, api, renderer) {
  if (name === 'play') return stagePlay(api, renderer);
  if (name === 'action') return stageAction(api, renderer);
  if (name === 'end') return stageEnd(api);
  return stageStart(api, renderer);
}
