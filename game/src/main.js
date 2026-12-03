// BOWSPELL boot and the one loop: the title screen shows its living BOW
// example, a run plays eight words against the clock, and the end screen
// counts the run. ?shot=start|play|action|end (with &seed=N) stages that
// scene instead of running the loop, paints it and sets window.__shotReady.
//
// ?seed=N fixes the word order and the junk layout. The loop steps the world
// with the real frame time, clamped so a hidden tab never jumps the timer.
import { CONFIG } from './config.js';
import { createGame } from './world.js';
import { createInput } from './input.js';
import { createRenderer, START_BUTTON, AGAIN_BUTTON, inRect } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'bowspell.best';
const MAX_FRAME = 0.05;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const api = createGame(seed);
const game = api.game;

// One holder the renderer reads from: images fill it in as they arrive, so a
// frame painted before they land just shows the fallback and the next one
// paints the real backdrop.
const assets = { start: null, play: null, action: null, end: null };
const renderer = createRenderer(canvas, assets);

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadAssets() {
  const [start, play, action, end] = await Promise.all([
    loadImage('./assets/bg/start.webp'),
    loadImage('./assets/bg/play.webp'),
    loadImage('./assets/bg/action.webp'),
    loadImage('./assets/bg/end.webp'),
  ]);
  if (start) assets.start = start;
  if (play) assets.play = play;
  if (action) assets.action = action;
  if (end) assets.end = end;
  try {
    await Promise.all([
      document.fonts.load('800 48px NotoBow'),
      document.fonts.load('800 48px DejaVuBow'),
      document.fonts.load('118px CaveatBow'),
      document.fonts.ready,
    ]);
  } catch {
    // A font that fails still leaves the fallback: the game draws anyway.
  }
}

const assetsReady = loadAssets();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

window.__bowspell = { game, api, renderer };

function runShot(name) {
  assetsReady.then(() => {
    const staged = stageShot(name, api, renderer);
    let painted = 0;
    function paint() {
      renderer.draw(staged, null);
      painted += 1;
      if (painted < 3) requestAnimationFrame(paint);
      else window.__shotReady = true;
    }
    requestAnimationFrame(paint);
  });
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function showTitle() {
    game.screen = 'title';
    api.stageDemoWord();
    announce('BOWSPELL. Loose the letters. Spell the word. Press Space or click START.');
  }

  function startRun() {
    api.startRandomRun();
    announce(`Word 1 of 8. ${CONFIG.run.lives} hearts.`);
  }

  function endRun() {
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
    announce(`Final score ${game.score}. Words ${game.wordsDone} of 8. Best streak ${game.bestStreak}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    if (game.screen === 'title') {
      const click = input.takeClick();
      const loose = click ? null : input.takeLoose();
      if ((click && inRect(click, START_BUTTON)) || loose || input.takeConfirm()) startRun();
    } else if (game.screen === 'play') {
      const loose = input.takeLoose();
      if (loose) api.looseArrow(loose);
      const wasOver = game.over;
      api.step(dt);
      if (game.over && !wasOver) endRun();
    } else if (game.screen === 'end') {
      const click = input.takeClick();
      const loose = click ? null : input.takeLoose();
      if ((click && inRect(click, AGAIN_BUTTON)) || loose || input.takeConfirm()) startRun();
    }
    renderer.draw(game, input.aim);
  }

  showTitle();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
