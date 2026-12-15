// Senja di Pasar Malam — a spot-the-difference game in three Indonesian
// scenes. Click a difference in either picture (or steer the magnifier
// with the arrow keys and press Enter). Wrong clicks cost points, time
// and a heart; hints are limited; one difference per level wanders, so
// it must be caught while it drifts. Streaks multiply the score.

import { LEVELS, PIC_W, PIC_H, SCORE } from './config.js';
import { paintScene } from './scene.js';
import { sfx, startMusic, stopMusic, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1280, H = 720;

// Picture placement on the 1280x720 stage.
const PIC_Y = 122;
const LEFT_X = 36;
const RIGHT_X = W - 36 - PIC_W;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // deterministic poses for screenshots

const game = {
  screen: 'title',        // title | playing | paused | levelwin | gameover | victory
  levelIndex: 0,
  found: new Set(),
  score: 0,
  levelStartScore: 0,
  hearts: SCORE.hearts,
  hintsLeft: 0,
  timeLeft: 0,
  streak: 0,
  mistakes: 0,
  message: '',
  messageUntil: 0,
  hintDiff: null,
  hintUntil: 0,
  ripples: [],            // wrong-click marks {side,x,y,until}
  floaters: [],           // floating score text {x,y,text,until,colour}
  cursor: { x: PIC_W / 2, y: PIC_H / 2, visible: false },
  stars: 0,
  lastBonus: 0,
  shakeUntil: 0,
};

function level() { return LEVELS[game.levelIndex]; }
function announce(text) { statusEl.textContent = text; }

// The wandering difference drifts in a slow circle around its base spot.
function diffCentre(diff, t) {
  if (!diff.wander) return { x: diff.x, y: diff.y };
  const a = t * 0.42;
  return { x: diff.x + Math.cos(a) * diff.wander, y: diff.y + Math.sin(a * 1.31) * diff.wander * 0.62 };
}

function remaining() { return level().diffs.length - game.found.size; }

// ------------------------------------------------------------------ flow
function startLevel(index, keepScore = true) {
  game.levelIndex = index;
  game.found = new Set();
  game.hearts = SCORE.hearts;
  game.hintsLeft = level().hints;
  game.timeLeft = level().time;
  game.streak = 0;
  game.mistakes = 0;
  game.hintDiff = null;
  game.ripples = [];
  game.floaters = [];
  if (!keepScore) game.score = 0;
  game.levelStartScore = game.score;
  game.screen = 'playing';
  game.message = `${level().name} — find ${level().diffs.length} differences!`;
  game.messageUntil = performance.now() + 3400;
  announce(`${level().name}. Find ${level().diffs.length} differences.`);
  startMusic();
}

function endLevel(won, now) {
  stopMusic();
  if (!won) {
    game.screen = 'gameover';
    sfx.lose();
    announce('Out of time or hearts. Game over.');
    return;
  }
  game.lastBonus = Math.ceil(game.timeLeft) * SCORE.timeBonusPerSecond;
  game.score += game.lastBonus;
  game.stars = game.mistakes === 0 && game.hearts === SCORE.hearts ? 3
    : game.mistakes <= 2 ? 2 : 1;
  game.screen = game.levelIndex === LEVELS.length - 1 ? 'victory' : 'levelwin';
  sfx.win();
  announce(`Level complete. Time bonus ${game.lastBonus}. Score ${game.score}.`);
}

function markAt(side, px, py, now) {
  if (game.screen !== 'playing') return;
  const t = now / 1000;
  let best = null, bestDist = Infinity;
  for (const diff of level().diffs) {
    if (game.found.has(diff.id)) continue;
    const c = diffCentre(diff, t);
    const d = Math.hypot(px - c.x, py - c.y);
    if (d <= diff.r && d < bestDist) { best = diff; bestDist = d; }
  }
  const originX = side === 'left' ? LEFT_X : RIGHT_X;
  if (best) {
    game.found.add(best.id);
    game.streak += 1;
    const gained = SCORE.find * game.streak;
    game.score += gained;
    if (game.hintDiff === best.id) game.hintDiff = null;
    game.floaters.push({ x: originX + px, y: PIC_Y + py - 18, text: `+${gained}`, until: now + 1300, colour: '#a7f3a0' });
    game.message = remaining() === 0 ? 'That was the last one!' : `Found: ${best.label}. ${remaining()} to go.`;
    game.messageUntil = now + 2600;
    sfx.found(game.streak);
    announce(`Found. ${remaining()} differences remain.`);
    if (remaining() === 0) endLevel(true, now);
  } else {
    game.streak = 0;
    game.mistakes += 1;
    game.hearts -= 1;
    game.score = Math.max(game.levelStartScore, game.score - SCORE.wrongPoints);
    game.timeLeft = Math.max(0, game.timeLeft - SCORE.wrongSeconds);
    game.ripples.push({ side, x: px, y: py, until: now + 900 });
    game.floaters.push({ x: originX + px, y: PIC_Y + py - 18, text: `-${SCORE.wrongPoints}  -${SCORE.wrongSeconds}s`, until: now + 1300, colour: '#ff9d9d' });
    game.shakeUntil = now + 260;
    game.message = 'Not a difference — the pictures match there.';
    game.messageUntil = now + 2200;
    sfx.wrong();
    announce(`Wrong. ${game.hearts} hearts left.`);
    if (game.hearts <= 0 || game.timeLeft <= 0) endLevel(false, now);
  }
}

function useHint(now) {
  if (game.screen !== 'playing' || game.hintsLeft <= 0) return;
  const open = level().diffs.filter(d => !game.found.has(d.id));
  if (!open.length) return;
  game.hintsLeft -= 1;
  game.score = Math.max(game.levelStartScore, game.score - SCORE.hintPoints);
  game.hintDiff = open[Math.floor(Math.random() * open.length)].id;
  game.hintUntil = now + 2200;
  game.message = 'The lantern light shows you where to look…';
  game.messageUntil = now + 2200;
  sfx.hint();
}

// -------------------------------------------------------------- rendering
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241a3f');
  g.addColorStop(0.55, '#2e1d47');
  g.addColorStop(1, '#1a1229');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // A garland of tiny bulbs along the top edge, echoing the market.
  for (let i = 0; i < 28; i++) {
    const x = 24 + i * ((W - 48) / 27);
    const y = 10 + Math.sin((i / 27) * Math.PI) * 7;
    const colours = ['#ffd166', '#ff8fa3', '#8ecae6', '#caffbf'];
    ctx.fillStyle = colours[i % 4];
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2 + i * 1.7);
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeader(now) {
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText('Senja di Pasar Malam', 36, 52);
  ctx.fillStyle = 'rgba(255,233,176,0.75)';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText(game.screen === 'title' ? 'a spot-the-difference stroll through Indonesia'
    : `${level().name} · ${level().subtitle}`, 38, 84);

  if (game.screen === 'title') return;
  // Right-hand HUD chips: remaining, timer, hearts, score.
  const chips = [];
  chips.push({ label: `🔍 ${remaining()} left`, hot: remaining() <= 2 });
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  const mm = String(Math.floor(secs / 60)), ss = String(secs % 60).padStart(2, '0');
  chips.push({ label: `⏳ ${mm}:${ss}`, hot: secs <= 20 && game.screen === 'playing' });
  chips.push({ label: '❤️'.repeat(Math.max(0, game.hearts)) + '🖤'.repeat(Math.max(0, SCORE.hearts - game.hearts)), hot: game.hearts === 1 });
  chips.push({ label: `⭐ ${game.score}`, hot: false });
  if (game.streak >= 2) chips.push({ label: `🔥 streak ×${game.streak}`, hot: true });

  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  let x = W - 36;
  for (let i = chips.length - 1; i >= 0; i--) {
    const w = ctx.measureText(chips[i].label).width + 30;
    x -= w;
    ctx.fillStyle = chips[i].hot && Math.sin(now / 160) > 0 ? 'rgba(230,57,80,0.4)' : 'rgba(255,233,176,0.13)';
    roundRect(x, 30, w, 46, 23); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.45)'; ctx.lineWidth = 1.6;
    roundRect(x, 30, w, 46, 23); ctx.stroke();
    ctx.fillStyle = '#fff6d8';
    ctx.textAlign = 'center';
    ctx.fillText(chips[i].label, x + w / 2, 54);
    x -= 12;
  }
  ctx.textAlign = 'left';
}

