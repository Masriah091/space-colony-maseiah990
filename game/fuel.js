// fuel.js — fuel, the solar storm, and the countdown of Sols.
// One job: the resources that make every route a decision.
export const FUEL_MAX = 100;
export const FUEL_BURN_FLY = 0.9; // per second while thrusting
export const FUEL_BURN_WARP = 15; // per warp jump
export const STORM_MULTIPLIER = 2.5; // burn inside the storm
export const SOL_MAX = 24;

// The solar storm: a pulsing orange circle drifting slowly on the map.
export function createStorm() {
  return { x: 800, y: 250, r: 80, seed: 7 };
}

// Is a point inside the storm right now (radius breathes with time)?
export function inStorm(storm, x, y, t) {
  const r = storm.r * (1 + 0.06 * Math.sin(t * 1.7 + storm.seed));
  const dx = x - storm.x;
  const dy = y - storm.y;
  return dx * dx + dy * dy < r * r;
}

// Fuel burned over dt seconds; thrusting costs, the storm multiplies it.
export function burnFuel(state, dt, thrusting, t) {
  if (!thrusting) return 0;
  let rate = FUEL_BURN_FLY;
  if (inStorm(state.storm, state.ship.x, state.ship.y, t)) rate *= STORM_MULTIPLIER;
  const spent = rate * dt;
  state.fuel = Math.max(0, state.fuel - spent);
  return spent;
}

// Sol countdown line for the HUD.
export function solLabel(state) {
  return 'SOL ' + state.sol + '/' + SOL_MAX;
}
