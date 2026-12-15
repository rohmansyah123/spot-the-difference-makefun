// Senja di Pasar Malam — level definitions.
//
// Each picture is painted in a 560x420 logical space (see scene.js). A
// difference is a registered spot in that space: the painter checks the
// difference id to decide how the right-hand picture deviates, and the
// click test uses (x, y, r). One difference per level "wanders": its
// centre drifts in a slow circle, so the player must catch a moving
// detail (a firefly, a drifting lantern) instead of a static one.

export const PIC_W = 560;
export const PIC_H = 420;

export const LEVELS = [
  {
    id: 'pasar-malam',
    name: 'Pasar Malam',
    subtitle: 'The night market wakes up',
    time: 150,
    hints: 3,
    diffs: [
      { id: 'moon',    x: 478, y: 60,  r: 38, label: 'the moon changed shape' },
      { id: 'sign',    x: 118, y: 202, r: 44, label: 'the stall sign says something else' },
      { id: 'lantern', x: 302, y: 118, r: 32, label: 'one lantern changed colour' },
      { id: 'cat',     x: 452, y: 236, r: 38, label: 'the cat on the cart vanished' },
      { id: 'firefly', x: 214, y: 272, r: 40, label: 'an extra firefly is wandering', wander: 26 },
    ],
  },
  {
    id: 'taman-senja',
    name: 'Taman Kota Senja',
    subtitle: 'The city park at dusk',
    time: 180,
    hints: 3,
    diffs: [
      { id: 'kite',    x: 428, y: 78,  r: 40, label: 'the kite changed colour' },
      { id: 'clock',   x: 508, y: 118, r: 34, label: 'the tower clock tells another time' },
      { id: 'lamp',    x: 96,  y: 206, r: 36, label: 'one park lamp went dark' },
      { id: 'jogger',  x: 472, y: 302, r: 40, label: 'the jogger changed shirts' },
      { id: 'duck',    x: 332, y: 354, r: 38, label: 'a duck left the pond' },
      { id: 'flowers', x: 176, y: 372, r: 44, label: 'the flower bed changed colour' },
      { id: 'firefly', x: 262, y: 244, r: 40, label: 'an extra firefly is wandering', wander: 30 },
    ],
  },
  {
    id: 'pelabuhan-fajar',
    name: 'Pelabuhan Fajar',
    subtitle: 'The harbour at dawn',
    time: 210,
    hints: 2,
    diffs: [
      { id: 'sail',     x: 150, y: 168, r: 46, label: 'the sail stripes changed colour' },
      { id: 'boatname', x: 150, y: 262, r: 42, label: 'the boat was renamed' },
      { id: 'beacon',   x: 492, y: 96,  r: 38, label: 'the lighthouse beacon went out' },
      { id: 'gull',     x: 330, y: 84,  r: 36, label: 'a seagull flew away' },
      { id: 'flag',     x: 268, y: 140, r: 34, label: 'one bunting flag changed colour' },
      { id: 'crates',   x: 392, y: 330, r: 42, label: 'a fish crate is missing' },
      { id: 'bucket',   x: 84,  y: 348, r: 34, label: 'the bucket changed colour' },
      { id: 'net',      x: 452, y: 252, r: 40, label: 'the drying net vanished' },
      { id: 'sunpath',  x: 300, y: 300, r: 40, label: 'the sun path on the water broke' },
      { id: 'lantern',  x: 228, y: 318, r: 40, label: 'a lantern is drifting on the water', wander: 34 },
    ],
  },
];

// Scoring and penalty tuning, in one place so the HUD copy can quote it.
export const SCORE = {
  find: 100,          // base points per difference, times the combo streak
  wrongPoints: 40,    // points lost for a wrong click
  wrongSeconds: 5,    // seconds lost for a wrong click
  hintPoints: 60,     // points a hint costs
  timeBonusPerSecond: 10,
  hearts: 3,
};
