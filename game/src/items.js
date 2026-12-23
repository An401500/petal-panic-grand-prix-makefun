// Item boxes and what falls out of them. Comeback-flavoured: the further
// back you are, the spicier the draw — leaders mostly get a bubble.

import { BOOST } from './config.js';

export function rollItem(rank, rand = Math.random) {
  const r = rand();
  if (rank <= 2) return r < 0.45 ? 'bubble' : r < 0.8 ? 'acorn' : 'chili';
  if (rank <= 5) return r < 0.4 ? 'chili' : r < 0.7 ? 'acorn' : 'bubble';
  return r < 0.45 ? 'triple' : r < 0.8 ? 'chili' : 'acorn';
}

export function giveItem(kart, rank) {
  if (kart.item) return false;
  kart.item = rollItem(rank);
  kart.itemCount = kart.item === 'triple' ? 3 : 1;
  kart.itemFlash = 1.6;
  return true;
}

// Returns a short event string for sound / banner, or null.
export function useItem(kart, projectiles) {
  if (!kart.item || kart.spin > 0) return null;
  const item = kart.item;
  if (item === 'chili' || item === 'triple') {
    kart.boost = Math.max(kart.boost, BOOST.chiliTime);
    kart.itemCount--;
    if (kart.itemCount <= 0) kart.item = null;
    return 'boost';
  }
  if (item === 'bubble') {
    kart.shield = 9;
    kart.item = null;
    return 'shield';
  }
  if (item === 'acorn') {
    projectiles.push({
      x: kart.x + Math.cos(kart.angle) * 30,
      y: kart.y + Math.sin(kart.angle) * 30,
      vx: Math.cos(kart.angle) * 560 + kart.vx * 0.4,
      vy: Math.sin(kart.angle) * 560 + kart.vy * 0.4,
      owner: kart.i, life: 2.6, spin: 0,
    });
    kart.item = null;
    return 'throw';
  }
  return null;
}

export function updateProjectiles(projectiles, karts, dt, onHit) {
  for (const p of projectiles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.spin += dt * 14;
    for (const k of karts) {
      if (k.i === p.owner || k.spin > 0 || p.life <= 0) continue;
      if ((k.x - p.x) ** 2 + (k.y - p.y) ** 2 < 30 ** 2) {
        p.life = 0;
        if (k.shield > 0) { k.shield = 0; onHit(k, 'shield-pop'); }
        else { k.spin = 1.25; k.boost = 0; onHit(k, 'spin'); }
      }
    }
  }
  return projectiles.filter((p) => p.life > 0);
}
