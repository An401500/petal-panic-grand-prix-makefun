// Petal Panic Grand Prix — race loop: title, countdown, three laps
// against seven rivals, finish board. Items, drift boosts and boost
// pads keep last place one chili away from a comeback.

import { VIEW_W, VIEW_H, LAPS, ITEMS, ORDINAL } from './config.js';
import { buildTrack, buildProps, buildScenery } from './track.js';
import { makeKart, driveKart, aiInput, updateProgress, collideKarts, rankKarts } from './karts.js';
import { giveItem, useItem, updateProjectiles } from './items.js';
import { makeInput } from './input.js';
import { render } from './render.js';
import { ensureAudio, engine, sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = makeInput(canvas);

function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rand = mulberry(Number(params.get('seed') || 7));

const track = buildTrack();
const game = {
  track,
  props: buildProps(track),
  scenery: buildScenery(track, rand),
  karts: [], order: [], projectiles: [],
  cam: { x: 0, y: 0 }, phase: 'title', countdown: 3.2,
  time: 0, banner: null, goFlash: 0, lastCount: 4,
};

function resetRace() {
  game.karts = Array.from({ length: 8 }, (_, i) => makeKart(track, i));
  game.order = rankKarts(game.karts);
  game.projectiles = [];
  game.props = buildProps(track);
  game.time = 0; game.banner = null; game.goFlash = 0;
  const me = game.karts[0];
  game.cam.x = me.x; game.cam.y = me.y;
}
resetRace();

function banner(text, colour) { game.banner = { text, colour, t: 2.1 }; }

function startCountdown() {
  resetRace();
  game.phase = 'countdown';
  game.countdown = 3.2;
  game.lastCount = 4;
  status.textContent = 'Race starting. Three laps, eight karts.';
}

addEventListener('keydown', (e) => {
  ensureAudio();
  if (e.code === 'KeyM') setMuted(!isMuted());
  if (e.code === 'Enter' && (game.phase === 'title' || game.phase === 'finished')) startCountdown();
  if (e.code === 'KeyR' && game.phase === 'racing') startCountdown();
});
canvas.addEventListener('pointerdown', () => {
  ensureAudio();
  if (game.phase === 'title' || game.phase === 'finished') startCountdown();
});

function step(dt) {
  const me = game.karts[0];
  if (game.phase === 'countdown') {
    game.countdown -= dt;
    const n = Math.ceil(game.countdown);
    if (n !== game.lastCount && n >= 0) { game.lastCount = n; sfx.count(n === 0); }
    if (game.countdown <= 0) {
      game.phase = 'racing';
      game.goFlash = 0.9;
      banner('GO! 🌷', '#7ee787');
    }
  }
  if (game.phase !== 'racing') {
    game.cam.x += (me.x - game.cam.x) * Math.min(1, dt * 3);
    game.cam.y += (me.y - game.cam.y) * Math.min(1, dt * 3);
    return;
  }
  game.time += dt;
  if (game.goFlash > 0) game.goFlash -= dt;
  if (game.banner) game.banner.t -= dt;

  const mine = input.poll(VIEW_W, VIEW_H);
  for (const k of game.karts) {
    let controls;
    if (k.isPlayer) {
      controls = mine;
      if (mine.itemPressed) {
        mine.itemPressed = false;
        const ev = useItem(k, game.projectiles);
        if (ev === 'boost') sfx.boost();
        if (ev === 'shield') sfx.shield();
        if (ev === 'throw') sfx.throwIt();
      }
    } else {
      controls = aiInput(k, track, me.progress, dt);
      k.aiItemTimer -= dt;
      if (k.item && k.aiItemTimer <= 0) {
        useItem(k, game.projectiles);
        k.aiItemTimer = 3 + Math.random() * 6;
      }
    }
    if (k.finished) controls = { ...controls, throttle: 0.55 };
    const wasDrifting = k.drifting, charge = k.driftCharge;
    driveKart(k, controls, dt);
    if (k.isPlayer && wasDrifting && !k.drifting && charge > 0.55) sfx.boost();
    if (k.shield > 0) k.shield -= dt;
    if (k.itemFlash > 0) k.itemFlash -= dt;
    updateProgress(k, track);
    if (k.justLapped) {
      k.justLapped = false;
      if (k.isPlayer && k.lap <= LAPS) {
        banner(k.lap === LAPS ? 'FINAL LAP! 🏁' : `LAP ${k.lap}/${LAPS}`, '#ffd23e');
        sfx.lap();
        status.textContent = `Lap ${k.lap} of ${LAPS}, position ${me.rank} of 8.`;
      }
      if (k.lap > LAPS && !k.finishTime) {
        k.finishTime = game.time;
        if (k.isPlayer) {
          game.phase = 'finished';
          sfx.fanfare();
          status.textContent = `Finished ${ORDINAL[me.rank - 1]} of 8.`;
        }
      }
    }
    // item boxes
    for (const box of game.props.boxes) {
      if (box.taken > 0) continue;
      if ((k.x - box.x) ** 2 + (k.y - box.y) ** 2 < 34 ** 2 && giveItem(k, k.rank)) {
        box.taken = 6;
        if (k.isPlayer) {
          sfx.pickup();
          banner(`${ITEMS[k.item].icon} ${ITEMS[k.item].label}!`, '#ffffff');
        }
      }
    }
    // boost pads
    for (const pad of game.props.pads) {
      if ((k.x - pad.x) ** 2 + (k.y - pad.y) ** 2 < 46 ** 2 && k.boost < 0.4) {
        k.boost = Math.max(k.boost, 0.85);
        if (k.isPlayer) sfx.boost();
      }
    }
  }
  for (const box of game.props.boxes) if (box.taken > 0) box.taken -= dt;
  collideKarts(game.karts);
  game.projectiles = updateProjectiles(game.projectiles, game.karts, dt, (k, what) => {
    if (what === 'spin') {
      sfx.spin();
      if (k.isPlayer) banner('BONKED! 🌰', '#ff8a7a');
    } else {
      sfx.pop();
      if (k.isPlayer) banner('BUBBLE POPPED! 🫧', '#aee6ff');
    }
  });
  game.order = rankKarts(game.karts);

  // camera: follow with a little look-ahead along the kart's nose
  const lookX = me.x + Math.cos(me.angle) * 70, lookY = me.y + Math.sin(me.angle) * 70;
  game.cam.x += (lookX - game.cam.x) * Math.min(1, dt * 4.2);
  game.cam.y += (lookY - game.cam.y) * Math.min(1, dt * 4.2);
  engine((me.speed || 0) / 340, me.boost > 0);
}

// Deterministic poses for the entry screenshots (?shot=grid|race|finish).
function poseShot() {
  if (shot === 'grid') {
    game.phase = 'countdown'; game.countdown = 2.4;
    game.cam.x = game.karts[0].x + 60; game.cam.y = game.karts[0].y - 30;
  } else if (shot === 'race') {
    game.phase = 'racing'; game.time = 74.3;
    const idx = Math.floor(track.samples.length * 0.47);
    game.karts.forEach((k, i) => {
      const s = track.samples[(idx - i * 7 + track.samples.length) % track.samples.length];
      const lat = [-46, 30, -8, 52, -58, 12, -30, 44][i];
      k.x = s.x + Math.cos(s.angle + Math.PI / 2) * lat;
      k.y = s.y + Math.sin(s.angle + Math.PI / 2) * lat;
      k.angle = s.angle; k.speed = 290 - i * 9;
      k.sample = (idx - i * 7 + track.samples.length) % track.samples.length;
      k.progress = track.samples.length + idx - i * 7;
      k.lap = 2;
    });
    const me = game.karts[0];
    me.item = 'chili'; me.itemCount = 1; me.boost = 0.8; me.shield = 5;
    game.karts[2].item = 'acorn'; game.karts[2].itemCount = 1;
    game.projectiles = [{ x: me.x + Math.cos(me.angle) * 150, y: me.y + Math.sin(me.angle) * 150, vx: 0, vy: 0, owner: 2, life: 2, spin: 0.6 }];
    game.order = rankKarts(game.karts);
    banner('LAP 2/3', '#ffd23e');
    game.cam.x = me.x + Math.cos(me.angle) * 60;
    game.cam.y = me.y + Math.sin(me.angle) * 60;
  } else if (shot === 'finish') {
    game.phase = 'finished'; game.time = 168.4;
    game.karts.forEach((k, i) => {
      k.progress = track.samples.length * 3 - i * 24;
      k.finishTime = i < 5 ? 161.8 + i * 2.9 : 0; k.lap = 3;
      k.finished = i < 5 ? 1 : 0;
    });
    game.karts[0].progress = track.samples.length * 3 - 24;
    game.karts[0].finishTime = 164.7; game.karts[0].lap = 3; game.karts[0].finished = 1;
    game.order = rankKarts(game.karts);
    game.cam.x = game.karts[0].x; game.cam.y = game.karts[0].y;
  } else if (shot === 'title') {
    game.phase = 'title';
    game.cam.x = game.karts[0].x + 120; game.cam.y = game.karts[0].y - 60;
  }
}
if (shot) poseShot();

function resize() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW_H * scale * devicePixelRatio);
  canvas.style.width = `${VIEW_W * scale}px`;
  canvas.style.height = `${VIEW_H * scale}px`;
  canvas.style.margin = `${(innerHeight - VIEW_H * scale) / 2}px ${(innerWidth - VIEW_W * scale) / 2}px`;
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  render(ctx, game, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
