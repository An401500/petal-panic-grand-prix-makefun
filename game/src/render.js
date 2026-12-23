// Rendering: a spring-garden circuit drawn entirely with canvas paths —
// kerbed tarmac, tulip beds, a pond, boost pads, item boxes, eight
// colour-coded karts with scarved drivers, and a full race HUD.

import { VIEW_W, VIEW_H, LAPS, ITEMS, ORDINAL } from './config.js';
import { TRACK_HALF } from './track.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function ribbon(ctx, samples, half, style) {
  ctx.beginPath();
  samples.forEach((s, i) => {
    const x = s.x + Math.cos(s.angle + Math.PI / 2) * half;
    const y = s.y + Math.sin(s.angle + Math.PI / 2) * half;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  for (let i = samples.length - 1; i >= 0; i--) {
    const s = samples[i];
    ctx.lineTo(s.x - Math.cos(s.angle + Math.PI / 2) * half,
      s.y - Math.sin(s.angle + Math.PI / 2) * half);
  }
  ctx.closePath();
  ctx.fillStyle = style;
  ctx.fill();
}

function drawTrack(ctx, game) {
  const { samples } = game.track;
  // grass with mown stripes
  ctx.fillStyle = '#79c74f';
  ctx.fillRect(game.cam.x - VIEW_W / 2 - 60, game.cam.y - VIEW_H / 2 - 60, VIEW_W + 120, VIEW_H + 120);
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  const stripe = 150;
  const x0 = Math.floor((game.cam.x - VIEW_W / 2) / stripe) * stripe;
  for (let x = x0; x < game.cam.x + VIEW_W / 2 + stripe; x += stripe * 2) {
    ctx.fillRect(x, game.cam.y - VIEW_H / 2 - 60, stripe, VIEW_H + 120);
  }
  // pond in the infield
  ctx.fillStyle = '#5ec8e6';
  ctx.beginPath(); ctx.ellipse(-60, 60, 300, 210, 0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(-130, 0, 120, 46, 0.4, 0, 6.29); ctx.fill();

  ribbon(ctx, samples, TRACK_HALF + 15, '#e8e3d5');       // pale shoulder
  // red-white kerbs
  for (let i = 0; i < samples.length; i += 4) {
    const s = samples[i];
    ctx.fillStyle = (i / 4) % 2 ? '#e63b4e' : '#ffffff';
    for (const side of [-1, 1]) {
      const x = s.x + Math.cos(s.angle + Math.PI / 2) * (TRACK_HALF + 7) * side;
      const y = s.y + Math.sin(s.angle + Math.PI / 2) * (TRACK_HALF + 7) * side;
      ctx.save(); ctx.translate(x, y); ctx.rotate(s.angle);
      ctx.fillRect(-13, -8, 26, 16); ctx.restore();
    }
  }
  ribbon(ctx, samples, TRACK_HALF, '#4c4f57');            // tarmac
  ribbon(ctx, samples, TRACK_HALF - 26, '#55585f');       // worn centre
  // dashed centre line
  ctx.fillStyle = 'rgba(255,243,214,0.75)';
  for (let i = 0; i < samples.length; i += 8) {
    const s = samples[i];
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
    ctx.fillRect(-11, -2.5, 22, 5); ctx.restore();
  }
  // start/finish chequers
  const s0 = samples[0];
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(s0.angle);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#22252b' : '#ffffff';
    ctx.fillRect(-18 + r * 13, -TRACK_HALF + c * (TRACK_HALF * 2 / 12), 13, TRACK_HALF * 2 / 12);
  }
  ctx.restore();
  // grid slots
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const idx = samples.length - 14 - Math.floor(i / 2) * 9;
    const s = samples[idx], lat = i % 2 === 0 ? -38 : 38;
    ctx.save();
    ctx.translate(s.x + Math.cos(s.angle + Math.PI / 2) * lat, s.y + Math.sin(s.angle + Math.PI / 2) * lat);
    ctx.rotate(s.angle); ctx.strokeRect(-24, -17, 48, 34); ctx.restore();
  }
}

