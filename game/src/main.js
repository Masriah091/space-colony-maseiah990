// main.js — bootstrap Jalur Koloni v3: kanvas 1280x720, loop game,
// input, dan pose screenshot (?mode=night, ?shot=cover|trade|night|map).
import { createWorld, VIEW_W, VIEW_H } from './world.js';
import { drawScene } from './render.js';
import { updateShip } from './ship.js';
import { createInput, bindKeyboard, bindMouse, handleAction } from './input.js';
import { applyShot, markShotReady } from './shots.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const mode = params.get('mode') === 'night' ? 'night' : 'day';
const shot = params.get('shot') || '';

const world = createWorld(mode);
if (shot) applyShot(world, shot);

const input = createInput();
let lastAction = '';
function onAction(action) {
  lastAction = handleAction(world, action);
  if (lastAction) statusEl.textContent = lastAction;
}
bindKeyboard(input, world, onAction);
bindMouse(canvas, world, onAction);

// Skala kanvas ke jendela, jaga rasio 1280:720.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Status awal untuk pembaca layar: posisi kapal + tujuan pertama.
statusEl.textContent = 'Kapal GEROBAK siap. Rute: PELABUHAN NUSA ke EMAS. Bahan bakar 82.';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!world.paused) {
    world.time += dt;
    world.tickerOffset += dt * 46;
    if (world.scanPulse > 0) world.scanPulse = Math.max(0, world.scanPulse - dt * 0.5);
    updateShip(world, dt, input);
    // Bahan bakar menetes saat thrust; habis = drift saja.
    if (world.ship.thrust > 0 && world.fuel > 0) {
      world.fuel = Math.max(0, world.fuel - dt * 1.2);
    }
  }
  const t = world.paused ? 0 : world.time;
  drawScene(g, world, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (shot) markShotReady(shot);
