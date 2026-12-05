// BOWSPELL drawing: the hand-painted bamboo backdrops are the scene, and the
// canvas assembles the game on top of them — the spinning letter ring, the
// flying arrow, the HUD, the word ribbon, the bullseye burst and the panels.
// Letters on discs stay upright while the ring turns, like Ferris-wheel cars.
import { CONFIG, formatScore } from './config.js';
import { FEATS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

export const START_BUTTON = { x: 1016, y: 722, w: 240, h: 74 };
export const AGAIN_BUTTON = { x: 480, y: 706, w: 320, h: 76 };

const { width: W, height: H } = CONFIG.canvas;
const P = CONFIG.palette;
const S = CONFIG.sizes;

function inRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function createRenderer(canvas, assets) {
  const ctx = canvas.getContext('2d');

  function panel(x, y, w, h, radius) {
    ctx.fillStyle = P.panel;
    ctx.strokeStyle = P.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius || 14);
    ctx.fill();
    ctx.stroke();
  }

  function text(str, x, y, font, size, fill, opts) {
    const o = opts || {};
    ctx.font = `${o.weight || 800} ${size}px ${font}`;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'alphabetic';
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.stroke) {
      ctx.lineWidth = o.strokeWidth || 2;
      ctx.strokeStyle = o.stroke;
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y);
    ctx.globalAlpha = 1;
  }

  function body(str, x, y, size, fill, opts) {
    text(str, x, y, CONFIG.fonts.body, size, fill, opts);
  }

  function display(str, x, y, size, fill, opts) {
    text(str, x, y, CONFIG.fonts.display, size, fill, opts);
  }

  function symbols(str, x, y, size, fill, opts) {
    text(str, x, y, CONFIG.fonts.symbols, size, fill, opts);
  }

  function hearts(x, y, filled, total, size) {
    const step = size * 0.95;
    const startX = x - ((total - 1) * step) / 2;
    for (let i = 0; i < total; i += 1) {
      symbols('♥', startX + i * step, y, size, i < filled ? P.brick : '#8a8a7a', { align: 'center', baseline: 'middle' });
    }
  }

  function drawBackdrop(key) {
    const img = assets[key];
    if (!img || !img.complete || img.naturalWidth === 0) {
      ctx.fillStyle = '#5a8a5a';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  function targetGeometry(game) {
    return CONFIG.targets[game.targetKey || (game.screen === 'title' ? 'start' : 'play')];
  }

  function discPosition(game, disc) {
    const target = targetGeometry(game);
    if (disc.center) return { x: target.x, y: target.y, r: target.disc };
    const angle = disc.slot + game.ringAngle;
    return {
      x: target.x + Math.cos(angle) * target.ring,
      y: target.y + Math.sin(angle) * target.ring,
      r: target.disc,
    };
  }

  function drawDisc(game, disc) {
    const pos = discPosition(game, disc);
    const shake = disc.shake > 0 ? Math.sin(disc.shake * 40) * 4 : 0;
    const x = pos.x + shake;
    const y = pos.y;
    const r = pos.r;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (disc.state === 'hit') {
      ctx.fillStyle = P.goldDisc;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = P.goldDiscEdge;
    } else if (disc.kind === 'junk') {
      ctx.fillStyle = disc.state === 'cracked' ? '#a04a30' : P.junkDisc;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#7a2e1c';
    } else {
      ctx.fillStyle = P.plainDisc;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = P.plainDiscEdge;
    }
    ctx.stroke();
    // Gold ring on the next letter to loose, so the target reads at a glance.
    const entry = game.words[game.wordIndex];
    const isNext = entry && disc.kind === 'letter' && disc.state === 'idle'
      && disc.letter === entry.word[game.hits] && disc.occurrence === game.hits;
    if (isNext) {
      ctx.strokeStyle = P.strawBright;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (disc.state === 'cracked') {
      ctx.strokeStyle = 'rgba(42, 31, 20, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y - r * 0.4);
      ctx.lineTo(x, y);
      ctx.lineTo(x + r * 0.4, y + r * 0.5);
      ctx.moveTo(x + r * 0.5, y - r * 0.5);
      ctx.lineTo(x + r * 0.1, y + r * 0.1);
      ctx.stroke();
    }
    body(disc.letter, x, y + S.discLetter * 0.36, S.discLetter, disc.kind === 'junk' ? P.cream : P.ink, {
      stroke: P.ink, strokeWidth: 2,
    });
  }

  function drawRing(game) {
    const target = targetGeometry(game);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.ring, 0, Math.PI * 2);
    ctx.stroke();
    for (const disc of game.discs) drawDisc(game, disc);
  }

  function drawArrow(from, to, t) {
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    // Motion trail: fading shaft ghosts behind the head.
    for (let i = 3; i >= 1; i -= 1) {
      const bt = Math.max(0, t - i * 0.09);
      const bx = from.x + (to.x - from.x) * bt;
      const by = from.y + (to.y - from.y) * bt;
      ctx.strokeStyle = `rgba(107, 79, 54, ${0.55 - i * 0.12})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx - Math.cos(angle) * 52, by - Math.sin(angle) * 52);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = P.wood;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-95, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.fillStyle = P.strawBright;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.lineTo(12, -17);
    ctx.lineTo(12, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = P.brick;
    ctx.beginPath();
    ctx.moveTo(-95, 0);
    ctx.lineTo(-123, -16);
    ctx.lineTo(-111, 0);
    ctx.lineTo(-123, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAim(game, aim) {
    const target = targetGeometry(game);
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(target.bow.x, target.bow.y);
    ctx.lineTo(aim.x, aim.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = P.strawBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = P.strawBright;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRibbon(word, hits, cx, y) {
    const tile = 64;
    const gap = 6;
    const total = word.length * tile + (word.length - 1) * gap;
    let x = cx - total / 2;
    for (let i = 0; i < word.length; i += 1) {
      const hit = i < hits;
      ctx.fillStyle = hit ? P.ribbonHit : P.ribbonMiss;
      ctx.strokeStyle = hit ? P.goldDiscEdge : 'rgba(242, 232, 213, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, y, tile, tile, 8);
      ctx.fill();
      ctx.stroke();
      body(word[i], x + tile / 2, y + tile / 2 + S.ribbonLetter * 0.36, S.ribbonLetter, hit ? P.ink : P.cream, {
        alpha: hit ? 1 : 0.69, stroke: P.ink, strokeWidth: 2,
      });
      x += tile + gap;
    }
  }

  function drawHud(game) {
    panel(16, 8, 1248, 52, 12);
    const y = 48;
    body(`WORD ${game.wordIndex + 1}/8`, 36, y, S.hud, P.cream, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    body('SCORE ', 300, y, S.hud, P.strawBright, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    body(String(game.score), 300 + ctx.measureText('SCORE ').width, y, S.hud, P.strawBright, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    body(`STREAK ${game.streak}`, 705, y, S.hud, P.cream, { stroke: P.ink, strokeWidth: 2 });
    body(`COMBO ×${game.streak >= 5 ? 3 : game.streak >= 3 ? 2 : 1}`, 950, y, S.hud, P.cream, { stroke: P.ink, strokeWidth: 2 });
    const seconds = Math.ceil(game.timeLeft);
    body(`${seconds}s`, 1085, y, S.timer, seconds <= 5 ? '#ff6a4d' : P.cream, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    hearts(1222, 36, game.lives, 3, 30);
  }

  function drawClue(game) {
    const entry = game.words[game.wordIndex];
    if (!entry) return;
    body(`Clue: “${entry.clue}”`, 640, 104, S.clue, P.cream, { stroke: P.ink, strokeWidth: 2 });
  }

  function drawNextLetter(game) {
    const entry = game.words[game.wordIndex];
    if (!entry || game.hits >= entry.word.length) return;
    panel(520, 638, 400, 58, 12);
    body(`Next letter: ${entry.word[game.hits]}`, 720, 678, S.nextLetter, P.strawBright, { stroke: P.ink, strokeWidth: 2 });
  }

  function drawWindChip(game) {
    if (!game.wind) return;
    panel(968, 86, 288, 58, 12);
    symbols(`WIND → ${game.wind}`, 1112, 128, S.windChip, P.sky, { stroke: P.ink, strokeWidth: 2 });
  }

  function drawBurst(game) {
    const burst = game.burst;
    if (!burst) return;
    const progress = burst.age / burst.life;
    const alpha = 1 - progress;
    const target = targetGeometry(game);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = P.strawBright;
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2 + progress * 0.4;
      const r0 = 30 + progress * 40;
      const r1 = 150 + progress * 160;
      ctx.lineWidth = i % 2 === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(burst.x + Math.cos(angle) * r0, burst.y + Math.sin(angle) * r0);
      ctx.lineTo(burst.x + Math.cos(angle) * r1, burst.y + Math.sin(angle) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = P.strawBright;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 60 + progress * 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    void target;
  }

  function drawFloaters(game) {
    for (const floater of game.floaters) {
      const rise = floater.age * 30;
      const alpha = floater.age > floater.life - 0.4 ? (floater.life - floater.age) / 0.4 : 1;
      if (floater.big) {
        display(floater.text, floater.x, floater.y - rise, 54, floater.color, { alpha, stroke: P.ink, strokeWidth: 3 });
      } else {
        body(floater.text, floater.x, floater.y - rise, 40, floater.color, { alpha, stroke: P.ink, strokeWidth: 2 });
      }
    }
  }

  function drawTitle(game) {
    drawBackdrop('start');
    display('BOWSPELL', 640, 122, S.title, P.strawBright, { stroke: P.ink, strokeWidth: 3 });
    body('Loose the letters. Spell the word.', 640, 176, S.tagline, P.cream, { stroke: P.ink, strokeWidth: 2 });
    panel(30, 188, 700, 310, 14);
    const rules = [
      '1. Read the clue — then loose',
      'arrows at its letters, IN ORDER.',
      '2. Gold letters score. Red junk',
      'costs a heart. 3. The ring',
      'turns — time your shot. 3',
      'hearts and the range closes.',
    ];
    let size = S.rules;
    ctx.font = `800 ${size}px ${CONFIG.fonts.body}`;
    while (size > 40 && rules.some((line) => ctx.measureText(line).width > 670)) {
      size -= 1;
      ctx.font = `800 ${size}px ${CONFIG.fonts.body}`;
    }
    rules.forEach((line, i) => {
      body(line, 52, 236 + i * 48, size, P.cream, { align: 'left' });
    });
    // Top-right HUD preview chip.
    panel(960, 8, 296, 100, 12);
    body('SCORE 0', 978, 56, 44, P.strawBright, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    hearts(1200, 42, 3, 3, 30);
    body('WORD 1/8', 978, 98, 44, P.cream, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    // Demo ring + the live example: B already gold, arrow flying at O.
    drawRing(game);
    if (game.stagedArrow) {
      drawArrow(game.stagedArrow.from, game.stagedArrow.to, game.stagedArrow.t);
    }
    body('Clue: “It looses', 660, 636, 38, P.cream, { stroke: P.ink, strokeWidth: 2 });
    body('the arrow”', 660, 682, 38, P.cream, { stroke: P.ink, strokeWidth: 2 });
    drawRibbon('BOW', 1, 580, 706);
    panel(896, 610, 360, 108, 12);
    body('AIM with mouse', 1076, 656, 40, P.cream, { stroke: P.ink, strokeWidth: 2 });
    body('SPACE to loose', 1076, 700, 40, P.cream, { stroke: P.ink, strokeWidth: 2 });
    ctx.fillStyle = P.strawBright;
    ctx.strokeStyle = P.goldDiscEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 14);
    ctx.fill();
    ctx.stroke();
    body('START', START_BUTTON.x + START_BUTTON.w / 2, START_BUTTON.y + 52, S.button, P.ink);
  }

  function drawPlay(game, aim) {
    drawBackdrop('play');
    drawHud(game);
    drawClue(game);
    drawWindChip(game);
    drawBurst(game);
    drawRing(game);
    if (game.stagedArrow) {
      drawArrow(game.stagedArrow.from, game.stagedArrow.to, game.stagedArrow.t);
    } else if (game.arrow) {
      drawArrow(game.arrow.from, game.arrow.to, game.arrow.t);
    } else if (aim) {
      drawAim(game, aim);
    }
    drawBurst(game);
    if (game.banner) {
      const alpha = game.banner.age > game.banner.life - 0.4 ? (game.banner.life - game.banner.age) / 0.4 : 1;
      display(`+${game.banner.total}`, 1085, 590, S.wordPop, P.strawBright, { alpha, stroke: P.ink, strokeWidth: 3 });
      body('WORD SCORE', 1085, 634, 40, P.cream, { alpha, stroke: P.ink, strokeWidth: 2 });
    }
    drawNextLetter(game);
    const entry = game.words[game.wordIndex];
    if (entry) drawRibbon(entry.word, game.hits, 640, 706);
    drawFloaters(game);
  }

  function drawAction(game) {
    drawBackdrop('action');
    drawHud(game);
    drawWindChip(game);
    // Bullseye banner.
    panel(300, 86, 580, 58, 12);
    display('BULLSEYE! +25', 590, 134, 62, P.strawBright, { stroke: P.ink, strokeWidth: 3 });
    drawBurst(game);
    drawRing(game);
    if (game.stagedArrow) {
      drawArrow(game.stagedArrow.from, game.stagedArrow.to, game.stagedArrow.t);
    }
    display(`+${game.banner ? game.banner.total : 345}`, 1085, 590, S.wordPop, P.strawBright, { stroke: P.ink, strokeWidth: 3 });
    body('WORD SCORE', 1085, 634, 40, P.cream, { stroke: P.ink, strokeWidth: 2 });
    const entry = game.words[game.wordIndex];
    if (entry) drawRibbon(entry.word, entry.word.length, 640, 706);
    drawFloaters(game);
  }

  function drawEnd(game) {
    drawBackdrop('end');
    body('FINAL SCORE', 640, 92, S.finalLabel, P.cream, { stroke: P.ink, strokeWidth: 2 });
    display(formatScore(game.score), 640, 196, S.bigScore, P.strawBright, { stroke: P.ink, strokeWidth: 3 });
    panel(240, 210, 800, 64, 12);
    body(`WORDS ${game.wordsDone}/8    BEST STREAK ${game.bestStreak}`, 605, 254, 44, P.cream, { stroke: P.ink, strokeWidth: 2 });
    hearts(972, 244, game.lives, 3, 30);
    // Word board.
    panel(40, 290, 580, 326, 14);
    body('WORD BOARD', 330, 342, S.boardTitle, P.strawBright, { stroke: P.ink, strokeWidth: 2 });
    // Word board, row-major in run order: run word 2i+1 on the left,
    // 2i+2 on the right, so reading left-to-right, top-to-bottom is the
    // run itself. The missed word keeps its run slot, greyed, with a
    // MISSED label underneath it, inside the panel.
    const boardRowY = (i) => 394 + i * 52;
    const drawBoardWord = (row, starX, wordX, y) => {
      if (!row) return;
      if (row.done) {
        symbols('★ ', starX, y, S.boardWord, P.strawBright, { align: 'left', baseline: 'alphabetic' });
        body(row.word, wordX, y, S.boardWord, P.cream, { align: 'left', stroke: P.ink, strokeWidth: 2 });
      } else {
        symbols('× ', starX, y, S.boardWord, '#9a9a8a', { align: 'left', baseline: 'alphabetic' });
        body(row.word, wordX, y, S.boardWord, '#9a9a8a', { align: 'left', stroke: P.ink, strokeWidth: 2 });
        body('MISSED', wordX, y + 44, S.missedLabel, P.brick, { align: 'left', stroke: P.ink, strokeWidth: 2 });
      }
    };
    // The board is the permanent collection across runs, so the end screen
    // shows its most recent eight entries: exactly the run just played.
    // (A board of eight or fewer shows unchanged.)
    const shown = game.board.slice(-8);
    for (let i = 0; i < 4; i += 1) {
      drawBoardWord(shown[2 * i], 70, 118, boardRowY(i));
      drawBoardWord(shown[2 * i + 1], 360, 408, boardRowY(i));
    }
    // Feats.
    panel(880, 286, 376, 326, 14);
    body('FEATS', 1068, 338, S.boardTitle, P.strawBright, { stroke: P.ink, strokeWidth: 2 });
    const earned = FEATS.filter((feat) => game.feats.has(feat.id));
    earned.forEach((feat, i) => {
      symbols('★ ', 905, 392 + i * 46, S.feat, P.strawBright, { align: 'left', baseline: 'alphabetic' });
      body(feat.label, 940, 392 + i * 46, S.feat, P.cream, { align: 'left', stroke: P.ink, strokeWidth: 2 });
    });
    ctx.fillStyle = P.strawBright;
    ctx.strokeStyle = P.goldDiscEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 14);
    ctx.fill();
    ctx.stroke();
    body('PLAY AGAIN', AGAIN_BUTTON.x + AGAIN_BUTTON.w / 2, AGAIN_BUTTON.y + 53, S.button, P.ink);
  }

  function draw(game, aim) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (game.screen === SCREEN_TITLE) drawTitle(game);
    else if (game.screen === SCREEN_END) drawEnd(game);
    else if (game.targetKey === 'action') drawAction(game);
    else drawPlay(game, aim);
  }

  return { draw, inRect, discCenter: discPosition };
}

export { inRect };
