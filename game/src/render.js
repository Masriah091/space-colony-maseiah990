// render.js — menggambar satu frame: langit, rute, planet bertekstur, kapal
// GEROBAK, lalu panel HUD. Mode malam = langit lebih gelap + lampu kota.
import { makeRng } from './rng.js';
import { makePlanetTexture, warpGlowColor } from './texture.js';
import { TRADE_ROUTES, planetById, VIEW_W, VIEW_H } from './world.js';
import { drawTopBar, drawLogPanel, drawContractCard, drawControlsBar, drawTicker, drawPlanetLabel, drawPriceTag, drawMarketOverlay } from './hud.js';
import { distanceToTarget } from './ship.js';

const textures = new Map();

function textureFor(planet, mode) {
  const key = planet.id + ':' + mode;
  if (!textures.has(key)) textures.set(key, makePlanetTexture(planet, mode));
  return textures.get(key);
}

function drawSky(g, world, t) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
  if (world.mode === 'night') { grad.addColorStop(0, '#02040a'); grad.addColorStop(1, '#0a1030'); }
  else { grad.addColorStop(0, '#060a1e'); grad.addColorStop(1, '#12224e'); }
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  // Nebula: gumpalan warna tembus pandang.
  const rng = makeRng(99);
  const nebulae = [
    { x: 180, y: 130, r: 190, c: 'rgba(90,60,180,0.20)' },
    { x: 1120, y: 560, r: 170, c: 'rgba(30,120,160,0.16)' },
    { x: 640, y: 640, r: 220, c: 'rgba(180,80,120,0.10)' },
  ];
  for (const n of nebulae) {
    const rg = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // Bintang: 220 titik, sebagian berkelip pelan (beku di mode screenshot).
  for (let i = 0; i < 220; i++) {
    const x = rng() * VIEW_W, y = rng() * VIEW_H;
    const s = rng();
    const tw = world.paused ? 0.7 : 0.45 + 0.35 * Math.sin(t * 1.5 + i);
    g.fillStyle = `rgba(255,255,255,${(0.25 + s * 0.6) * tw + 0.2})`;
    const sz = s > 0.93 ? 2.4 : s > 0.7 ? 1.6 : 1;
    g.fillRect(x, y, sz, sz);
  }
  // Sabuk asteroid tipis di antara BARA dan NILA.
  for (let i = 0; i < 40; i++) {
    const a = rng() * Math.PI * 2;
    const x = 350 + Math.cos(a) * 120, y = 520 + Math.sin(a) * 22;
    g.fillStyle = 'rgba(180,170,150,0.5)';
    g.fillRect(x, y, 2, 2);
  }
}

function drawRoutes(g, world, t) {
  // Jaringan dagang samar antar koloni.
  g.lineWidth = 1;
  for (const [a, b] of TRADE_ROUTES) {
    const pa = planetById(world, a), pb = planetById(world, b);
    g.strokeStyle = 'rgba(255,215,106,0.14)';
    g.beginPath(); g.moveTo(pa.x, pa.y); g.lineTo(pb.x, pb.y); g.stroke();
  }
  // Rute aktif kapal: garis emas putus-putus ke target.
  const s = world.ship;
  const target = s.target ? planetById(world, s.target) : null;
  if (target && !s.docked) {
    g.strokeStyle = 'rgba(255,215,106,0.85)';
    g.lineWidth = 2.5;
    g.setLineDash([12, 8]);
    g.lineDashOffset = world.paused ? 0 : -t * 30;
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(target.x, target.y); g.stroke();
    g.setLineDash([]);
    // Panah arah di tengah rute.
    const mx = (s.x + target.x) / 2, my = (s.y + target.y) / 2;
    const ang = Math.atan2(target.y - s.y, target.x - s.x);
    g.save(); g.translate(mx, my); g.rotate(ang);
    g.fillStyle = '#ffd76a';
    g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); g.fill();
    g.restore();
  }
}

