// ship.js — fisika kapal GEROBAK: thrust, drift (inersia), autopilot ke planet
// tujuan, warp saat jauh, dan docking saat cukup dekat.
import { planetById } from './world.js';

export const SHIP_SPEED = 150;      // px/detik saat thrust penuh
export const WARP_SPEED = 420;      // px/detik saat warp
export const DOCK_DIST = 26;        // jarak tepi planet untuk docking

export function updateShip(world, dt, input) {
  const s = world.ship;
  if (s.docked) return;
  const target = s.target ? planetById(world, s.target) : null;

  // Input manual mengalahkan autopilot sesaat.
  let ax = 0, ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  const manual = ax !== 0 || ay !== 0;
  if (manual) {
    const len = Math.hypot(ax, ay);
    s.vx += (ax / len) * SHIP_SPEED * 1.6 * dt;
    s.vy += (ay / len) * SHIP_SPEED * 1.6 * dt;
    s.angle = Math.atan2(ay, ax);
    s.thrust = 1;
    s.warp = false;
  } else if (target) {
    // Autopilot: belok halus ke target, warp bila jarak > 260 px.
    const dx = target.x - s.x, dy = target.y - s.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - s.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    s.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
    const speed = dist > 260 ? WARP_SPEED : SHIP_SPEED;
    s.warp = dist > 260;
    s.vx += Math.cos(s.angle) * speed * 1.4 * dt;
    s.vy += Math.sin(s.angle) * speed * 1.4 * dt;
    s.thrust = 0.8;
    // Docking: sampai di tepi planet.
    if (dist < target.r + DOCK_DIST) {
      s.docked = target.id;
      s.vx = 0; s.vy = 0; s.warp = false; s.thrust = 0;
      world.fuel = Math.max(0, world.fuel - 6);
      return;
    }
  } else {
    s.thrust = Math.max(0, s.thrust - dt * 2);
    s.warp = false;
  }

  // Drift: kecepatan meluruh pelan (ruang hampa, nyaris tanpa gesekan).
  s.vx *= Math.pow(0.55, dt);
  s.vy *= Math.pow(0.55, dt);
  // Batasi laju maksimum.
  const sp = Math.hypot(s.vx, s.vy);
  const max = s.warp ? WARP_SPEED : SHIP_SPEED * 1.35;
  if (sp > max) { s.vx *= max / sp; s.vy *= max / sp; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // Tetap di dalam arena layar (pantul lembut).
  if (s.x < 40) { s.x = 40; s.vx = Math.abs(s.vx) * 0.5; }
  if (s.x > 1240) { s.x = 1240; s.vx = -Math.abs(s.vx) * 0.5; }
  if (s.y < 70) { s.y = 70; s.vy = Math.abs(s.vy) * 0.5; }
  if (s.y > 580) { s.y = 580; s.vy = -Math.abs(s.vy) * 0.5; }
}

// Jarak tempuh tersisa ke target (untuk HUD + log warp).
export function distanceToTarget(world) {
  const s = world.ship;
  const t = s.target ? planetById(world, s.target) : null;
  if (!t) return 0;
  return Math.max(0, Math.hypot(t.x - s.x, t.y - s.y) - t.r);
}
export function undock(world) {
  const s = world.ship;
  if (!s.docked) return;
  const p = planetById(world, s.docked);
  s.x = p.x; s.y = p.y - p.r - 46;
  s.vx = 0; s.vy = -40; s.angle = -Math.PI / 2;
  s.docked = null;
}
