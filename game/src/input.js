// input.js — keyboard + mouse: klik planet = tetapkan rute, tombol bar bawah =
// SCAN / DOCK / PETA / PASAR, keyboard WASD/arrows thrust, S scan, M pasar.
import { planetById } from './world.js';
import { scanPlanet } from './log.js';
import { undock } from './ship.js';
import { buy, sell, priceAt } from './market.js';

export const BUTTONS = [
  { id: 'scan',  label: 'SCAN [S]',   x: 24,   y: 608, w: 150, h: 36 },
  { id: 'dock',  label: 'DOCK [D]',   x: 190,  y: 608, w: 150, h: 36 },
  { id: 'map',   label: 'PETA [P]',   x: 356,  y: 608, w: 150, h: 36 },
  { id: 'market', label: 'PASAR [M]', x: 522,  y: 608, w: 150, h: 36 },
];

export function createInput() {
  return { left: false, right: false, up: false, down: false };
}

export function bindKeyboard(input, world, onAction) {
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') input.left = true;
    if (k === 'arrowright' || k === 'd') input.right = true;
    if (k === 'arrowup' || k === 'w') input.up = true;
    if (k === 'arrowdown' || k === 's') input.down = true;
    if (k === 's' && !e.repeat) onAction('scan');
    if (k === 'm') onAction('market');
    if (k === 'p') onAction('map');
    if (k === 'd' && !e.repeat) onAction('dock');
    if (k === 'escape') onAction('close');
    if (k === 'b') onAction('buy');
    if (k === 'j') onAction('sell');
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
  };
  const up = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') input.left = false;
    if (k === 'arrowright' || k === 'd') input.right = false;
    if (k === 'arrowup' || k === 'w') input.up = false;
    if (k === 'arrowdown' || k === 's') input.down = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
}

// Tombol bar bawah: posisi tetap supaya klik dan gambar tidak pernah bergeser.
export function buttonById(id) {
  return BUTTONS.find((b) => b.id === id);
}
export function bindMouse(canvas, world, onAction) {
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    for (const b of BUTTONS) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { onAction(b.id); return; }
    }
    let hit = null;
    for (const p of world.planets) {
      if (Math.hypot(x - p.x, y - p.y) < p.r + 14) { hit = p; break; }
    }
    if (hit) {
      if (world.ship.docked) undock(world);
      world.ship.target = hit.id;
      onAction('target:' + hit.id);
    }
  });
}

// Satu tempat semua aksi tombol/keyboard supaya main.js tetap tipis.
export function handleAction(world, action) {
  const s = world.ship;
  if (action === 'scan') {
    const t = s.target ? planetById(world, s.target) : planetById(world, 'NUSA');
    return scanPlanet(world, t.id);
  }
  if (action === 'dock') {
    if (s.docked) { undock(world); return 'LEPAS LANDAS'; }
    const t = s.target ? planetById(world, s.target) : null;
    if (t && Math.hypot(t.x - s.x, t.y - s.y) < t.r + 90) {
      s.docked = t.id; s.vx = 0; s.vy = 0; s.warp = false;
      world.view = 'market';
      return 'BERLABUH DI ' + t.name;
    }
    return 'TERLALU JAUH UNTUK DOCK';
  }
  if (action === 'market') { world.view = world.view === 'market' ? 'fly' : 'market'; return ''; }
  if (action === 'map') { world.view = world.view === 'map' ? 'fly' : 'map'; return ''; }
  if (action === 'close') { world.view = 'fly'; return ''; }
  if (action === 'buy' && world.view === 'market') {
    const p = s.docked || 'NUSA';
    return buy(world, p, 'BERAS', 1);
  }
  if (action === 'sell' && world.view === 'market') {
    const p = s.docked || 'NUSA';
    return sell(world, p, 'BERAS', 1);
  }
  if (action.startsWith('target:')) return 'RUTE: ' + action.slice(7);
  return '';
}

export function marketHint(world) {
  const p = world.ship.docked || 'NUSA';
  return `Harga di ${p}: BERAS ${priceAt(world, p, 'BERAS')} • BESI ${priceAt(world, p, 'BESI')} • ES ${priceAt(world, p, 'ES')} • REMPAH ${priceAt(world, p, 'REMPAH')}`;
}
