// All sound is synthesised with WebAudio: soft metallophone-style plucks
// for feedback and a slow pentatonic loop underneath, so the game ships
// no audio files and makes no network requests. Everything is created
// lazily on the first user gesture, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let step = 0;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return true;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() { return muted; }

// One plucked note: a sine fundamental plus a quieter, faster-decaying
// octave partial, which reads as a small bronze key being struck.
function pluck(freq, { at = 0, gain = 0.16, decay = 1.4 } = {}) {
  if (!ensure()) return;
  const t = ctx.currentTime + at;
  for (const [mult, g, d] of [[1, gain, decay], [2.01, gain * 0.35, decay * 0.45], [3.9, gain * 0.1, decay * 0.2]]) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(g, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(env).connect(master);
    osc.start(t); osc.stop(t + d + 0.05);
  }
}

// Slendro-ish pentatonic ladder around A4; feedback climbs it as the
// combo streak grows, so a hot streak literally sounds higher.
const LADDER = [440, 494, 587, 659, 784, 880, 988, 1175];

export const sfx = {
  found(streak = 1) {
    const base = LADDER[Math.min(streak - 1, LADDER.length - 2)];
    pluck(base, { gain: 0.2, decay: 1.6 });
    pluck(base * 1.5, { at: 0.07, gain: 0.12, decay: 1.2 });
  },
  wrong() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(196, t);
    osc.frequency.exponentialRampToValueAtTime(130, t + 0.22);
    env.gain.setValueAtTime(0.14, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    osc.connect(env).connect(master);
    osc.start(t); osc.stop(t + 0.3);
  },
  hint() { pluck(1319, { gain: 0.1, decay: 2 }); pluck(1976, { at: 0.12, gain: 0.06, decay: 1.6 }); },
  click() { pluck(880, { gain: 0.06, decay: 0.5 }); },
  win() { [0, 2, 4, 5, 7].forEach((n, i) => pluck(LADDER[n], { at: i * 0.13, gain: 0.18, decay: 2.2 })); },
  lose() { [4, 3, 2, 0].forEach((n, i) => pluck(LADDER[n] / 2, { at: i * 0.18, gain: 0.14, decay: 1.8 })); },
};

// The background loop: a sparse two-voice pattern. A low gong-like note
// opens each 8-step cycle and a higher voice answers on off-steps, with
// rests left in so it stays a backdrop rather than a jingle.
const LOW = [220, 0, 262, 0, 196, 0, 262, 0];
const HIGH = [0, 659, 0, 587, 0, 784, 659, 0];

export function startMusic() {
  if (!ensure() || musicTimer) return;
  const tick = () => {
    const i = step % 8;
    if (LOW[i]) pluck(LOW[i], { gain: 0.07, decay: 3.2 });
    if (HIGH[i]) pluck(HIGH[i], { gain: 0.045, decay: 2.4 });
    step++;
  };
  tick();
  musicTimer = setInterval(tick, 620);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