function drawPicture(side, t, now) {
  const originX = side === 'left' ? LEFT_X : RIGHT_X;
  const shake = now < game.shakeUntil ? Math.sin(now / 18) * 3 : 0;
  ctx.save();
  ctx.translate(originX + shake, PIC_Y);
  // Frame with a soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(-5, 3, PIC_W + 10, PIC_H + 10, 16); ctx.fill();
  ctx.save();
  roundRect(0, 0, PIC_W, PIC_H, 12); ctx.clip();
  const wanderDiff = level().diffs.find(d => d.wander);
  paintScene(ctx, level(), side, t, wanderDiff ? diffCentre(wanderDiff, t) : null);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,138,0.75)';
  ctx.lineWidth = 3;
  roundRect(0, 0, PIC_W, PIC_H, 12); ctx.stroke();

  // Markers on found differences, mirrored on both pictures.
  for (const diff of level().diffs) {
    if (!game.found.has(diff.id)) continue;
    const c = diffCentre(diff, t);
    const pulse = 1 + Math.sin(now / 300 + diff.x) * 0.04;
    ctx.strokeStyle = '#7bf1a8';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c.x, c.y, diff.r * 0.78 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(c.x, c.y, diff.r * 0.78 * pulse + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#7bf1a8';
    ctx.beginPath(); ctx.arc(c.x + diff.r * 0.55, c.y - diff.r * 0.55, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#173d24'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c.x + diff.r * 0.55 - 5, c.y - diff.r * 0.55);
    ctx.lineTo(c.x + diff.r * 0.55 - 1.5, c.y - diff.r * 0.55 + 4);
    ctx.lineTo(c.x + diff.r * 0.55 + 5.5, c.y - diff.r * 0.55 - 4.5);
    ctx.stroke();
  }

  // Hint pulse.
  if (game.hintDiff && now < game.hintUntil) {
    const diff = level().diffs.find(d => d.id === game.hintDiff);
    const c = diffCentre(diff, t);
    const u = 1 - (game.hintUntil - now) / 2200;
    for (let i = 0; i < 2; i++) {
      const rr = diff.r * (0.7 + ((u * 2 + i * 0.5) % 1) * 0.9);
      ctx.strokeStyle = `rgba(255,209,102,${0.9 - ((u * 2 + i * 0.5) % 1) * 0.8})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // Wrong-click ripples on the side that was clicked.
  for (const rip of game.ripples) {
    if (rip.side !== side || now > rip.until) continue;
    const u = 1 - (rip.until - now) / 900;
    ctx.strokeStyle = `rgba(255,89,100,${1 - u})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(rip.x, rip.y, 10 + u * 30, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rip.x - 9, rip.y - 9); ctx.lineTo(rip.x + 9, rip.y + 9);
    ctx.moveTo(rip.x + 9, rip.y - 9); ctx.lineTo(rip.x - 9, rip.y + 9);
    ctx.stroke();
  }

  // Keyboard magnifier, shown on both pictures at once.
  if (game.cursor.visible && game.screen === 'playing') {
    const { x, y } = game.cursor;
    ctx.strokeStyle = 'rgba(255,246,216,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 38, y); ctx.lineTo(x - 14, y);
    ctx.moveTo(x + 14, y); ctx.lineTo(x + 38, y);
    ctx.moveTo(x, y - 38); ctx.lineTo(x, y - 14);
    ctx.moveTo(x, y + 14); ctx.lineTo(x, y + 38);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Buttons are rebuilt every frame into this list; the click handler just
// walks it. That keeps layout and hit-testing impossible to desync.
let buttons = [];
function button(x, y, w, h, label, action, { primary = false, disabled = false } = {}) {
  buttons.push({ x, y, w, h, label, action, disabled });
  ctx.fillStyle = disabled ? 'rgba(255,233,176,0.07)'
    : primary ? '#e8875a' : 'rgba(255,233,176,0.15)';
  roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = primary ? '#ffd166' : 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 2;
  roundRect(x, y, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = disabled ? 'rgba(255,246,216,0.4)' : primary ? '#2b1a28' : '#fff6d8';
  ctx.font = `bold ${h > 52 ? 24 : 19}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left';
}

function drawFooter(now) {
  const y = PIC_Y + PIC_H + 26;
  // Progress dots: one per difference, filled as they are found.
  const diffs = level().diffs;
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,246,216,0.85)';
  ctx.fillText('Found', 36, y + 24);
  diffs.forEach((diff, i) => {
    const cx = 112 + i * 34, cy = y + 24;
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    if (game.found.has(diff.id)) {
      ctx.fillStyle = '#7bf1a8'; ctx.fill();
      ctx.strokeStyle = '#173d24'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy); ctx.lineTo(cx - 1.5, cy + 4); ctx.lineTo(cx + 5.5, cy - 4.5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,217,138,0.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,246,216,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx, cy + 1);
      ctx.textAlign = 'left';
    }
  });

  if (game.screen === 'playing' || game.screen === 'paused') {
    button(W - 36 - 470, y, 196, 48, `💡 Hint (${game.hintsLeft})`, () => useHint(now),
      { disabled: game.hintsLeft <= 0 || game.screen !== 'playing' });
    button(W - 36 - 262, y, 118, 48, game.screen === 'paused' ? '▶ Resume' : '⏸ Pause',
      () => togglePause());
    button(W - 36 - 132, y, 132, 48, isMuted() ? '🔇 Sound' : '🔊 Sound',
      () => setMuted(!isMuted()));
  }

  // Message line / standing instructions.
  ctx.textAlign = 'center';
  ctx.font = '19px "Trebuchet MS", sans-serif';
  if (now < game.messageUntil && game.message) {
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(game.message, W / 2, y + 86);
  } else {
    ctx.fillStyle = 'rgba(255,246,216,0.62)';
    ctx.fillText('Click a difference in either picture · Arrow keys + Enter work too · H hint · P pause · R restart · M mute',
      W / 2, y + 86);
  }
  ctx.textAlign = 'left';

  // Floating score text.
  game.floaters = game.floaters.filter(f => now < f.until);
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    const u = 1 - (f.until - now) / 1300;
    ctx.globalAlpha = 1 - u * u;
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y - u * 46);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function togglePause() {
  if (game.screen === 'playing') { game.screen = 'paused'; stopMusic(); }
  else if (game.screen === 'paused') { game.screen = 'playing'; startMusic(); }
}

function dim(alpha = 0.62) {
  ctx.fillStyle = `rgba(16,10,28,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(43,29,66,0.96)';
  roundRect(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.7)';
  ctx.lineWidth = 2.4;
  roundRect(x, y, w, h, 22); ctx.stroke();
}

function centred(text, x, y, font, colour) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function drawTitle(t) {
  // The two pictures behind the title are the real level-1 pair, so the
  // title screen itself teaches what the game looks like.
  game.levelIndex = 0;
  drawPicture('left', t, performance.now());
  drawPicture('right', t, performance.now());
  dim(0.45);
  panel(W / 2 - 430, 96, 860, 470);
  centred('🏮 Senja di Pasar Malam 🏮', W / 2, 158, 'bold 52px "Trebuchet MS", sans-serif', '#ffe9b0');
  centred('Two pictures, almost the same. Find every difference before the lanterns dim.',
    W / 2, 204, '21px "Trebuchet MS", sans-serif', 'rgba(255,246,216,0.9)');
  const lines = [
    '🖱️  Click a difference in either picture — or steer with arrow keys + Enter',
    '❤️  A wrong click costs 40 points, 5 seconds and a heart (you have 3)',
    '🔥  Finds in a row build a streak that multiplies your points',
    '💡  Hints are precious. One difference in each scene wanders — catch it drifting!',
  ];
  lines.forEach((line, i) => centred(line, W / 2, 252 + i * 36, '20px "Trebuchet MS", sans-serif', '#fff6d8'));
  // Level cards.
  LEVELS.forEach((lv, i) => {
    const x = W / 2 - 390 + i * 268, y = 414;
    ctx.fillStyle = 'rgba(255,233,176,0.1)';
    roundRect(x, y, 244, 96, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.5)'; ctx.lineWidth = 1.8;
    roundRect(x, y, 244, 96, 16); ctx.stroke();
    centred(`${i + 1}. ${lv.name}`, x + 122, y + 28, 'bold 21px "Trebuchet MS", sans-serif', '#ffe9b0');
    centred(`${lv.diffs.length} differences · ${Math.floor(lv.time / 60)}:${String(lv.time % 60).padStart(2, '0')}`,
      x + 122, y + 60, '17px "Trebuchet MS", sans-serif', 'rgba(255,246,216,0.8)');
  });
  button(W / 2 - 170, 596, 340, 64, '▶  Start at the night market', () => startLevel(0, false), { primary: true });
}

function drawEndPanel(now) {
  dim(0.55);
  const won = game.screen === 'levelwin' || game.screen === 'victory';
  panel(W / 2 - 340, 168, 680, 384);
  if (game.screen === 'victory') {
    centred('🎆 Selamat! You found them all 🎆', W / 2, 238, 'bold 40px "Trebuchet MS", sans-serif', '#ffe9b0');
    centred('Night market, city park and harbour — every lantern accounted for.',
      W / 2, 286, '20px "Trebuchet MS", sans-serif', 'rgba(255,246,216,0.9)');
  } else if (game.screen === 'levelwin') {
    centred(`🎉 ${level().name} complete!`, W / 2, 238, 'bold 42px "Trebuchet MS", sans-serif', '#ffe9b0');
    centred(`Time bonus +${game.lastBonus} · mistakes ${game.mistakes}`,
      W / 2, 286, '20px "Trebuchet MS", sans-serif', 'rgba(255,246,216,0.9)');
  } else {
    centred(game.hearts <= 0 ? '💔 Out of hearts' : '⏳ The lanterns dimmed…',
      W / 2, 238, 'bold 42px "Trebuchet MS", sans-serif', '#ffb3c1');
    centred(`${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden in ${level().name}.`,
      W / 2, 286, '20px "Trebuchet MS", sans-serif', 'rgba(255,246,216,0.9)');
  }
  if (won) {
    centred('★'.repeat(game.stars) + '☆'.repeat(3 - game.stars),
      W / 2, 344, '52px "Trebuchet MS", sans-serif', '#ffd166');
  }
  centred(`Score  ${game.score}`, W / 2, won ? 404 : 356, 'bold 34px "Trebuchet MS", sans-serif', '#fff6d8');

  if (game.screen === 'levelwin') {
    button(W / 2 - 300, 452, 290, 60, `Next: ${LEVELS[game.levelIndex + 1].name} ▶`,
      () => startLevel(game.levelIndex + 1), { primary: true });
    button(W / 2 + 10, 452, 290, 60, '↺ Replay level',
      () => { game.score = game.levelStartScore; startLevel(game.levelIndex); });
  } else if (game.screen === 'victory') {
    button(W / 2 - 300, 452, 290, 60, '▶ Play again', () => startLevel(0, false), { primary: true });
    button(W / 2 + 10, 452, 290, 60, '🏮 Title', () => { game.screen = 'title'; });
  } else {
    button(W / 2 - 300, 452, 290, 60, '↺ Try this scene again',
      () => { game.score = game.levelStartScore; startLevel(game.levelIndex); }, { primary: true });
    button(W / 2 + 10, 452, 290, 60, '🏮 Title', () => { game.screen = 'title'; });
  }
}

function drawPaused() {
  dim(0.6);
  panel(W / 2 - 260, 240, 520, 240);
  centred('⏸ Paused', W / 2, 306, 'bold 44px "Trebuchet MS", sans-serif', '#ffe9b0');
  centred('The market waits for you.', W / 2, 352, '20px "Trebuchet MS", sans-serif', 'rgba(255,246,216,0.9)');
  button(W / 2 - 140, 392, 280, 58, '▶ Resume', () => togglePause(), { primary: true });
}

// ------------------------------------------------------------------ input
function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  canvas.focus();
  const { x, y } = toStage(event);
  const now = performance.now();
  for (const b of buttons) {
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      sfx.click();
      b.action();
      return;
    }
  }
  if (game.screen !== 'playing') return;
  game.cursor.visible = false;
  if (y >= PIC_Y && y <= PIC_Y + PIC_H) {
    if (x >= LEFT_X && x <= LEFT_X + PIC_W) markAt('left', x - LEFT_X, y - PIC_Y, now);
    else if (x >= RIGHT_X && x <= RIGHT_X + PIC_W) markAt('right', x - RIGHT_X, y - PIC_Y, now);
  }
});

window.addEventListener('keydown', (event) => {
  const now = performance.now();
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) { startLevel(0, false); return; }
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (key === 'p' || key === 'escape') { togglePause(); return; }
  if (game.screen !== 'playing') {
    if (key === 'enter' && game.screen === 'levelwin') startLevel(game.levelIndex + 1);
    else if (key === 'enter' && game.screen === 'gameover') { game.score = game.levelStartScore; startLevel(game.levelIndex); }
    else if (key === 'enter' && game.screen === 'victory') startLevel(0, false);
    return;
  }
  const step = event.shiftKey ? 42 : 15;
  if (key.startsWith('arrow')) {
    game.cursor.visible = true;
    if (key === 'arrowleft') game.cursor.x = Math.max(8, game.cursor.x - step);
    if (key === 'arrowright') game.cursor.x = Math.min(PIC_W - 8, game.cursor.x + step);
    if (key === 'arrowup') game.cursor.y = Math.max(8, game.cursor.y - step);
    if (key === 'arrowdown') game.cursor.y = Math.min(PIC_H - 8, game.cursor.y + step);
  } else if (key === 'enter' || key === ' ') {
    game.cursor.visible = true;
    markAt('left', game.cursor.x, game.cursor.y, now);
  } else if (key === 'h') useHint(now);
  else if (key === 'r') { game.score = game.levelStartScore; startLevel(game.levelIndex); }
});

// Keep the stage fitted to the window at a fixed 16:9.
function fit() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

// ------------------------------------------------------- screenshot poses
// ?shot=cover|park|harbour|win poses the game deterministically (timer
// frozen, some differences already found) so the entry screenshots show
// real gameplay: markers, unfound differences and the remaining counter.
function applyShotPose() {
  if (!SHOT) return;
  const pose = (index, foundIds, score, timeLeft) => {
    startLevel(index, false);
    game.found = new Set(foundIds);
    game.score = score;
    game.timeLeft = timeLeft;
    game.streak = 2;
    game.message = '';
    game.messageUntil = 0;
    stopMusic();
  };
  if (SHOT === 'cover') pose(0, ['moon', 'sign'], 300, 104);
  else if (SHOT === 'park') pose(1, ['kite', 'lamp', 'duck'], 750, 121);
  else if (SHOT === 'harbour') pose(2, ['sail', 'beacon', 'crates', 'bucket'], 1400, 158);
  else if (SHOT === 'win') {
    pose(2, LEVELS[2].diffs.map(d => d.id), 2600, 87);
    game.lastBonus = 870;
    game.stars = 3;
    game.screen = 'victory';
  }
}
applyShotPose();

// A small read-only handle for automated play-testing.
window.__game = {
  state: () => ({
    screen: game.screen,
    level: level().id,
    found: [...game.found],
    remaining: remaining(),
    hearts: game.hearts,
    hintsLeft: game.hintsLeft,
    score: game.score,
    timeLeft: Math.round(game.timeLeft),
  }),
  // Stage coordinates of a difference centre, for synthetic clicks.
  diffStagePos: (id, side = 'left') => {
    const diff = level().diffs.find(d => d.id === id);
    const c = diffCentre(diff, performance.now() / 1000);
    return { x: (side === 'left' ? LEFT_X : RIGHT_X) + c.x, y: PIC_Y + c.y };
  },
  start: (index) => startLevel(index, false),
};

// ------------------------------------------------------------------- loop
let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000);
  lastNow = now;
  const t = now / 1000;

  if (game.screen === 'playing' && !SHOT) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) { game.timeLeft = 0; endLevel(false, now); }
  }

  buttons = [];
  drawBackdrop(t);
  if (game.screen === 'title') {
    drawHeader(now);
    drawTitle(t);
  } else {
    drawHeader(now);
    drawPicture('left', t, now);
    drawPicture('right', t, now);
    drawFooter(now);
    if (game.screen === 'paused') drawPaused();
    else if (game.screen !== 'playing') drawEndPanel(now);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus();
