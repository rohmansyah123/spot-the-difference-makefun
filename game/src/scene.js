// Procedural scene painters. Each level is one richly detailed picture
// drawn from code — sky, silhouettes, stalls, people, water — painted
// twice per frame. The right-hand painting deviates exactly at the
// registered differences (config.js): painters ask `m('cat')` ("mutated?")
// at the spot where the two pictures part ways. Animated details (the
// ferris wheel, fountain, ripples) are pure functions of the shared clock
// `t`, so both pictures move in perfect sync and motion itself is never
// a difference — except the one wandering detail per level, whose centre
// the game passes in as `wander`.

import { PIC_W, PIC_H } from './config.js';
import { layerRng, range, pick } from './random.js';

const TAU = Math.PI * 2;

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PIC_H);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PIC_W, PIC_H);
}

function stars(ctx, seed, count, maxY, t) {
  const rng = layerRng(seed, 'stars');
  for (let i = 0; i < count; i++) {
    const x = rng() * PIC_W, y = rng() * maxY, r = range(rng, 0.6, 1.9);
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 2.39);
    ctx.fillStyle = `rgba(255,244,214,${(0.35 + 0.6 * tw).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

function glow(ctx, x, y, r, colour, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
}

// A simple standing figure: head, torso, legs, optional skirt/hijab/hat.
// Silhouette-with-a-shirt-colour reads well at this scale and lets one
// difference be "this person changed clothes".
function person(ctx, x, y, h, { shirt = '#334', skin = '#8a5a3b', skirt = false, hijab = null, hat = null, stride = 0 } = {}) {
  const headR = h * 0.11;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y - h + headR, headR, 0, TAU); ctx.fill();
  if (hijab) {
    ctx.fillStyle = hijab;
    ctx.beginPath(); ctx.arc(x, y - h + headR * 0.9, headR * 1.35, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - headR * 1.35, y - h + headR);
    ctx.quadraticCurveTo(x, y - h + h * 0.42, x + headR * 1.35, y - h + headR);
    ctx.quadraticCurveTo(x, y - h + h * 0.3, x - headR * 1.35, y - h + headR);
    ctx.fill();
  }
  if (hat) {
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.ellipse(x, y - h + headR * 0.55, headR * 1.7, headR * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillRect(x - headR, y - h - headR * 0.4, headR * 2, headR * 0.95);
  }
  ctx.fillStyle = shirt;
  const shoulderY = y - h + headR * 2.1, hipY = y - h * 0.42;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.13, shoulderY);
  ctx.lineTo(x + h * 0.13, shoulderY);
  ctx.lineTo(x + h * (skirt ? 0.2 : 0.11), hipY);
  ctx.lineTo(x - h * (skirt ? 0.2 : 0.11), hipY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shirt;
  ctx.lineWidth = h * 0.07; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.12, shoulderY + 2); ctx.lineTo(x - h * 0.2, hipY - 2);
  ctx.moveTo(x + h * 0.12, shoulderY + 2); ctx.lineTo(x + h * 0.2, hipY - 2);
  ctx.stroke();
  ctx.strokeStyle = '#2b2438';
  ctx.lineWidth = h * 0.085;
  ctx.beginPath();
  if (skirt) {
    ctx.moveTo(x - h * 0.07, hipY); ctx.lineTo(x - h * 0.08, y);
    ctx.moveTo(x + h * 0.07, hipY); ctx.lineTo(x + h * 0.08, y);
  } else {
    ctx.moveTo(x - h * 0.06, hipY); ctx.lineTo(x - h * (0.07 + stride), y);
    ctx.moveTo(x + h * 0.06, hipY); ctx.lineTo(x + h * (0.07 - stride), y);
  }
  ctx.stroke();
}

// A catenary string of festoon bulbs between two points. `special` marks
// one bulb index whose colour a difference may flip.
function stringLights(ctx, x1, y1, x2, y2, sag, count, t, special = -1, specialColour = null) {
  ctx.strokeStyle = 'rgba(20,16,30,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const x = x1 + (x2 - x1) * u;
    const y = y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  const colours = ['#ffd166', '#ff8fa3', '#8ecae6', '#caffbf', '#ffc6ff'];
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const x = x1 + (x2 - x1) * u;
    const y = y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag;
    const colour = i === special && specialColour ? specialColour : colours[i % colours.length];
    const tw = 0.75 + 0.25 * Math.sin(t * 2.2 + i * 1.71);
    glow(ctx, x, y + 7, 15, colour, 0.34 * tw);
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(x, y + 7, i === special ? 5.2 : 4.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x - 1.4, y + 5.4, 1.4, 0, TAU); ctx.fill();
  }
}

// A leafy tree: tapered trunk with a few branches and layered canopy
// blobs in two tones, seeded so both pictures match leaf for leaf.
function tree(ctx, x, y, h, seed, dark = '#1d3a2a', light = '#2e5c40') {
  const rng = layerRng(seed, 'tree' + x);
  ctx.strokeStyle = '#3a2a20';
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.07;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.03, y - h * 0.4, x, y - h * 0.62); ctx.stroke();
  ctx.lineWidth = h * 0.035;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y - h * 0.5);
    ctx.quadraticCurveTo(x + dir * h * 0.22, y - h * 0.66, x + dir * h * 0.34, y - h * 0.8);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng());
    const cx = x + Math.cos(a) * d * h * 0.42;
    const cy = y - h * 0.82 + Math.sin(a) * d * h * 0.24;
    const r = range(rng, h * 0.1, h * 0.2);
    ctx.fillStyle = i % 3 === 0 ? light : dark;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  }
}

function lampPost(ctx, x, y, h, lit, t) {
  ctx.strokeStyle = '#23202e';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.stroke();
  if (lit) glow(ctx, x, y - h - 6, 46, '#ffd98a', 0.5 + 0.06 * Math.sin(t * 3 + x));
  ctx.fillStyle = lit ? '#ffe9b0' : '#4a4658';
  ctx.beginPath(); ctx.arc(x, y - h - 6, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#23202e';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - h - 10); ctx.lineTo(x, y - h - 22); ctx.lineTo(x + 11, y - h - 10);
  ctx.closePath(); ctx.fill();
}

// The shared firefly swarm. The wandering extra firefly is drawn by the
// level painter only on the mutated side, at the centre the game gives.
function fireflies(ctx, seed, t, region) {
  const rng = layerRng(seed, 'fireflies');
  for (let i = 0; i < 16; i++) {
    const bx = range(rng, region.x, region.x + region.w);
    const by = range(rng, region.y, region.y + region.h);
    const ph = rng() * TAU;
    const x = bx + Math.sin(t * 0.7 + ph) * 14;
    const y = by + Math.cos(t * 0.9 + ph * 1.3) * 9;
    const pulse = Math.max(0, Math.sin(t * 1.6 + ph * 2));
    if (pulse > 0.25) glow(ctx, x, y, 11, '#eaff9a', 0.55 * pulse);
    ctx.fillStyle = `rgba(240,255,170,${0.35 + 0.65 * pulse})`;
    ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
  }
}

function wanderingFirefly(ctx, pos, t) {
  const pulse = 0.65 + 0.35 * Math.sin(t * 3.1);
  glow(ctx, pos.x, pos.y, 26, '#eaff9a', 0.75 * pulse);
  ctx.fillStyle = '#f6ffb8';
  ctx.beginPath(); ctx.arc(pos.x, pos.y, 4, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(246,255,184,0.8)';
  ctx.lineWidth = 1.6;
  const flap = Math.sin(t * 18) * 4;
  ctx.beginPath();
  ctx.moveTo(pos.x - 3, pos.y - 2); ctx.quadraticCurveTo(pos.x - 11, pos.y - 9 - flap, pos.x - 14, pos.y - 3);
  ctx.moveTo(pos.x + 3, pos.y - 2); ctx.quadraticCurveTo(pos.x + 11, pos.y - 9 - flap, pos.x + 14, pos.y - 3);
  ctx.stroke();
}

// ---------------------------------------------------------------- level 1
function paintPasarMalam(ctx, m, t, wander) {
  sky(ctx, [[0, '#241a4d'], [0.42, '#5b2a63'], [0.68, '#b34a5e'], [0.82, '#e8875a'], [1, '#f2a65a']]);
  stars(ctx, 11, 90, 190, t);

  // Moon: a crescent on the left picture, full on the right.
  glow(ctx, 478, 60, 62, '#ffeec2', 0.5);
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath(); ctx.arc(478, 60, 25, 0, TAU); ctx.fill();
  if (!m('moon')) {
    ctx.fillStyle = '#2c1e52';
    ctx.beginPath(); ctx.arc(492, 52, 22, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(214,190,140,0.55)';
    for (const [cx, cy, r] of [[468, 52, 5], [486, 70, 4], [480, 46, 3]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    }
  }

  // Distant hills and a domed silhouette on the right horizon.
  ctx.fillStyle = '#3c2350';
  ctx.beginPath();
  ctx.moveTo(0, 262);
  ctx.quadraticCurveTo(90, 206, 190, 248);
  ctx.quadraticCurveTo(300, 292, 410, 240);
  ctx.quadraticCurveTo(490, 206, 560, 244);
  ctx.lineTo(560, 320); ctx.lineTo(0, 320);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e1a42';
  ctx.fillRect(486, 238, 58, 62);
  ctx.beginPath(); ctx.arc(515, 238, 27, Math.PI, 0); ctx.fill();
  ctx.fillRect(512, 196, 5, 22);
  ctx.beginPath(); ctx.arc(514.5, 193, 5, 0, TAU); ctx.fill();
  ctx.fillRect(462, 216, 11, 84);
  ctx.beginPath(); ctx.moveTo(459, 216); ctx.lineTo(467.5, 192); ctx.lineTo(476, 216); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  for (const [wx, wy] of [[498, 258], [516, 258], [532, 258], [466, 232]]) ctx.fillRect(wx, wy, 5, 8);

  // The bianglala (ferris wheel), turning slowly behind the stalls.
  const wx = 168, wy = 176, wr = 94, ang = t * 0.07;
  ctx.strokeStyle = 'rgba(30,20,48,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(wx - 44, 316); ctx.lineTo(wx, wy); ctx.lineTo(wx + 44, 316); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(wx, wy, wr, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(wx, wy, wr * 0.62, 0, TAU); ctx.stroke();
  const cabinColours = ['#ff8fa3', '#ffd166', '#8ecae6', '#caffbf', '#ffc6ff', '#ffb703', '#90e0c0', '#f497b6'];
  for (let i = 0; i < 8; i++) {
    const a = ang + (i / 8) * TAU;
    const cx = wx + Math.cos(a) * wr, cy = wy + Math.sin(a) * wr;
    ctx.strokeStyle = 'rgba(30,20,48,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(cx, cy); ctx.stroke();
    glow(ctx, cx, cy + 9, 17, cabinColours[i], 0.4);
    ctx.fillStyle = cabinColours[i];
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 4); ctx.lineTo(cx + 11, cy + 4);
    ctx.lineTo(cx + 8, cy + 18); ctx.lineTo(cx - 8, cy + 18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(30,20,48,0.85)';
    ctx.fillRect(cx - 6, cy + 7, 12, 6);
  }
  glow(ctx, wx, wy, 26, '#ffd98a', 0.65);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(wx, wy, 8, 0, TAU); ctx.fill();

  // Ground: packed earth with warm light pools under the stalls.
  const ground = ctx.createLinearGradient(0, 300, 0, PIC_H);
  ground.addColorStop(0, '#4a2c3d');
  ground.addColorStop(1, '#2c1a2e');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 300, PIC_W, PIC_H - 300);
  for (const px of [120, 300, 466]) glow(ctx, px, 356, 105, '#ffb26b', 0.22);

  // Festoon strings across the market; the middle bulb of the second
  // string is the lantern difference (red on the left, teal on the right).
  stringLights(ctx, 6, 74, 200, 56, 30, 9, t);
  stringLights(ctx, 196, 84, 408, 76, 30, 9, t, 4, m('lantern') ? '#2ee6c8' : '#ff4d5e');
  stringLights(ctx, 404, 66, 556, 96, 26, 7, t);

  // One warung stall: striped awning, counter, goods, hanging lamp.
  const stall = (x, w, awningA, awningB, goods) => {
    const top = 222, counterY = 322;
    ctx.fillStyle = '#5a3a2a';
    ctx.fillRect(x + 4, top + 26, 6, counterY - top - 10);
    ctx.fillRect(x + w - 10, top + 26, 6, counterY - top - 10);
    ctx.fillStyle = 'rgba(43,26,40,0.92)';
    ctx.fillRect(x + 8, top + 30, w - 16, counterY - top - 30);
    glow(ctx, x + w / 2, top + 66, 62, '#ffcf87', 0.4);
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.arc(x + w / 2, top + 52, 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2b1a28'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w / 2, top + 24); ctx.lineTo(x + w / 2, top + 46); ctx.stroke();
    // Awning with scalloped edge.
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? awningA : awningB;
      const sx = x + (w / 8) * i;
      ctx.beginPath();
      ctx.moveTo(sx, top + 26); ctx.lineTo(sx + w / 8, top + 26);
      ctx.lineTo(sx + w / 8 - 5, top); ctx.lineTo(sx + 5, top);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + w / 16, top + 26, w / 16, 0, Math.PI); ctx.fill();
    }
    // Counter and goods.
    ctx.fillStyle = '#7a4a30';
    ctx.fillRect(x, counterY, w, 12);
    ctx.fillStyle = '#5f3823';
    ctx.fillRect(x + 6, counterY + 12, w - 12, 44);
    const rng = layerRng(11, 'goods' + x);
    for (let i = 0; i < goods; i++) {
      const gx = x + 16 + (w - 32) * (goods === 1 ? 0.5 : i / (goods - 1));
      const kind = i % 3;
      if (kind === 0) { // fruit pile
        for (const [ox, oy] of [[-9, 0], [0, 0], [9, 0], [-4.5, -8], [4.5, -8], [0, -15]]) {
          ctx.fillStyle = pick(rng, ['#ff9f43', '#ee5253', '#f7d154', '#7bed6a']);
          ctx.beginPath(); ctx.arc(gx + ox, counterY - 4 + oy, 6, 0, TAU); ctx.fill();
        }
      } else if (kind === 1) { // jars
        ctx.fillStyle = pick(rng, ['#8ecae6', '#ffc6ff', '#caffbf']);
        ctx.fillRect(gx - 7, counterY - 24, 14, 24);
        ctx.fillStyle = '#5a3a2a';
        ctx.fillRect(gx - 8, counterY - 28, 16, 5);
      } else { // stacked bowls
        for (let b = 0; b < 3; b++) {
          ctx.fillStyle = ['#f1fa8c', '#ff8fa3', '#8ecae6'][b];
          ctx.beginPath(); ctx.arc(gx, counterY - 4 - b * 7, 11 - b, 0, Math.PI); ctx.fill();
        }
      }
    }
    return { top, counterY };
  };

  stall(34, 168, '#e63950', '#fff3e0', 4);
  stall(228, 150, '#1d9e8f', '#fff3e0', 4);

  // The left stall's sign board: SATE on the left picture, SOTO on the right.
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(70, 182, 96, 40);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.strokeRect(74, 186, 88, 32);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(m('sign') ? 'SOTO' : 'SATE', 118, 203);
  ctx.strokeStyle = 'rgba(20,16,30,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 182); ctx.lineTo(92, 160);
  ctx.moveTo(152, 182); ctx.lineTo(144, 160);
  ctx.stroke();

  // Right-hand gerobak (pushcart) with a glass case, big wheel and canopy.
  const cx = 404, cy = 316;
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(cx, cy, 128, 54);
  ctx.fillStyle = 'rgba(190,230,240,0.28)';
  ctx.fillRect(cx + 10, cy - 52, 84, 52);
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 3;
  ctx.strokeRect(cx + 10, cy - 52, 84, 52);
  ctx.beginPath(); ctx.moveTo(cx + 52, cy - 52); ctx.lineTo(cx + 52, cy); ctx.stroke();
  glow(ctx, cx + 52, cy - 26, 48, '#ffcf87', 0.45);
  for (let i = 0; i < 5; i++) { // skewers in the case
    const sx = cx + 22 + i * 15;
    ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, cy - 6); ctx.lineTo(sx, cy - 40); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#a0522d' : '#c46a3a';
    for (let k = 0; k < 3; k++) ctx.fillRect(sx - 4, cy - 38 + k * 10, 8, 8);
  }
  ctx.fillStyle = '#e63950';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 58); ctx.lineTo(cx + 136, cy - 58);
  ctx.lineTo(cx + 122, cy - 84); ctx.lineTo(cx + 6, cy - 84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  for (let i = 0; i < 6; i++) ctx.fillRect(cx + 8 + i * 21, cy - 84 + (i % 2) * 0, 10, 26);
  ctx.strokeStyle = '#33241c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx + 34, cy + 62, 17, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + 104, cy + 66, 12, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#33241c';
  ctx.beginPath(); ctx.arc(cx + 34, cy + 62, 4, 0, TAU); ctx.fill();

  // The cat asleep on the cart canopy — present left, vanished right.
  if (!m('cat')) {
    const kx = 452, ky = 322 - 84 - 4; // canopy top edge
    ctx.fillStyle = '#2e2438';
    ctx.beginPath(); ctx.ellipse(kx, ky - 6, 24, 11, 0, 0, TAU); ctx.fill(); // curled body
    ctx.beginPath(); ctx.arc(kx + 20, ky - 12, 10, 0, TAU); ctx.fill();      // head
    ctx.beginPath(); // ears
    ctx.moveTo(kx + 13, ky - 19); ctx.lineTo(kx + 15, ky - 28); ctx.lineTo(kx + 19, ky - 20);
    ctx.moveTo(kx + 22, ky - 21); ctx.lineTo(kx + 27, ky - 28); ctx.lineTo(kx + 29, ky - 19);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e2438'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); // tail draped over the edge, tip swaying
    ctx.moveTo(kx - 22, ky - 8);
    ctx.quadraticCurveTo(kx - 32, ky + 8, kx - 26 + Math.sin(t * 1.8) * 4, ky + 24);
    ctx.stroke();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(kx + 23, ky - 12, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); // closed eye
  }

  // Balloon seller's bunch between the stalls.
  const bx = 392, by = 252;
  const balloonColours = ['#ff5964', '#ffd166', '#6bf178', '#35a7ff', '#c86bfa', '#ff9f43'];
  balloonColours.forEach((colour, i) => {
    const a = -Math.PI / 2 + (i - 2.5) * 0.34;
    const px = bx + Math.cos(a) * 34 + Math.sin(t * 0.9 + i) * 2;
    const py = by - 62 + Math.sin(a) * 30;
    ctx.strokeStyle = 'rgba(240,230,220,0.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + (px - bx) * 0.4, by - 30, px, py + 16); ctx.stroke();
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.ellipse(px, py, 13, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(px - 4, py - 6, 4, 6, -0.4, 0, TAU); ctx.fill();
  });

  // Crowd: vendors, shoppers, a child pointing at the wheel.
  person(ctx, 118, 322, 74, { shirt: '#b34a5e', hat: '#3a2a20' });
  person(ctx, 300, 322, 70, { shirt: '#1d9e8f', hijab: '#ffd166', skirt: true });
  person(ctx, 214, 402, 92, { shirt: '#4361ee', stride: 0.1 });
  person(ctx, 252, 406, 86, { shirt: '#e63950', hijab: '#f4f1de', skirt: true });
  person(ctx, 392, 404, 94, { shirt: '#2a9d8f', hat: '#e9c46a' });
  person(ctx, 348, 408, 56, { shirt: '#ffd166', stride: 0.14 });
  person(ctx, 512, 402, 88, { shirt: '#7b2cbf', hijab: '#ffc6ff', skirt: true });
  person(ctx, 60, 404, 90, { shirt: '#f77f00', stride: -0.08 });

  fireflies(ctx, 11, t, { x: 30, y: 240, w: 500, h: 120 });
  if (m('firefly') && wander) wanderingFirefly(ctx, wander, t);
}

// ---------------------------------------------------------------- level 2
function paintTamanSenja(ctx, m, t, wander) {
  sky(ctx, [[0, '#3d348b'], [0.35, '#8e4a7a'], [0.6, '#e56b6f'], [0.78, '#f2a65a'], [1, '#ffd98a']]);
  stars(ctx, 23, 40, 110, t);

  // Low sun with long light.
  glow(ctx, 196, 238, 150, '#ffcf87', 0.75);
  ctx.fillStyle = '#ffe3a3';
  ctx.beginPath(); ctx.arc(196, 238, 34, 0, TAU); ctx.fill();

  // Clouds catching the last light.
  const cloud = (x, y, s, colour) => {
    ctx.fillStyle = colour;
    for (const [ox, oy, r] of [[0, 0, 22], [24, 4, 17], [-24, 5, 16], [8, -9, 15]]) {
      ctx.beginPath(); ctx.ellipse(x + ox * s, y + oy * s, r * s, r * 0.52 * s, 0, 0, TAU); ctx.fill();
    }
  };
  cloud(96, 74, 1.1, 'rgba(255,183,165,0.85)');
  cloud(300, 52, 0.85, 'rgba(255,170,170,0.8)');
  cloud(478, 150, 0.95, 'rgba(244,162,170,0.75)');

  // Birds heading home.
  ctx.strokeStyle = 'rgba(43,32,64,0.9)';
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  const birds = [[140, 108], [176, 92], [214, 116], [352, 128], [386, 110]];
  birds.forEach(([bx, by], i) => {
    const flap = Math.sin(t * 6 + i * 1.9) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 10, by + flap);
    ctx.stroke();
  });

  // Kite: red diamond on the left, teal on the right, tail bows trailing.
  const kx = 428 + Math.sin(t * 0.8) * 7, ky = 78 + Math.cos(t * 1.1) * 5;
  ctx.strokeStyle = 'rgba(255,244,220,0.75)'; ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(kx, ky + 26);
  ctx.quadraticCurveTo(kx - 60, ky + 120, 330, 330);
  ctx.stroke();
  ctx.fillStyle = m('kite') ? '#17b8a6' : '#e63950';
  ctx.beginPath();
  ctx.moveTo(kx, ky - 30); ctx.lineTo(kx + 22, ky); ctx.lineTo(kx, ky + 34); ctx.lineTo(kx - 22, ky);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(kx, ky - 30); ctx.lineTo(kx + 22, ky); ctx.lineTo(kx, ky);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(43,32,64,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(kx - 22, ky); ctx.lineTo(kx + 22, ky); ctx.moveTo(kx, ky - 30); ctx.lineTo(kx, ky + 34); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const u = (i + 1) / 6;
    const tx = kx + Math.sin(t * 2.4 + i * 1.2) * 9 - u * 16;
    const ty = ky + 34 + u * 62;
    ctx.fillStyle = ['#ffd166', '#ff8fa3', '#8ecae6'][i % 3];
    ctx.beginPath();
    ctx.moveTo(tx, ty); ctx.lineTo(tx - 8, ty - 5); ctx.lineTo(tx - 8, ty + 5);
    ctx.moveTo(tx, ty); ctx.lineTo(tx + 8, ty - 5); ctx.lineTo(tx + 8, ty + 5);
    ctx.closePath(); ctx.fill();
  }

  // City skyline with lit windows and the clock tower.
  const rng = layerRng(23, 'skyline');
  ctx.fillStyle = '#46315e';
  let bx = -6;
  while (bx < 470) {
    const bw = range(rng, 34, 62), bh = range(rng, 58, 128);
    ctx.fillRect(bx, 300 - bh, bw, bh);
    ctx.fillStyle = '#ffd98a';
    for (let wy = 300 - bh + 10; wy < 288; wy += 15) {
      for (let wx2 = bx + 7; wx2 < bx + bw - 8; wx2 += 14) {
        if (rng() > 0.45) ctx.fillRect(wx2, wy, 6, 8);
      }
    }
    ctx.fillStyle = '#46315e';
    bx += bw + range(rng, 2, 10);
  }
  // Clock tower at the right edge; its hands are a difference.
  ctx.fillStyle = '#38264e';
  ctx.fillRect(486, 128, 44, 172);
  ctx.beginPath(); ctx.moveTo(480, 128); ctx.lineTo(508, 88); ctx.lineTo(536, 128); ctx.closePath(); ctx.fill();
  ctx.fillRect(506, 74, 4, 16);
  glow(ctx, 508, 118, 30, '#ffe9b0', 0.45);
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath(); ctx.arc(508, 118, 17, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#38264e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const hourA = (m('clock') ? 9.15 : 6.05) / 12 * TAU - Math.PI / 2;
  const minA = (m('clock') ? 3 : 1) / 60 * TAU - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(508, 118); ctx.lineTo(508 + Math.cos(hourA) * 9, 118 + Math.sin(hourA) * 9);
  ctx.moveTo(508, 118); ctx.lineTo(508 + Math.cos(minA) * 13, 118 + Math.sin(minA) * 13);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  for (const wy of [168, 196, 224, 252]) ctx.fillRect(501, wy, 13, 16);

  // Lawns, a curving path and the pond in the foreground.
  const lawn = ctx.createLinearGradient(0, 292, 0, PIC_H);
  lawn.addColorStop(0, '#3f6b46');
  lawn.addColorStop(1, '#24402e');
  ctx.fillStyle = lawn;
  ctx.fillRect(0, 292, PIC_W, PIC_H - 292);
  ctx.fillStyle = '#c9a87c';
  ctx.beginPath();
  ctx.moveTo(0, 420); ctx.quadraticCurveTo(190, 336, 330, 318);
  ctx.quadraticCurveTo(460, 304, 560, 312); ctx.lineTo(560, 344);
  ctx.quadraticCurveTo(430, 334, 320, 348);
  ctx.quadraticCurveTo(180, 366, 60, 420);
  ctx.closePath(); ctx.fill();
  // Pond.
  const pond = ctx.createLinearGradient(0, 338, 0, 412);
  pond.addColorStop(0, '#7a5a8e');
  pond.addColorStop(0.4, '#4a5a9e');
  pond.addColorStop(1, '#2e3a6e');
  ctx.fillStyle = pond;
  ctx.beginPath(); ctx.ellipse(392, 376, 148, 38, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const ry = 352 + i * 8, rw = 26 + i * 9 + Math.sin(t * 2 + i * 1.7) * 7;
    ctx.beginPath(); ctx.moveTo(392 - rw, ry); ctx.lineTo(392 + rw, ry); ctx.stroke();
  }

  // Ducks on the pond; the middle one is a difference.
  const duck = (x, y, flip) => {
    const bob = Math.sin(t * 2.2 + x) * 1.6;
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.ellipse(x, y + bob, 17, 10, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + flip * 14, y - 9 + bob, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f77f00';
    ctx.beginPath();
    ctx.moveTo(x + flip * 20, y - 10 + bob);
    ctx.lineTo(x + flip * 30, y - 7 + bob);
    ctx.lineTo(x + flip * 20, y - 5 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b2438';
    ctx.beginPath(); ctx.arc(x + flip * 16, y - 11 + bob, 1.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8d2bc';
    ctx.beginPath(); ctx.ellipse(x - flip * 3, y - 2 + bob, 10, 5.5, flip * -0.25, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, y + 9 + bob, 22, 4.5, 0, 0, Math.PI); ctx.stroke();
  };
  duck(292, 368, 1);
  if (!m('duck')) duck(332, 354, -1);
  duck(438, 382, -1);
  duck(486, 360, 1);

  // Flower bed: pink on the left, violet on the right.
  const frng = layerRng(23, 'flowers');
  ctx.fillStyle = '#4a3428';
  ctx.beginPath(); ctx.ellipse(176, 380, 86, 24, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 64; i++) {
    const a = frng() * TAU, d = Math.sqrt(frng());
    const fx = 176 + Math.cos(a) * d * 80, fy = 378 + Math.sin(a) * d * 19;
    ctx.strokeStyle = '#2e5c40'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(fx, fy + 6); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = m('flowers')
      ? pick(frng, ['#b388ff', '#9575cd', '#d1c4e9'])
      : pick(frng, ['#ff8fa3', '#ffb3c1', '#ff5d8f']);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * TAU;
      ctx.beginPath(); ctx.arc(fx + Math.cos(pa) * 3.2, fy + Math.sin(pa) * 3.2, 2.9, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(fx, fy, 2, 0, TAU); ctx.fill();
  }

  // Fountain at the centre, arcs of water in sync on both pictures.
  const fx = 262, fy = 322;
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath(); ctx.ellipse(fx, fy, 66, 15, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a7bb8';
  ctx.beginPath(); ctx.ellipse(fx, fy - 3, 58, 11, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a8b4c8';
  ctx.fillRect(fx - 6, fy - 52, 12, 50);
  ctx.beginPath(); ctx.ellipse(fx, fy - 52, 30, 8, 0, 0, TAU); ctx.fill();
  ctx.fillRect(fx - 3, fy - 76, 6, 24);
  ctx.beginPath(); ctx.arc(fx, fy - 80, 6, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(190,225,255,0.85)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const reach = 34 + i * 11, lift = 30 + i * 7 + Math.sin(t * 3 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(fx, fy - 80);
      ctx.quadraticCurveTo(fx + dir * reach * 0.55, fy - 80 - lift, fx + dir * reach, fy - 54);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fx + dir * 26, fy - 54);
      ctx.quadraticCurveTo(fx + dir * (reach + 16), fy - 72, fx + dir * (reach + 24), fy - 6);
      ctx.stroke();
    }
  }
  glow(ctx, fx, fy - 84, 30, '#bfe3ff', 0.35);

  // Trees and lamps; the left lamp is the one that goes dark.
  tree(ctx, 66, 330, 210, 23);
  tree(ctx, 150, 322, 140, 24, '#24402e', '#35634a');
  tree(ctx, 452, 318, 120, 25, '#24402e', '#35634a');
  lampPost(ctx, 96, 330, 118, !m('lamp'), t);   // head at y = 206
  lampPost(ctx, 372, 324, 104, true, t);
  lampPost(ctx, 524, 330, 112, true, t);

  // Benches with sitters, the kite flyer, and the jogger whose shirt
  // changes colour between the pictures.
  const bench = (x, y) => {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(x - 34, y - 16, 68, 6);
    ctx.fillRect(x - 34, y - 30, 68, 5);
    ctx.fillStyle = '#3a2a20';
    ctx.fillRect(x - 30, y - 10, 6, 12);
    ctx.fillRect(x + 24, y - 10, 6, 12);
  };
  bench(150, 344);
  person(ctx, 138, 336, 66, { shirt: '#4361ee' });
  person(ctx, 166, 336, 62, { shirt: '#ff8fa3', hijab: '#f4f1de', skirt: true });
  person(ctx, 330, 348, 88, { shirt: '#2a9d8f', stride: 0.06 }); // kite flyer
  person(ctx, 472, 348, 92, { shirt: m('jogger') ? '#17b8a6' : '#ff5964', stride: 0.22 + Math.sin(t * 7) * 0.05 });
  person(ctx, 64, 404, 90, { shirt: '#7b2cbf', hijab: '#ffd166', skirt: true });
  person(ctx, 108, 406, 58, { shirt: '#ffd166', stride: 0.12 });

  // Grass tufts in the foreground.
  const grng = layerRng(23, 'grass');
  ctx.strokeStyle = '#35634a'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 70; i++) {
    const gx = grng() * PIC_W, gy = range(grng, 356, 418);
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
    ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 9);
    ctx.stroke();
  }

  fireflies(ctx, 23, t, { x: 40, y: 210, w: 480, h: 110 });
  if (m('firefly') && wander) wanderingFirefly(ctx, wander, t);
}

// ---------------------------------------------------------------- level 3
function paintPelabuhanFajar(ctx, m, t, wander) {
  sky(ctx, [[0, '#2b3a67'], [0.34, '#7a5a8e'], [0.55, '#e56b6f'], [0.72, '#f7a65a'], [1, '#ffd98a']]);
  stars(ctx, 37, 26, 80, t);

  // Sun just clearing the horizon, behind the headland.
  glow(ctx, 300, 252, 170, '#ffcf87', 0.8);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(300, 252, 40, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#5a4470';
  ctx.beginPath();
  ctx.moveTo(0, 252);
  ctx.quadraticCurveTo(70, 196, 150, 232);
  ctx.quadraticCurveTo(210, 256, 262, 252);
  ctx.lineTo(0, 252);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(560, 252);
  ctx.quadraticCurveTo(500, 214, 446, 240);
  ctx.quadraticCurveTo(420, 252, 398, 252);
  ctx.lineTo(560, 252);
  ctx.closePath(); ctx.fill();

  // Seagulls; one of the flock is a difference.
  const gull = (x, y, s, phase) => {
    const flap = Math.sin(t * 5 + phase) * 5 * s;
    ctx.strokeStyle = 'rgba(255,250,240,0.95)';
    ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y + flap);
    ctx.quadraticCurveTo(x - 5 * s, y - 6 * s, x, y);
    ctx.quadraticCurveTo(x + 5 * s, y - 6 * s, x + 15 * s, y + flap);
    ctx.stroke();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.ellipse(x, y + 1, 6 * s, 3.4 * s, 0, 0, TAU); ctx.fill();
  };
  gull(96, 92, 1, 0.4);
  gull(150, 66, 0.8, 1.7);
  gull(238, 104, 0.9, 3.1);
  if (!m('gull')) gull(330, 84, 1.05, 2.2);
  gull(392, 62, 0.75, 4.4);
  gull(452, 116, 0.85, 5.3);

  // Sea with dawn shimmer and the sun path; the path breaks on the right.
  const sea = ctx.createLinearGradient(0, 252, 0, 352);
  sea.addColorStop(0, '#c96f5a');
  sea.addColorStop(0.35, '#7a5a8e');
  sea.addColorStop(1, '#33477e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 252, PIC_W, 100);
  const srng = layerRng(37, 'sea');
  ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const sy = range(srng, 258, 346);
    const sx = srng() * PIC_W;
    const len = range(srng, 12, 42) * (0.4 + (sy - 252) / 100);
    ctx.strokeStyle = `rgba(255,214,160,${range(srng, 0.12, 0.4).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy); ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const py = 262 + i * 10;
    const wob = Math.sin(t * 2.4 + i * 1.9) * 6;
    const half = 16 + i * 7;
    ctx.strokeStyle = 'rgba(255,227,163,0.85)';
    ctx.lineWidth = 3.4;
    if (m('sunpath') && i >= 3 && i <= 5) {
      // The broken stretch: two short dashes pushed apart.
      ctx.beginPath(); ctx.moveTo(300 - half - 26 + wob, py); ctx.lineTo(300 - half + 6 + wob, py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(300 + half - 6 + wob, py); ctx.lineTo(300 + half + 26 + wob, py); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(300 - half + wob, py); ctx.lineTo(300 + half + wob, py); ctx.stroke();
    }
  }

  // The fishing boat: striped sail, painted hull with its name.
  const bob = Math.sin(t * 1.3) * 2.4;
  ctx.save();
  ctx.translate(0, bob);
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(150, 262); ctx.lineTo(150, 106); ctx.stroke(); // mast
  ctx.beginPath(); ctx.moveTo(150, 118); ctx.lineTo(228, 238); ctx.stroke(); // boom
  // Sail with horizontal stripes; the stripe colour is a difference.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(156, 112); ctx.lineTo(156, 236); ctx.lineTo(224, 236);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#fdf3d0';
  ctx.fillRect(150, 106, 84, 136);
  ctx.fillStyle = m('sail') ? '#17b8a6' : '#e63950';
  for (let i = 0; i < 4; i++) ctx.fillRect(150, 128 + i * 30, 84, 14);
  ctx.restore();
  ctx.strokeStyle = 'rgba(74,44,26,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(156, 112); ctx.lineTo(156, 236); ctx.lineTo(224, 236);
  ctx.closePath(); ctx.stroke();
  // Small jib on the other side of the mast.
  ctx.fillStyle = '#f4e3c0';
  ctx.beginPath();
  ctx.moveTo(144, 120); ctx.lineTo(144, 234); ctx.lineTo(96, 234);
  ctx.closePath(); ctx.fill();
  // Hull.
  ctx.fillStyle = '#1d6e8f';
  ctx.beginPath();
  ctx.moveTo(66, 240); ctx.lineTo(238, 240);
  ctx.quadraticCurveTo(226, 276, 188, 284);
  ctx.lineTo(112, 284);
  ctx.quadraticCurveTo(78, 274, 66, 240);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(66, 240, 172, 8);
  ctx.fillStyle = '#fdf3d0';
  ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(m('boatname') ? 'BINTANG' : 'FAJAR', 150, 264);
  // Lantern at the stern and a fisherman silhouette.
  glow(ctx, 82, 226, 30, '#ffd98a', 0.6);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(82, 226, 6, 0, TAU); ctx.fill();
  person(ctx, 206, 242, 56, { shirt: '#e9c46a', hat: '#8a5a3b' });
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(152, 290 + bob * 0.4, 96, 7, 0, 0, Math.PI); ctx.stroke();

  // A second, smaller boat far off.
  ctx.fillStyle = '#46315e';
  ctx.beginPath();
  ctx.moveTo(352, 258); ctx.lineTo(402, 258); ctx.lineTo(392, 270); ctx.lineTo(362, 270);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(377, 256); ctx.lineTo(377, 216); ctx.lineTo(398, 256);
  ctx.closePath(); ctx.fill();

  // Lighthouse on the rocks; its beacon is a difference.
  ctx.fillStyle = '#3a3350';
  ctx.beginPath();
  ctx.moveTo(448, 300); ctx.quadraticCurveTo(492, 262, 536, 300);
  ctx.lineTo(544, 330); ctx.lineTo(440, 330);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e63950' : '#fdf3d0';
    const ly = 118 + i * 30, lw = 21 + i * 2.4;
    ctx.beginPath();
    ctx.moveTo(492 - lw, ly + 30); ctx.lineTo(492 - lw + 2.4, ly);
    ctx.lineTo(492 + lw - 2.4, ly); ctx.lineTo(492 + lw, ly + 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2b2438';
  ctx.fillRect(492 - 8, 238, 16, 26);
  ctx.fillRect(474, 108, 36, 10);
  if (!m('beacon')) {
    glow(ctx, 492, 96, 58, '#ffe9b0', 0.8);
    const sweep = Math.sin(t * 0.55) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.moveTo(492, 96);
    ctx.lineTo(492 - 190, 96 - 46 + sweep * 60);
    ctx.lineTo(492 - 190, 96 + 20 + sweep * 60);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(492, 96, 10, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#574f6e';
    ctx.beginPath(); ctx.arc(492, 96, 10, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#2b2438';
  ctx.beginPath(); ctx.moveTo(472, 88); ctx.lineTo(492, 68); ctx.lineTo(512, 88); ctx.closePath(); ctx.fill();

  // Bunting from the boat's mast to a harbour pole; the middle flag
  // changes colour between the pictures.
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(386, 348); ctx.lineTo(386, 118); ctx.stroke();
  const flagColours = ['#ff5964', '#ffd166', '#6bf178', '#35a7ff', '#c86bfa', '#ff9f43', '#ff8fa3'];
  ctx.strokeStyle = 'rgba(43,36,56,0.85)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const x = 150 + (386 - 150) * u;
    const y = 112 + (122 - 112) * u + Math.sin(u * Math.PI) * 34;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7;
    const x = 150 + (386 - 150) * u;
    const y = 112 + 10 * u + Math.sin(u * Math.PI) * 34;
    const sway = Math.sin(t * 2.6 + i * 1.3) * 3;
    ctx.fillStyle = i === 3 && m('flag') ? '#17b8a6' : flagColours[i];
    ctx.beginPath();
    ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y);
    ctx.lineTo(x + sway, y + 24);
    ctx.closePath(); ctx.fill();
  }

  // The dock: planks, posts, and everything the morning catch brings.
  ctx.fillStyle = '#6b4a30';
  ctx.fillRect(0, 348, PIC_W, PIC_H - 348);
  ctx.strokeStyle = 'rgba(43,28,18,0.55)'; ctx.lineWidth = 2;
  for (let y = 362; y < PIC_H; y += 15) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PIC_W, y); ctx.stroke();
  }
  for (let x = 26; x < PIC_W; x += 74) {
    ctx.beginPath(); ctx.moveTo(x, 348); ctx.lineTo(x - 8, PIC_H); ctx.stroke();
  }
  ctx.fillStyle = '#4a2c1a';
  for (const px of [40, 210, 386, 524]) ctx.fillRect(px, 336, 12, 26);

  // Fish crates; one crate of the stack is a difference.
  const crate = (x, y) => {
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(x - 30, y - 17, 60, 34);
    ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 2.4;
    ctx.strokeRect(x - 30, y - 17, 60, 34);
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 6); ctx.lineTo(x + 30, y - 6);
    ctx.moveTo(x - 30, y + 6); ctx.lineTo(x + 30, y + 6);
    ctx.stroke();
    ctx.fillStyle = '#b8c8d8'; // silvery fish on top
    for (const ox of [-16, 0, 16]) {
      ctx.beginPath(); ctx.ellipse(x + ox, y - 19, 11, 4.4, 0.2, 0, TAU); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + ox + 10, y - 19); ctx.lineTo(x + ox + 17, y - 24); ctx.lineTo(x + ox + 17, y - 14);
      ctx.closePath(); ctx.fill();
    }
  };
  crate(362, 356);
  crate(424, 356);
  if (!m('crates')) crate(393, 322);

  // Bucket of fish; its colour is a difference.
  ctx.fillStyle = m('bucket') ? '#17b8a6' : '#e63950';
  ctx.beginPath();
  ctx.moveTo(62, 332); ctx.lineTo(106, 332); ctx.lineTo(99, 368); ctx.lineTo(69, 368);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(43,36,56,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(84, 332, 22, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#b8c8d8';
  ctx.beginPath(); ctx.ellipse(84, 330, 17, 6, 0, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(98, 330); ctx.lineTo(110, 320); ctx.lineTo(108, 334);
  ctx.closePath(); ctx.fill();

  // Drying net on a rack; the net itself is a difference.
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(414, 348); ctx.lineTo(414, 214);
  ctx.moveTo(492, 348); ctx.lineTo(492, 214);
  ctx.moveTo(406, 220); ctx.lineTo(500, 220);
  ctx.stroke();
  if (!m('net')) {
    ctx.strokeStyle = 'rgba(230,238,220,0.75)'; ctx.lineWidth = 1.4;
    for (let i = 0; i <= 6; i++) {
      const x = 418 + i * 11.6;
      ctx.beginPath(); ctx.moveTo(x, 222); ctx.quadraticCurveTo(x + Math.sin(t * 1.6 + i) * 2, 256, x, 288); ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const y = 226 + i * 13;
      ctx.beginPath(); ctx.moveTo(416, y); ctx.quadraticCurveTo(453, y + 7, 490, y); ctx.stroke();
    }
    ctx.fillStyle = '#e9c46a';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(424 + i * 11.6, 292, 3.6, 0, TAU); ctx.fill();
    }
  }

  // People on the dock and a cat watching the bucket.
  person(ctx, 168, 408, 92, { shirt: '#4361ee', hat: '#e9c46a', stride: 0.08 });
  person(ctx, 286, 410, 86, { shirt: '#e63950', hijab: '#f4f1de', skirt: true });
  person(ctx, 322, 412, 56, { shirt: '#ffd166', stride: 0.12 });
  ctx.fillStyle = '#2e2438';
  ctx.beginPath(); ctx.ellipse(128, 396, 15, 8, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(141, 388, 7.5, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(136, 383); ctx.lineTo(137, 375); ctx.lineTo(141, 382);
  ctx.moveTo(143, 382); ctx.lineTo(147, 375); ctx.lineTo(149, 383);
  ctx.closePath(); ctx.fill();

  // The wandering lantern drifting on the water (right picture only).
  if (m('lantern') && wander) {
    const lx = wander.x, ly = wander.y + Math.sin(t * 1.8) * 2;
    glow(ctx, lx, ly, 34, '#ffd98a', 0.75);
    ctx.fillStyle = '#5a3a2a';
    ctx.beginPath(); ctx.ellipse(lx, ly + 9, 17, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb26b';
    ctx.beginPath(); ctx.ellipse(lx, ly, 9, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.ellipse(lx, ly + 1, 4.6, 7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(lx, ly + 15, 24, 4.6, 0, 0, Math.PI); ctx.stroke();
  }
}

const PAINTERS = {
  'pasar-malam': paintPasarMalam,
  'taman-senja': paintTamanSenja,
  'pelabuhan-fajar': paintPelabuhanFajar,
};

// Paint one picture of a level into the current transform (the caller
// translates to the picture's corner and clips to PIC_W x PIC_H).
export function paintScene(ctx, level, variant, t, wander) {
  const mutated = variant === 'right';
  PAINTERS[level.id](ctx, () => mutated, t, wander);
}