function drawRingBack(g, planet) {
  // Setengah cincin di belakang planet (bagian atas elips).
  g.save();
  g.translate(planet.x, planet.y);
  g.rotate(-0.32);
  g.strokeStyle = 'rgba(200,230,255,0.55)';
  g.lineWidth = 7;
  g.beginPath(); g.ellipse(0, 0, planet.r * 1.75, planet.r * 0.42, 0, Math.PI, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(160,210,255,0.35)';
  g.lineWidth = 3;
  g.beginPath(); g.ellipse(0, 0, planet.r * 1.95, planet.r * 0.48, 0, Math.PI, Math.PI * 2); g.stroke();
  g.restore();
}

function drawRingFront(g, planet) {
  g.save();
  g.translate(planet.x, planet.y);
  g.rotate(-0.32);
  g.strokeStyle = 'rgba(210,235,255,0.75)';
  g.lineWidth = 7;
  g.beginPath(); g.ellipse(0, 0, planet.r * 1.75, planet.r * 0.42, 0, 0, Math.PI); g.stroke();
  g.strokeStyle = 'rgba(160,210,255,0.4)';
  g.lineWidth = 3;
  g.beginPath(); g.ellipse(0, 0, planet.r * 1.95, planet.r * 0.48, 0, 0, Math.PI); g.stroke();
  g.restore();
}

function drawShip(g, world, t) {
  const s = world.ship;
  const scale = world.shipScale || 1;
  g.save();
  g.translate(s.x, s.y);
  // Jejak warp: garis cahaya emas di belakang kapal.
  if (s.warp) {
    const len = 150 * scale;
    const grad = g.createLinearGradient(-Math.cos(s.angle) * len, -Math.sin(s.angle) * len, 0, 0);
    grad.addColorStop(0, 'rgba(255,210,110,0)');
    grad.addColorStop(1, warpGlowColor(world.mode));
    g.strokeStyle = grad; g.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      const off = i * 8 * scale;
      g.beginPath();
      g.moveTo(-Math.cos(s.angle) * len - Math.sin(s.angle) * off, -Math.sin(s.angle) * len + Math.cos(s.angle) * off);
      g.lineTo(0, 0);
      g.stroke();
    }
  }
  g.rotate(s.angle);
  g.scale(scale, scale);
  // Api thrust: nyala oranye di ekor saat thrust.
  if (s.thrust > 0.1) {
    const flick = world.paused ? 1 : 0.8 + 0.3 * Math.sin(t * 40);
    g.fillStyle = `rgba(255,${140 + Math.floor(40 * flick)},40,0.9)`;
    g.beginPath();
    g.moveTo(-34, -6); g.lineTo(-34 - 22 * flick, 0); g.lineTo(-34, 6); g.closePath(); g.fill();
  }
  // Badan kapal: gerobak panjang dengan 3 kontainer.
  g.fillStyle = '#c8d4e2';
  g.beginPath();
  g.moveTo(38, 0); g.lineTo(26, -9); g.lineTo(-30, -9); g.lineTo(-38, 0); g.lineTo(-30, 9); g.lineTo(26, 9);
  g.closePath(); g.fill();
  g.fillStyle = '#8fa3b8';
  g.fillRect(-28, -9, 6, 18);
  // Kontainer: beras (kuning), besi (abu), es (biru).
  const boxes = ['#ffd76a', '#9aa8b5', '#7ec8ff'];
  boxes.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(-22 + i * 15, -6, 13, 12);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
    g.strokeRect(-22 + i * 15, -6, 13, 12);
  });
  // Jembatan + kubah.
  g.fillStyle = '#2f4a6b';
  g.fillRect(24, -6, 10, 12);
  g.fillStyle = 'rgba(140,220,255,0.9)';
  g.beginPath(); g.arc(29, 0, 3.4, 0, Math.PI * 2); g.fill();
  // Nama kapal di lambung.
  g.fillStyle = '#1c2f47';
  g.font = 'bold 7px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('GEROBAK', 2, 3);
  g.textAlign = 'left';
  g.restore();
  // Cincin scan berdenyut saat scan aktif.
  if (world.scanPulse > 0.02) {
    const pr = (1 - world.scanPulse) * 260 + 30;
    g.strokeStyle = `rgba(140,220,255,${world.scanPulse * 0.8})`;
    g.lineWidth = 2;
    g.beginPath(); g.arc(s.x, s.y, pr, 0, Math.PI * 2); g.stroke();
  }
}

export function drawScene(g, world, t) {
  g.clearRect(0, 0, VIEW_W, VIEW_H);
  const zoom = world.view === 'map' ? 0.74 : 1;
  g.save();
  if (zoom !== 1) { g.translate(VIEW_W / 2, VIEW_H / 2); g.scale(zoom, zoom); g.translate(-VIEW_W / 2, -VIEW_H / 2 + 20); }
  drawSky(g, world, t);
  drawRoutes(g, world, t);
  for (const p of world.planets) if (p.kind === 'ringed') drawRingBack(g, p);
  for (const p of world.planets) {
    // Pijar atmosfer.
    const glow = g.createRadialGradient(p.x, p.y, p.r * 0.9, p.x, p.y, p.r * 1.35);
    glow.addColorStop(0, p.id === 'NUSA' ? 'rgba(90,160,255,0.28)' : 'rgba(255,255,255,0.10)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(p.x, p.y, p.r * 1.35, 0, Math.PI * 2); g.fill();
    const tex = textureFor(p, world.mode);
    g.drawImage(tex, p.x - p.r - 4, p.y - p.r - 4);
    if (p.kind === 'ringed') drawRingFront(g, p);
  }
  drawShip(g, world, t);
  // Label nama + harga (dengan celah anti-sentuh).
  for (const p of world.planets) drawPlanetLabel(g, p);
  for (const p of world.planets) drawPriceTag(g, world, p);
  // Indikator jarak ke target — disembunyikan saat overlay pasar/peta terbuka
  // (teksnya akan tertutup panel), digeser ke kanan (x 880) supaya tidak
  // menabrak label harga NILA di x 520 (gerbang anti-tumpang v3).
  const s = world.ship;
  if (world.view === 'fly' && s.target && !s.docked) {
    const target = planetById(world, s.target);
    g.fillStyle = '#eaf3ff';
    g.font = 'bold 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`RUTE → ${target.name} • ${Math.round(distanceToTarget(world))} km • BAHAN BAKAR −6`, 880, 584);
    g.textAlign = 'left';
  }
  if (world.view === 'fly' && s.docked) {
    const p = planetById(world, s.docked);
    g.fillStyle = '#ffd76a';
    g.font = 'bold 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`▼ BERLABUH DI ${p.name} — tekan M untuk pasar, D untuk lepas landas`, 880, 584);
    g.textAlign = 'left';
  }
  g.restore();

  drawTopBar(g, world);
  drawLogPanel(g, world);
  drawContractCard(g, world);
  drawControlsBar(g, world);
  drawTicker(g, world);
  if (world.view === 'market') drawMarketOverlay(g, world);
  if (world.view === 'map') {
    g.fillStyle = 'rgba(2,5,12,0.35)';
    g.fillRect(0, 52, 1280, 24);
    g.fillStyle = '#ffd76a';
    g.font = 'bold 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('PETA BINTANG — 6 KOLONI • GARIS EMAS = RUTE DAGANG • MAKIN JAUH MAKIN UNTUNG', 640, 69);
    g.textAlign = 'left';
  }
}
