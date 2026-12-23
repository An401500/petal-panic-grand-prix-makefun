// Kart physics and the seven rival drivers.
// Arcade model: velocity split into forward / sideways, grip kills the
// sideways part — hold drift and the grip drops, the tail steps out,
// and releasing with a full charge fires a boost.

import { KART, BOOST, ROSTER, LAPS } from './config.js';
import { nearestOnTrack, pointAt, TRACK_HALF } from './track.js';

export function makeKart(track, i) {
  // staggered grid just behind the start line (sample 0)
  const row = Math.floor(i / 2), col = i % 2;
  const idx = track.samples.length - 14 - row * 9;
  const p = pointAt(track, idx, col === 0 ? -38 : 38);
  return {
    i, name: ROSTER[i].name, body: ROSTER[i].body, trim: ROSTER[i].trim,
    scarf: ROSTER[i].scarf, skill: ROSTER[i].skill, isPlayer: i === 0,
    x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0,
    sample: idx, progress: -14 - row * 9, lap: 1, finished: 0, finishTime: 0,
    boost: 0, spin: 0, shield: 0, item: null, itemCount: 0,
    drifting: 0, driftCharge: 0, driftDir: 0, offTrack: false,
    aiOffset: (Math.random() - 0.5) * 90, aiWander: Math.random() * 6.28,
    aiItemTimer: 2 + Math.random() * 5, rank: i + 1, wobble: Math.random() * 6.28,
  };
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function driveKart(kart, input, dt) {
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.vx *= Math.exp(-2.4 * dt); kart.vy *= Math.exp(-2.4 * dt);
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    return;
  }
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let fwd = kart.vx * fx + kart.vy * fy;
  let side = -kart.vx * fy + kart.vy * fx;
  const speed = Math.abs(fwd);

  // steering: none at a standstill, full lock once rolling
  const authority = Math.min(1, speed / 90) * (fwd < 0 ? -1 : 1);
  const wantDrift = input.drift && speed > 150 && input.steer !== 0;
  if (wantDrift && !kart.drifting) { kart.drifting = 1; kart.driftDir = Math.sign(input.steer); kart.driftCharge = 0; }
  if (kart.drifting) {
    if (!input.drift || speed < 110) {
      if (kart.driftCharge > 0.55) kart.boost = Math.max(kart.boost, BOOST.driftTime);
      kart.drifting = 0; kart.driftCharge = 0;
    } else {
      kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);
      kart.angle += (kart.driftDir * 1.55 + input.steer * 0.85) * dt * Math.min(1, speed / 160);
    }
  }
  if (!kart.drifting) kart.angle += input.steer * KART.steer * authority * dt * (1 - Math.min(0.35, speed / 1400));

  const boosting = kart.boost > 0;
  if (boosting) kart.boost -= dt;
  const top = boosting ? BOOST.topSpeed : (kart.offTrack ? KART.grassTop : KART.topSpeed) * (kart.isPlayer ? 1 : kart.skill);
  if (input.throttle > 0) fwd += (boosting ? BOOST.accel : KART.accel) * input.throttle * dt;
  if (input.throttle < 0) fwd += (fwd > 12 ? -KART.brake : -KART.accel * 0.55) * dt;
  if (boosting && fwd < BOOST.topSpeed) fwd += BOOST.accel * 0.7 * dt;
  fwd -= fwd * KART.drag * dt * (input.throttle === 0 ? 1.6 : 0.35);
  if (fwd > top) fwd = Math.max(top, fwd - 260 * dt);
  fwd = Math.max(-KART.reverseMax, fwd);

  side *= Math.exp(-(kart.drifting ? KART.driftGrip : KART.grip) * dt);
  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * fwd - nfy * side;
  kart.vy = nfy * fwd + nfx * side;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = fwd;
}

// Rival brains: chase a point up the racing line, brake for curvature,
// wander a little so no two laps look alike, rubber-band gently.
export function aiInput(kart, track, playerProgress, dt) {
  kart.aiWander += dt * 0.35;
  const look = 16 + Math.abs(kart.speed || 0) * 0.055;
  const ahead = pointAt(track, kart.sample + look, kart.aiOffset + Math.sin(kart.aiWander) * 26);
  const want = Math.atan2(ahead.y - kart.y, ahead.x - kart.x);
  const err = wrapAngle(want - kart.angle);
  const curve = Math.abs(wrapAngle(track.samples[(kart.sample + 30) % track.samples.length].angle -
    track.samples[kart.sample].angle));
  let throttle = 1;
  if (curve > 0.85 && Math.abs(kart.speed || 0) > 215) throttle = 0.15;
  if (Math.abs(err) > 1.15) throttle = -0.4;
  // gentle catch-up / ease-off so the pack stays a race, not a parade
  const gap = playerProgress - kart.progress;
  kart.rubber = Math.max(0.94, Math.min(1.07, 1 + gap * 0.000012));
  return {
    steer: Math.max(-1, Math.min(1, err * 2.1)),
    throttle,
    drift: curve > 0.62 && Math.abs(kart.speed || 0) > 235 && Math.abs(err) > 0.12,
  };
}

export function updateProgress(kart, track) {
  const near = nearestOnTrack(track, kart.x, kart.y, kart.sample);
  const n = track.samples.length;
  let delta = near.index - kart.sample;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  kart.sample = near.index;
  kart.progress += delta;
  kart.offTrack = near.dist > TRACK_HALF - 6;
  const lapNow = Math.floor(kart.progress / n) + 1;
  if (lapNow > kart.lap && kart.progress > 0) {
    kart.lap = lapNow;
    kart.justLapped = true;
  }
  if (kart.lap > LAPS && !kart.finished) kart.finished = 1;
}

export function collideKarts(karts) {
  for (let a = 0; a < karts.length; a++) {
    for (let b = a + 1; b < karts.length; b++) {
      const A = karts[a], B = karts[b];
      const dx = B.x - A.x, dy = B.y - A.y;
      const d2 = dx * dx + dy * dy, min = KART.radius * 2;
      if (d2 > min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (min - d) / 2, ux = dx / d, uy = dy / d;
      A.x -= ux * push; A.y -= uy * push;
      B.x += ux * push; B.y += uy * push;
      const rel = (B.vx - A.vx) * ux + (B.vy - A.vy) * uy;
      if (rel < 0) {
        A.vx += ux * rel * 0.55; A.vy += uy * rel * 0.55;
        B.vx -= ux * rel * 0.55; B.vy -= uy * rel * 0.55;
      }
    }
  }
}

export function rankKarts(karts) {
  const order = [...karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
  order.forEach((k, idx) => { k.rank = idx + 1; });
  return order;
}
