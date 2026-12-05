// BOWSPELL rules and state, with no drawing and no browser in it: the word
// run, the spinning letter ring, the flying arrow, the score formula, streak,
// wind, lives, feats and the word board. The screenshot stager drives the
// same functions a live game uses, so every staged number is a real result.
import { CONFIG, tierForWord } from './config.js';
import { wordByName, runWords, SHOWCASE_RUN } from './words.js';
import { makeRandom, shuffleWith } from './random.js';

export const FEATS = [
  { id: 'first-bullseye', label: 'FIRST BULLSEYE' },
  { id: 'streak-5', label: 'STREAK 5' },
  { id: 'streak-7', label: 'STREAK 7' },
  { id: 'sharpshooter', label: 'SHARPSHOOTER' },
  { id: 'junk-free', label: 'JUNK-FREE' },
  { id: 'perfect-run', label: 'PERFECT RUN' },
];

export function speedBonus(secondsUsed) {
  for (const tier of CONFIG.scoring.speedTiers) {
    if (secondsUsed <= tier.upTo) return tier.bonus;
  }
  return 0;
}

export function streakMultiplier(streakBefore) {
  for (const tier of CONFIG.scoring.multiplierTiers) {
    if (streakBefore <= tier.upTo) return tier.mult;
  }
  return 3;
}

// One formula for the game, the screenshots and the source outline:
// (10 x letters + speed bonus + 25 per bullseye) x streak multiplier,
// the multiplier taken from the streak BEFORE the word starts.
export function wordScore(wordLength, secondsUsed, bullseyes, streakBefore) {
  const base = CONFIG.scoring.pointsPerLetter * wordLength;
  const speed = speedBonus(secondsUsed);
  const bullseye = CONFIG.scoring.bullseyeBonus * bullseyes;
  const mult = streakMultiplier(streakBefore);
  return { base, speed, bullseye, mult, total: (base + speed + bullseye) * mult };
}

const DECOY_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const JUNK_LETTERS = ['Q', 'X', 'Z', 'J'];

function buildDiscs(entry, tier, rand) {
  const discs = [];
  const letters = entry.word.split('');
  letters.forEach((letter, occurrence) => {
    discs.push({ letter, kind: 'letter', occurrence, state: 'idle', shake: 0 });
  });
  const used = new Set(letters);
  // Junk letters in a fixed order, so the staged panels always show the same
  // red discs (Q and X for a medium word, plus Z for a hard one).
  const junkPool = JUNK_LETTERS.filter((letter) => !used.has(letter));
  for (let i = 0; i < tier.junk; i += 1) {
    discs.push({ letter: junkPool[i % junkPool.length], kind: 'junk', occurrence: -1, state: 'idle', shake: 0 });
  }
  const target = Math.max(7, letters.length + tier.junk);
  const decoyPool = shuffleWith(DECOY_LETTERS.split('').filter((letter) => !used.has(letter)), rand);
  let decoyIndex = 0;
  while (discs.length < target) {
    discs.push({ letter: decoyPool[decoyIndex % decoyPool.length], kind: 'decoy', occurrence: -1, state: 'idle', shake: 0 });
    decoyIndex += 1;
  }
  const shuffled = shuffleWith(discs, rand);
  const step = (Math.PI * 2) / shuffled.length;
  shuffled.forEach((disc, index) => {
    disc.slot = index * step;
  });
  return shuffled;
}

