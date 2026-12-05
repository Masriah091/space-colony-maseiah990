// hauler.js — the cargo ship GEROBAK: WASD thrust, click-to-autopilot and
// the warp jump. One job: how the ship moves. Fuel lives in fuel.js.

export const THRUST = 140; // px/s^2
export const WARP_JUMP = 400; // px per jump
export const WARP_COOLDOWN = 4; // seconds
export const SHIP_SIZE = 56; // px, hull length

export function createHauler(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false, warpCd: 0, warpFlash: 0,
    trail: [], // warp trail: fading light segments {x1,y1,x2,y2,life}
  };
}

// WASD thrust: accelerate, cap speed, gentle drift when no key is held.
export function applyThrust(ship, keys, dt) {
  let ax = 0;
  let ay = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) ay -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) ay += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ax -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ax += 1;
  ship.thrusting = ax !== 0 || ay !== 0;
  if (!ship.thrusting) return;
  const len = Math.hypot(ax, ay);
  ship.vx += (ax / len) * THRUST * dt;
  ship.vy += (ay / len) * THRUST * dt;
  ship.angle = Math.atan2(ay, ax);
  const speed = Math.hypot(ship.vx, ship.vy);
  const max = 260;
  if (speed > max) { ship.vx = (ship.vx / speed) * max; ship.vy = (ship.vy / speed) * max; }
}

// Autopilot: steer toward the target colony and ease in when close.
export function applyAutopilot(ship, target, dt) {
  if (!target) return false;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < target.r + 12) {
    ship.vx *= Math.pow(0.02, dt);
    ship.vy *= Math.pow(0.02, dt);
    return true; // arrived: docked
  }
  const want = Math.min(220, dist * 0.9);
  ship.vx += ((dx / dist) * want - ship.vx) * Math.min(1, dt * 2.2);
  ship.vy += ((dy / dist) * want - ship.vy) * Math.min(1, dt * 2.2);
  ship.angle = Math.atan2(dy, dx);
  ship.thrusting = true;
  return false;
}

// Warp (SPACE): leap 400 px toward the ship's facing, burn 15 fuel, 4 s
// cooldown, leave a fading blue light trail and a white flash.
export function doWarp(state) {
  const ship = state.ship;
  if (ship.warpCd > 0 || state.fuel < 15) return false;
  const nx = ship.x + Math.cos(ship.angle) * WARP_JUMP;
  const ny = ship.y + Math.sin(ship.angle) * WARP_JUMP;
  ship.trail.push({ x1: ship.x, y1: ship.y, x2: nx, y2: ny, life: 1 });
  ship.x = Math.max(30, Math.min(1250, nx));
  ship.y = Math.max(30, Math.min(690, ny));
  ship.warpCd = WARP_COOLDOWN;
  ship.warpFlash = 0.3;
  state.fuel = Math.max(0, state.fuel - 15);
  return true;
}

// Advance the ship one step: thrust or autopilot, then integrate and fade.
export function updateHauler(state, dt) {
  const ship = state.ship;
  if (ship.warpCd > 0) ship.warpCd -= dt;
  if (ship.warpFlash > 0) ship.warpFlash -= dt;
  if (state.autopilot && state.target) {
    if (applyAutopilot(ship, state.target, dt)) state.docked = state.target;
  } else {
    applyThrust(ship, state.keys, dt);
    state.docked = null;
  }
  ship.vx *= Math.pow(0.4, dt); // space drag, light: drift stays visible
  ship.vy *= Math.pow(0.4, dt);
  ship.x = Math.max(28, Math.min(1252, ship.x + ship.vx * dt));
  ship.y = Math.max(28, Math.min(692, ship.y + ship.vy * dt));
  for (const seg of ship.trail) seg.life -= dt;
  state.ship.trail = ship.trail.filter((seg) => seg.life > 0);
}
