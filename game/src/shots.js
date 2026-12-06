// shots.js — pose deterministik untuk screenshot (?shot=cover|trade|night|map).
// Pose membekukan satu frame yang terbaca: kapal besar, rute emas, HUD lengkap.
// Bukan hasil edit gambar: semua pose dirender langsung dari kode game.
import { planetById } from './world.js';
import { scanPlanet } from './log.js';

export function applyShot(world, shot) {
  world.paused = true;
  world.tickerOffset = 0;
  const s = world.ship;
  if (shot === 'cover') {
    // Varian A (siang): kapal besar di jalur warp NUSA → EMAS, kontrak TERKIRIM.
    world.mode = 'day';
    world.shipScale = 1.6;
    s.x = 470; s.y = 330; s.angle = 0.32; s.vx = 0; s.vy = 0;
    s.target = 'EMAS'; s.warp = true; s.thrust = 1; s.docked = null;
    world.view = 'fly';
    world.scanPulse = 0.45;
  } else if (shot === 'trade') {
    // Varian A: berlabuh di NUSA, pasar terbuka, "Murah: BERAS 17" terlihat.
    world.mode = 'day';
    world.shipScale = 1;
    s.x = 770; s.y = 348 - 112 - 46; s.angle = -Math.PI / 2;
    s.vx = 0; s.vy = 0; s.warp = false; s.thrust = 0;
    s.docked = 'NUSA'; s.target = 'NUSA';
    world.view = 'market';
  } else if (shot === 'night') {
    // Varian B (malam): lampu kota NUSA menyala + pijar warp.
    world.mode = 'night';
    world.shipScale = 1.6;
    s.x = 460; s.y = 370; s.angle = 0.5; s.vx = 0; s.vy = 0;
    s.target = 'EMBUN'; s.warp = true; s.thrust = 1; s.docked = null;
    world.view = 'fly';
    world.scanPulse = 0.6;
    scanPlanet(world, 'EMBUN');
  } else if (shot === 'map') {
    // Peta bintang: seluruh jaringan rute emas + 6 koloni dalam satu frame.
    world.mode = 'day';
    world.shipScale = 1.3;
    s.x = 640; s.y = 400; s.angle = -0.6; s.vx = 0; s.vy = 0;
    s.target = 'NILA'; s.warp = true; s.thrust = 0.8; s.docked = null;
    world.view = 'map';
    world.scanPulse = 0;
  }
  return world;
}

// Nama file screenshot mengikuti pose: 1-cover, 2-trade, 3-night, 4-map.
export const SHOT_FILES = {
  cover: '1-cover.jpg',
  trade: '2-trade.jpg',
  night: '3-night.jpg',
  map: '4-map.jpg',
};
export function markShotReady(shot) {
  document.title = 'SHOT READY ' + shot;
}