function drawProps(ctx, game, t) {
  for (const pad of game.props.pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    const pulse = 0.75 + Math.sin(t * 6) * 0.25;
    ctx.fillStyle = `rgba(255,170,30,${0.85 * pulse})`;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 26 - 12, -34); ctx.lineTo(i * 26 + 14, 0); ctx.lineTo(i * 26 - 12, 34);
      ctx.lineTo(i * 26 - 2, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const box of game.props.boxes) {
    if (box.taken > 0) continue;
    const bob = Math.sin(t * 3.4 + box.spin) * 4;
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(t * 2 + box.spin) * 0.22);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 20 - bob, 17, 6, 0, 0, 6.29); ctx.fill();
    const g = ctx.createLinearGradient(-18, -18, 18, 18);
    g.addColorStop(0, '#ffe45e'); g.addColorStop(1, '#ff9d2e');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c2410c';
    ctx.font = `900 26px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

function drawScenery(ctx, game, t) {
  for (const it of game.scenery) {
    if (Math.abs(it.x - game.cam.x) > VIEW_W / 2 + 90 || Math.abs(it.y - game.cam.y) > VIEW_H / 2 + 90) continue;
    ctx.save(); ctx.translate(it.x, it.y); ctx.scale(it.size, it.size);
    if (it.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath(); ctx.ellipse(7, 9, 30, 13, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#7a4a26'; ctx.fillRect(-4, -4, 8, 16);
      for (const [dx, dy, r, c] of [[0, -22, 27, '#2e8b3e'], [-17, -8, 19, '#37a34a'], [17, -9, 20, '#43b657'], [0, -34, 18, '#54c96b']]) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, dy, r, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#ef7fb1';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.sin(i * 2.4 + it.sway) * 20, -24 + Math.cos(i * 1.9) * 15, 3.4, 0, 6.29); ctx.fill(); }
    } else if (it.kind === 'bush') {
      ctx.fillStyle = '#3f9e4d';
      for (const [dx, r] of [[-11, 13], [0, 17], [12, 13]]) { ctx.beginPath(); ctx.arc(dx, -4, r, 0, 6.29); ctx.fill(); }
      ctx.fillStyle = it.hue;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-13 + i * 7, -13 + (i % 2) * 7, 3, 0, 6.29); ctx.fill(); }
    } else if (it.kind === 'rock') {
      ctx.fillStyle = '#9aa3ab';
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 12, 0.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#b7bfc6';
      ctx.beginPath(); ctx.ellipse(-4, -4, 10, 7, 0.4, 0, 6.29); ctx.fill();
    } else {
      const sway = Math.sin(t * 2.2 + it.sway) * 2.4;
      ctx.strokeStyle = '#2e8b3e'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(sway, 0, sway * 1.6, -8); ctx.stroke();
      ctx.fillStyle = it.hue;
      ctx.save(); ctx.translate(sway * 1.6, -13);
      for (const dx of [-5.5, 0, 5.5]) {
        ctx.beginPath(); ctx.ellipse(dx, dx === 0 ? -3 : 0, 4.6, 8, dx * 0.05, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawKart(ctx, k, t) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(3, 6, 26, 15, 0, 0, 6.29); ctx.fill();
  ctx.rotate(k.angle);
  if (k.boost > 0) { // chili flames
    const fl = 26 + Math.sin(t * 42 + k.i) * 9;
    const g = ctx.createLinearGradient(-20, 0, -20 - fl, 0);
    g.addColorStop(0, 'rgba(255,220,90,0.95)'); g.addColorStop(0.5, 'rgba(255,120,40,0.8)'); g.addColorStop(1, 'rgba(255,60,40,0)');
    ctx.fillStyle = g;
    for (const dy of [-8, 8]) {
      ctx.beginPath(); ctx.moveTo(-19, dy - 5); ctx.lineTo(-20 - fl, dy); ctx.lineTo(-19, dy + 5); ctx.closePath(); ctx.fill();
    }
  }
  if (k.drifting) { // drift sparks, blue then gold as the charge builds
    ctx.fillStyle = k.driftCharge > 0.55 ? '#ffd23e' : '#6fd3ff';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-16 - Math.random() * 14, (i % 2 ? 13 : -13) + (Math.random() - 0.5) * 7, 2.6, 0, 6.29);
      ctx.fill();
    }
  }
  // wheels
  ctx.fillStyle = '#22252b';
  for (const [dx, dy] of [[13, -15], [13, 15], [-13, -16], [-13, 16]]) {
    ctx.beginPath(); ctx.roundRect(dx - 7, dy - 5, 14, 10, 3.5); ctx.fill();
    ctx.fillStyle = '#cfd6dd'; ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#22252b';
  }
  // body: rounded nose, side pods, rear wing
  ctx.fillStyle = k.body;
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.quadraticCurveTo(24, -13, 8, -14);
  ctx.lineTo(-14, -15); ctx.quadraticCurveTo(-22, -14, -22, -6);
  ctx.lineTo(-22, 6); ctx.quadraticCurveTo(-22, 14, -14, 15);
  ctx.lineTo(8, 14); ctx.quadraticCurveTo(24, 13, 26, 0);
  ctx.fill();
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.ellipse(13, 0, 11, 6.5, 0, 0, 6.29); ctx.fill();   // nose stripe
  ctx.fillStyle = k.body;
  ctx.fillRect(-26, -17, 7, 34);                                            // rear wing
  ctx.fillStyle = k.trim; ctx.fillRect(-26, -17, 7, 5); ctx.fillRect(-26, 12, 7, 5);
  // seat + driver with fluttering scarf
  ctx.fillStyle = '#33373f';
  ctx.beginPath(); ctx.ellipse(-4, 0, 12, 10, 0, 0, 6.29); ctx.fill();
  const flutter = Math.sin(t * 13 + k.wobble) * 4;
  ctx.strokeStyle = k.scarf; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, 0);
  ctx.quadraticCurveTo(-19, flutter, -28 - Math.abs(k.speed || 0) * 0.03, flutter * 1.7); ctx.stroke();
  ctx.fillStyle = '#ffd9b3';                                               // helmet
  ctx.beginPath(); ctx.arc(-3, 0, 8.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = k.body;
  ctx.beginPath(); ctx.arc(-3, 0, 8.6, -1.25, 1.25); ctx.fill();
  ctx.fillStyle = '#22252b';                                               // visor
  ctx.beginPath(); ctx.ellipse(2.5, 0, 3.6, 5.6, 0, 0, 6.29); ctx.fill();
  ctx.restore();

  if (k.shield > 0) {
    ctx.save(); ctx.translate(k.x, k.y);
    ctx.strokeStyle = 'rgba(150,225,255,0.9)'; ctx.lineWidth = 2.6;
    ctx.fillStyle = 'rgba(160,225,255,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(t * 5) * 2, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-12, -15, 8, 4.6, -0.7, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  if (k.isPlayer) { // bouncing marker so you never lose yourself
    const bob = Math.sin(t * 5) * 3.5;
    ctx.fillStyle = '#ffd23e'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y - 34 + bob); ctx.lineTo(k.x - 9, k.y - 48 + bob); ctx.lineTo(k.x + 9, k.y - 48 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(24,32,24,0.62)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawMinimap(ctx, game) {
  const x = VIEW_W - 196, y = VIEW_H - 196, w = 178, h = 178;
  panel(ctx, x, y, w, h, 16);
  const sx = (v) => x + w / 2 + v * 0.068, sy = (v) => y + h / 2 + v * 0.068;
  ctx.beginPath();
  game.track.samples.forEach((s, i) => i === 0 ? ctx.moveTo(sx(s.x), sy(s.y)) : ctx.lineTo(sx(s.x), sy(s.y)));
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#4c4f57'; ctx.lineWidth = 4.4; ctx.stroke();
  const s0 = game.track.samples[0];
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(sx(s0.x) - 3.5, sy(s0.y) - 3.5, 7, 7);
  for (const k of game.karts) {
    ctx.fillStyle = k.body; ctx.strokeStyle = '#fff'; ctx.lineWidth = k.isPlayer ? 2.4 : 1.2;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 6 : 4.4, 0, 6.29); ctx.fill(); ctx.stroke();
  }
}

function drawHud(ctx, game) {
  const me = game.karts[0];
  ctx.textBaseline = 'middle';
  // lap + position, top-left
  panel(ctx, 16, 14, 218, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e'; ctx.font = `900 44px ${FONT}`;
  ctx.fillText(ORDINAL[me.rank - 1], 32, 48);
  ctx.fillStyle = '#ffffff'; ctx.font = `700 21px ${FONT}`;
  ctx.fillText(`LAP ${Math.min(me.lap, LAPS)}/${LAPS}`, 128, 40);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const mm = Math.floor(game.time / 60), ss = (game.time % 60).toFixed(1).padStart(4, '0');
  ctx.fillText(`${mm}:${ss}`, 128, 70);
  // standings, top-right
  panel(ctx, VIEW_W - 212, 14, 196, 8 * 21 + 16);
  ctx.font = `700 15px ${FONT}`;
  game.order.forEach((k, i) => {
    const y = 36 + i * 21;
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.arc(VIEW_W - 192, y, 6.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#ffd23e' : '#ffffff';
    ctx.fillText(`${i + 1}. ${k.name}`, VIEW_W - 178, y);
    if (k.finished) { ctx.textAlign = 'right'; ctx.fillText('🏁', VIEW_W - 26, y); ctx.textAlign = 'left'; }
  });
  // item slot, bottom-left
  panel(ctx, 16, VIEW_H - 104, 92, 88, 16);
  ctx.textAlign = 'center';
  if (me.item) {
    const it = ITEMS[me.item];
    ctx.font = `40px ${FONT}`;
    ctx.fillText(me.item === 'triple' ? '🌶' : it.icon, 62, VIEW_H - 72);
    if (me.itemCount > 1) {
      ctx.fillStyle = '#ffd23e'; ctx.font = `900 19px ${FONT}`;
      ctx.fillText(`×${me.itemCount}`, 88, VIEW_H - 92);
    }
    ctx.fillStyle = '#ffffff'; ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText(it.label.toUpperCase(), 62, VIEW_H - 32);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = `900 34px ${FONT}`;
    ctx.fillText('?', 62, VIEW_H - 70);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('NO ITEM', 62, VIEW_H - 32);
  }
  if (me.itemFlash > 0) {
    ctx.strokeStyle = `rgba(255,210,62,${Math.min(1, me.itemFlash)})`; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.roundRect(16, VIEW_H - 104, 92, 88, 16); ctx.stroke();
  }
  // speed, bottom-centre-right
  panel(ctx, VIEW_W - 340, VIEW_H - 76, 124, 60, 14);
  ctx.fillStyle = me.boost > 0 ? '#ffb02e' : '#ffffff';
  ctx.font = `900 30px ${FONT}`; ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(Math.abs(me.speed || 0) * 0.42)}`, VIEW_W - 258, VIEW_H - 45);
  ctx.font = `700 13px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('km/h', VIEW_W - 228, VIEW_H - 45);
  drawMinimap(ctx, game);
  // banner (lap calls, item names, spin-outs)
  if (game.banner && game.banner.t > 0) {
    const a = Math.min(1, game.banner.t);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = `900 46px ${FONT}`;
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(24,32,24,0.75)';
    ctx.strokeText(game.banner.text, VIEW_W / 2, 128);
    ctx.fillStyle = game.banner.colour || '#ffd23e';
    ctx.fillText(game.banner.text, VIEW_W / 2, 128);
    ctx.globalAlpha = 1;
  }
}

function centreText(ctx, lines) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [text, y, size, colour, weight = 900] of lines) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = 'rgba(24,32,24,0.8)';
    ctx.strokeText(text, VIEW_W / 2, y);
    ctx.fillStyle = colour; ctx.fillText(text, VIEW_W / 2, y);
  }
}

export function render(ctx, game, t) {
  ctx.save();
  ctx.translate(VIEW_W / 2 - game.cam.x, VIEW_H / 2 - game.cam.y);
  drawTrack(ctx, game);
  drawScenery(ctx, game, t);
  drawProps(ctx, game, t);
  for (const p of game.projectiles) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 8.6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#5d3d20';
    ctx.beginPath(); ctx.ellipse(0, -6, 11, 5, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5d3d20'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(3, -15); ctx.stroke();
    ctx.restore();
  }
  const sorted = [...game.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, t);
  ctx.restore();

  if (game.phase === 'title') {
    ctx.fillStyle = 'rgba(20,40,22,0.34)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    centreText(ctx, [
      ['🌷 PETAL PANIC 🌷', 128, 64, '#ffd23e'],
      ['GRAND PRIX', 192, 64, '#ffffff'],
      ['8 karts · 3 laps · items, drifts & one smug tulip trophy', 248, 21, '#eaffea', 700],
      ['↑ drive   ↓ brake   ← → steer   SHIFT drift (release for boost)', 420, 20, '#ffffff', 700],
      ['SPACE use item   ·   grab ? boxes   ·   orange chevrons = boost pads', 452, 20, '#ffffff', 700],
      ['press ENTER or tap to race', 522, 27, '#ffd23e'],
    ]);
  } else if (game.phase === 'countdown') {
    drawHud(ctx, game);
    const n = Math.ceil(game.countdown);
    centreText(ctx, [[n > 0 ? String(n) : 'GO!', 250, 120, n > 0 ? '#ffffff' : '#7ee787']]);
  } else if (game.phase === 'finished') {
    drawHud(ctx, game);
    ctx.fillStyle = 'rgba(20,40,22,0.45)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const me = game.karts[0];
    panel(ctx, VIEW_W / 2 - 230, 108, 460, 380, 22);
    centreText(ctx, [
      ['🏁 FINISH 🏁', 152, 40, '#ffd23e'],
      [`You placed ${ORDINAL[me.rank - 1]} of 8`, 202, 30, '#ffffff'],
    ]);
    ctx.textAlign = 'left'; ctx.font = `700 19px ${FONT}`;
    game.order.forEach((k, i) => {
      const y = 248 + i * 27;
      ctx.fillStyle = k.body;
      ctx.beginPath(); ctx.arc(VIEW_W / 2 - 168, y, 8, 0, 6.29); ctx.fill();
      ctx.fillStyle = k.isPlayer ? '#ffd23e' : '#ffffff';
      ctx.fillText(`${i + 1}. ${k.name}`, VIEW_W / 2 - 148, y);
      ctx.textAlign = 'right';
      ctx.fillText(k.finishTime ? `${k.finishTime.toFixed(1)}s` : 'racing…', VIEW_W / 2 + 178, y);
      ctx.textAlign = 'left';
    });
    centreText(ctx, [['press ENTER to race again', 522, 22, '#ffd23e', 700]]);
  } else {
    drawHud(ctx, game);
    if (game.goFlash > 0) centreText(ctx, [['GO!', 250, 110, '#7ee787']]);
  }
}