export function createGame(seed) {
  const rand = makeRandom(seed);
  const game = {
    seed,
    screen: 'title',
    words: [],
    wordIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: CONFIG.run.lives,
    timeLeft: CONFIG.run.secondsPerWord,
    hits: 0,
    bullseyesThisWord: 0,
    ringAngle: 0,
    ringSpeed: 0,
    wind: 0,
    discs: [],
    arrow: null,
    floaters: [],
    banner: null,
    burst: null,
    board: [],
    feats: new Set(),
    junkHitThisRun: false,
    wordsDone: 0,
    demo: false,
    // Staged-shot helpers: a frozen mid-flight arrow and a fixed aim point.
    stagedArrow: null,
    aim: { x: 640, y: 400 },
    over: false,
    startedAt: 0,
  };

  function currentEntry() {
    return game.words[game.wordIndex];
  }

  function nextLetter() {
    const entry = currentEntry();
    return entry ? entry.word[game.hits] : '';
  }

  function startWord(index) {
    const entry = game.words[index];
    const tier = tierForWord(index);
    game.wordIndex = index;
    game.hits = 0;
    game.bullseyesThisWord = 0;
    game.timeLeft = CONFIG.run.secondsPerWord;
    game.ringSpeed = tier.ringSpeed;
    game.wind = tier.wind === 0 ? 0 : 1 + Math.floor(rand() * 3);
    game.discs = buildDiscs(entry, tier, rand);
    game.arrow = null;
  }

  function startRun(wordNames) {
    game.words = wordNames.map((name) => wordByName(name));
    game.score = 0;
    game.streak = 0;
    game.bestStreak = 0;
    game.lives = CONFIG.run.lives;
    // The word board is NOT reset here: it is the permanent collection of
    // every word ever spelled (Concept Lock section 1), kept across runs
    // and across visits via localStorage in main.js. A new run appends to
    // it; the end screen shows its most recent eight entries.
    game.feats = new Set();
    game.junkHitThisRun = false;
    game.wordsDone = 0;
    game.over = false;
    game.floaters = [];
    game.screen = 'play';
    startWord(0);
  }

  function startRandomRun() {
    startRun(runWords(rand).map((entry) => entry.word));
  }

  function startShowcaseRun() {
    startRun(SHOWCASE_RUN.slice());
  }

  function addFloater(text, x, y, color, big) {
    game.floaters.push({ text, x, y, color, big: Boolean(big), age: 0, life: 1.4 });
  }

  function earnFeat(id) {
    game.feats.add(id);
  }

  // Score one finished word through the single formula, then advance.
  // Returns the word-score breakdown, or null when the run is over.
  function applyWordResult(secondsUsed, bullseyes) {
    const entry = currentEntry();
    const result = wordScore(entry.word.length, secondsUsed, bullseyes, game.streak);
    game.score += result.total;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.wordsDone += 1;
    game.board.push({ word: entry.word, done: true });
    if (secondsUsed <= 10) earnFeat('sharpshooter');
    if (bullseyes > 0) earnFeat('first-bullseye');
    if (game.streak >= 5) earnFeat('streak-5');
    if (game.streak >= 7) earnFeat('streak-7');
    return result;
  }

  function applyTimeout() {
    const entry = currentEntry();
    game.board.push({ word: entry.word, done: false });
    game.streak = 0;
    game.lives -= 1;
  }

  function finishRun() {
    game.screen = 'end';
    game.over = true;
    if (!game.junkHitThisRun) earnFeat('junk-free');
    if (game.wordsDone === CONFIG.run.wordsPerRun) earnFeat('perfect-run');
  }

  function advanceAfterWord() {
    if (game.lives <= 0 || game.wordIndex + 1 >= CONFIG.run.wordsPerRun) {
      finishRun();
      return;
    }
    startWord(game.wordIndex + 1);
  }

  function completeWord(secondsUsed) {
    const result = applyWordResult(secondsUsed, game.bullseyesThisWord);
    advanceAfterWord();
    game.banner = { ...result, age: 0, life: 1.8 };
    return result;
  }

  function timeoutWord() {
    applyTimeout();
    addFloater('TIME UP! -1 HEART', 640, 300, CONFIG.palette.brick, true);
    advanceAfterWord();
  }

  function nearestDisc(point) {
    const target = CONFIG.targets[game.targetKey || (game.screen === 'title' ? 'start' : 'play')];
    const center = { x: target.x, y: target.y };
    const discRadius = target.disc;
    let best = null;
    let bestDist = Infinity;
    for (const disc of game.discs) {
      const angle = disc.slot + game.ringAngle;
      const x = center.x + Math.cos(angle) * target.ring;
      const y = center.y + Math.sin(angle) * target.ring;
      const dist = Math.hypot(point.x - x, point.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = { disc, x, y, dist };
      }
    }
    if (!best || bestDist > discRadius * CONFIG.catchRadiusFraction) return null;
    return { ...best, bullseye: bestDist <= discRadius * CONFIG.bullseyeFraction };
  }

  // Resolve one arrow landing at `point`. Returns what happened.
  function resolveHit(point) {
    const found = nearestDisc(point);
    if (!found) {
      addFloater('MISS', point.x, point.y - 30, CONFIG.palette.cream, false);
      return { type: 'miss' };
    }
    const { disc, x, y } = found;
    if (disc.kind === 'junk') {
      disc.state = 'cracked';
      game.lives -= 1;
      game.streak = 0;
      game.junkHitThisRun = true;
      addFloater('JUNK! -1 HEART', x, y - 60, CONFIG.palette.brick, true);
      if (game.lives <= 0) finishRun();
      return { type: 'junk' };
    }
    if (disc.kind === 'letter' && disc.letter === nextLetter() && disc.occurrence === game.hits) {
      disc.state = 'hit';
      game.hits += 1;
      let bullseye = false;
      if (found.bullseye) {
        bullseye = true;
        game.bullseyesThisWord += 1;
        earnFeat('first-bullseye');
        game.burst = { x, y, age: 0, life: 0.9 };
        addFloater('BULLSEYE! +25', x, y - 70, CONFIG.palette.strawBright, true);
      } else {
        addFloater(disc.letter, x, y - 60, CONFIG.palette.strawBright, false);
      }
      if (game.hits >= currentEntry().word.length) {
        const secondsUsed = CONFIG.run.secondsPerWord - game.timeLeft;
        const result = completeWord(secondsUsed);
        return { type: 'complete', bullseye, result };
      }
      return { type: 'correct', bullseye };
    }
    disc.shake = 0.35;
    addFloater(`Not yet — ${nextLetter()} next`, x, y - 60, CONFIG.palette.brick, false);
    return { type: 'wrong' };
  }

  function looseArrow(point) {
    if (game.screen !== 'play' || game.arrow || game.over) return false;
    const target = CONFIG.targets.play;
    // Single wind model: CONFIG.windDrift is pixels per wind step per
    // second, over the arrow's flight time, so the sideways drift is
    // wind x windDrift x arrowFlightSeconds (wind 2 lands ~50px off aim).
    const drift = game.wind * CONFIG.windDrift * CONFIG.arrowFlightSeconds;
    game.arrow = {
      from: { x: target.bow.x, y: target.bow.y },
      to: { x: point.x + drift, y: point.y },
      aim: { x: point.x, y: point.y },
      t: 0,
      dur: CONFIG.arrowFlightSeconds,
    };
    return true;
  }

  function step(dt) {
    if (game.screen !== 'play' || game.over) return;
    game.ringAngle += game.ringSpeed * dt;
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      timeoutWord();
      return;
    }
    if (game.arrow) {
      game.arrow.t += dt / game.arrow.dur;
      if (game.arrow.t >= 1) {
        const landing = { x: game.arrow.to.x, y: game.arrow.to.y };
        game.arrow = null;
        resolveHit(landing);
      }
    }
    for (const disc of game.discs) {
      if (disc.shake > 0) disc.shake = Math.max(0, disc.shake - dt);
    }
    game.floaters = game.floaters.filter((floater) => {
      floater.age += dt;
      return floater.age < floater.life;
    });
    if (game.banner) {
      game.banner.age += dt;
      if (game.banner.age >= game.banner.life) game.banner = null;
    }
    if (game.burst) {
      game.burst.age += dt;
      if (game.burst.age >= game.burst.life) game.burst = null;
    }
  }

  // The title screen's living example: the word BOW with B already gold, the
  // arrow on its way to O, a plain decoy K and two red junk discs Z and X.
  // Discs sit at fixed angles so the example always reads the same way.
  function stageDemoWord() {
    game.words = [{ word: 'BOW', clue: 'It looses the arrow', tier: 0 }];
    game.wordIndex = 0;
    game.hits = 1;
    game.targetKey = 'start';
    game.ringAngle = 0;
    game.score = 0;
    game.streak = 0;
    game.lives = CONFIG.run.lives;
    const demoDiscs = [
      { letter: 'B', kind: 'letter', occurrence: 0, state: 'hit', slot: -1.8326 },
      { letter: 'O', kind: 'letter', occurrence: 1, state: 'idle', slot: -0.7854 },
      { letter: 'W', kind: 'letter', occurrence: 2, state: 'idle', slot: 0.1745 },
      { letter: 'X', kind: 'junk', occurrence: -1, state: 'idle', slot: 2.4435 },
      { letter: 'Z', kind: 'junk', occurrence: -1, state: 'idle', slot: 3.5431 },
      { letter: 'K', kind: 'decoy', occurrence: -1, state: 'idle', slot: 1.3963 },
    ];
    for (const disc of demoDiscs) disc.shake = 0;
    game.discs = demoDiscs;
    game.arrow = null;
    game.banner = null;
    game.burst = null;
  }

  return {
    game,
    currentEntry,
    nextLetter,
    startRun,
    startRandomRun,
    startShowcaseRun,
    startWord,
    stageDemoWord,
    applyWordResult,
    applyTimeout,
    completeWord,
    timeoutWord,
    finishRun,
    resolveHit,
    looseArrow,
    nearestDisc,
    step,
  };
}
