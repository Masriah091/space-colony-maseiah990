// hauler.js — kapal kargo GEROBAK: gerak, thrust, drift, warp, merapat.
// Satu tugas: fisika kapal. Newton sederhana — tanpa gesekan, thrust menambah
// kecepatan, drift terlihat dari jejak. Autopilot mengarahkan kapal ke koloni
// tujuan; warp melompat sebagian jalan dengan biaya fuel besar.

import { colonyDistance } from './colonies.js';
import { warpCost, burnFuel } from './fuel.js';

export function newShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, trail: [] };
}

const THRUST = 260;   // percepatan px/detik^2
const MAX_SPEED = 210;

// Satu langkah fisika. keys: {up, left, right}. dt dalam detik.
export function stepShip(state, keys, dt) {
  const s = state.ship;
  s.thrusting = false;
  if (keys.left) s.angle -= 2.6 * dt;
  if (keys.right) s.angle += 2.6 * dt;
  if (keys.up && state.fuel > 0) {
    s.vx += Math.cos(s.angle) * THRUST * dt;
    s.vy += Math.sin(s.angle) * THRUST * dt;
    s.thrusting = true;
    burnFuel(state, 2.2 * dt);
  }
  // Batasi kecepatan, lalu drift tanpa gesekan.
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > MAX_SPEED) { s.vx *= MAX_SPEED / sp; s.vy *= MAX_SPEED / sp; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // Pantul lembut di tepi peta.
  if (s.x < 20) { s.x = 20; s.vx = Math.abs(s.vx) * 0.5; }
  if (s.x > 1260) { s.x = 1260; s.vx = -Math.abs(s.vx) * 0.5; }
  if (s.y < 100) { s.y = 100; s.vy = Math.abs(s.vy) * 0.5; }
  if (s.y > 700) { s.y = 700; s.vy = -Math.abs(s.vy) * 0.5; }
  // Jejak drift: posisi ekor kapal tiap frame, memudar.
  s.trail.push({ x: s.x, y: s.y, a: 0.55 });
  if (s.trail.length > 26) s.trail.shift();
  for (const t of s.trail) t.a *= 0.985;
}

// Autopilot: putar kapal ke arah koloni tujuan, gas bila searah, rem bila dekat.
// Dipakai saat pemain klik koloni di peta. Kembalikan jarak tersisa.
export function autopilot(state, target, dt) {
  const s = state.ship;
  const dx = target.x - s.x, dy = target.y - s.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  let diff = want - s.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  s.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
  if (dist > 70 && Math.abs(diff) < 0.6 && state.fuel > 0) {
    s.vx += Math.cos(s.angle) * THRUST * 0.7 * dt;
    s.vy += Math.sin(s.angle) * THRUST * 0.7 * dt;
    s.thrusting = true;
    burnFuel(state, 2.2 * dt);
  } else if (dist <= 70) {
    s.vx *= 0.92; s.vy *= 0.92; // rem mendekati dermaga
  }
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > MAX_SPEED) { s.vx *= MAX_SPEED / sp; s.vy *= MAX_SPEED / sp; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.trail.push({ x: s.x, y: s.y, a: 0.55 });
  if (s.trail.length > 26) s.trail.shift();
  for (const t of s.trail) t.a *= 0.985;
  return dist;
}

// Warp: lompat 55% sisa jarak ke tujuan, biaya fuel besar. Tidak bisa bila fuel kurang.
export function warpTo(state, target) {
  const from = { x: state.ship.x, y: state.ship.y };
  const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
  const cost = warpCost(dist);
  if (state.fuel < cost) return { ok: false, reason: 'FUEL KURANG UNTUK WARP' };
  if (dist < 60) return { ok: false, reason: 'SUDAH DEKAT' };
  burnFuel(state, cost);
  state.ship.x += (target.x - state.ship.x) * 0.55;
  state.ship.y += (target.y - state.ship.y) * 0.55;
  state.ship.vx *= 0.3; state.ship.vy *= 0.3;
  state.warpFlash = 1;
  state.warpFrom = from;
  return { ok: true, cost };
}

// Merapat: jarak < 46 px dari pusat koloni.
export function isDocked(state, colony) {
  return Math.hypot(state.ship.x - colony.x, state.ship.y - colony.y) < 46;
}

// Jarak kapal ke koloni — dipakai HUD untuk "jarak ke tujuan" dan biaya rute.
export function distanceToColony(state, colony) {
  return Math.hypot(state.ship.x - colony.x, state.ship.y - colony.y);
}
