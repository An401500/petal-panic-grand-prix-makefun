// The circuit: a closed Catmull-Rom loop through a spring garden.
// Samples carry position, heading and cumulative length; everything that
// needs "where am I on the lap" (progress, AI lines, minimap) reads them.

const CONTROL = [
  [0, -980], [520, -900], [880, -560], [760, -140], [1020, 240],
  [820, 640], [360, 560], [120, 900], [-380, 980], [-760, 620],
  [-560, 220], [-920, -60], [-840, -520], [-420, -820],
];

export const TRACK_HALF = 92; // half the tarmac width, px

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < 40; s++) pts.push(catmull(p0, p1, p2, p3, s / 40));
  }
  const samples = pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    return { x, y, angle: Math.atan2(ny - py, nx - px), len: 0 };
  });
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    b.len = total;
  }
  return { samples, total };
}

// Nearest sample near a hint index (karts move a few samples per frame).
export function nearestOnTrack(track, x, y, hint) {
  const s = track.samples, n = s.length;
  let best = hint, bestD = Infinity;
  for (let k = -26; k <= 26; k++) {
    const i = ((hint + k) % n + n) % n;
    const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function pointAt(track, index, lateral = 0) {
  const i = Math.round(index);
  const s = track.samples[((i % track.samples.length) + track.samples.length) % track.samples.length];
  return {
    x: s.x + Math.cos(s.angle + Math.PI / 2) * lateral,
    y: s.y + Math.sin(s.angle + Math.PI / 2) * lateral,
    angle: s.angle,
  };
}

// Item boxes in three rows, boost pads on the two fast exits, and a dirt
// cut across the west hairpin that only pays off with a boost in hand.
export function buildProps(track) {
  const boxes = [];
  for (const frac of [0.16, 0.47, 0.78]) {
    const idx = Math.floor(track.samples.length * frac);
    for (const lat of [-52, 0, 52]) {
      const p = pointAt(track, idx, lat);
      boxes.push({ x: p.x, y: p.y, taken: 0, spin: Math.random() * 6 });
    }
  }
  const pads = [];
  for (const frac of [0.30, 0.62, 0.93]) {
    const idx = Math.floor(track.samples.length * frac);
    const p = pointAt(track, idx, 0);
    pads.push({ x: p.x, y: p.y, angle: p.angle });
  }
  return { boxes, pads };
}

// Scenery scattered once, kept off the tarmac: tulips, trees, pond, rocks.
export function buildScenery(track, rand) {
  const items = [];
  let guard = 0;
  while (items.length < 340 && guard++ < 6000) {
    const x = (rand() - 0.5) * 2900, y = (rand() - 0.5) * 2900;
    let clear = true;
    for (let i = 0; i < track.samples.length; i += 6) {
      const s = track.samples[i];
      if ((s.x - x) ** 2 + (s.y - y) ** 2 < (TRACK_HALF + 46) ** 2) { clear = false; break; }
    }
    if (!clear) continue;
    const r = rand();
    items.push({
      x, y,
      kind: r < 0.55 ? 'tulip' : r < 0.78 ? 'tree' : r < 0.9 ? 'bush' : 'rock',
      hue: ['#e63b4e', '#ffd23e', '#ef7fb1', '#ffffff', '#7b4fd0'][Math.floor(rand() * 5)],
      size: 0.75 + rand() * 0.7,
      sway: rand() * 6.28,
    });
  }
  return items;
}
