// texture.js — permukaan planet digambar sekali ke kanvas offscreen per planet:
// gradien bola, sabuk/kawah/benua, awan, dan (mode malam) lampu kota di sisi gelap.
import { makeRng, wobble } from './rng.js';

export function makePlanetTexture(planet, mode) {
  const size = planet.r * 2 + 8;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2, cy = size / 2, r = planet.r;
  const rng = makeRng(planet.seed * 1000 + 7);
  const [hi, mid, lo] = planet.colors;

  // Bola dasar: terang di kiri-atas, gelap di tepi (limb darkening).
  const grad = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  grad.addColorStop(0, hi); grad.addColorStop(0.55, mid); grad.addColorStop(1, lo);
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();

  if (planet.kind === 'ocean') {
    // Benua hijau-cokelat + gurun: gumpalan elips bergerigi.
    for (let i = 0; i < 9; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.55;
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.8;
      const w = r * (0.22 + rng() * 0.3), h = w * (0.5 + rng() * 0.4);
      g.fillStyle = rng() > 0.45 ? 'rgba(74,140,70,0.85)' : 'rgba(150,120,60,0.8)';
      g.beginPath(); g.ellipse(px, py, w, h, rng() * Math.PI, 0, Math.PI * 2); g.fill();
    }
    // Es kutub.
    g.fillStyle = 'rgba(240,248,255,0.9)';
    g.beginPath(); g.ellipse(cx, cy - r * 0.86, r * 0.42, r * 0.16, 0, 0, Math.PI * 2); g.fill();
  } else if (planet.kind === 'desert' || planet.kind === 'gas') {
    // Sabuk horizontal bergelombang.
    for (let i = 0; i < 7; i++) {
      const y = cy - r + (i + 0.5) * (2 * r / 7);
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(60,20,0,0.20)';
      g.lineWidth = r * 0.16; g.beginPath();
      for (let x = cx - r; x <= cx + r; x += 8) {
        const yy = y + wobble(planet.seed + i, x * 0.01, 1) * r * 0.06;
        x === cx - r ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
    if (planet.kind === 'gas') {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.ellipse(cx + r * 0.2, cy + r * 0.15, r * 0.3, r * 0.12, -0.3, 0, Math.PI * 2); g.fill();
    }
  } else if (planet.kind === 'volcanic') {
    // Kawah + aliran lava pijar.
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.8;
      g.fillStyle = 'rgba(40,8,4,0.55)';
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.05 + rng() * 0.09), 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(255,120,30,0.9)'; g.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      let x = cx - r * 0.7 + rng() * r * 0.4, y = cy - r * 0.5 + i * r * 0.45;
      g.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += r * 0.28; y += (rng() - 0.5) * r * 0.3; g.lineTo(x, y); }
      g.stroke();
    }
  } else if (planet.kind === 'ice') {
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.8;
      g.strokeStyle = 'rgba(90,140,180,0.5)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      g.lineTo(cx + Math.cos(a) * d + (rng() - 0.5) * r * 0.5, cy + Math.sin(a) * d + (rng() - 0.5) * r * 0.3); g.stroke();
    }
  } else if (planet.kind === 'ringed') {
    // Sabuk hutan + danau: bercak hijau tua dan biru.
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.6;
      g.fillStyle = rng() > 0.5 ? 'rgba(20,90,40,0.7)' : 'rgba(40,120,200,0.6)';
      g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.14 + rng() * 0.2), r * (0.08 + rng() * 0.12), rng() * Math.PI, 0, Math.PI * 2); g.fill();
    }
  }

  // Kawah kecil untuk semua jenis berbatu.
  if (planet.kind !== 'gas' && planet.kind !== 'ocean') {
    for (let i = 0; i < 8; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.75;
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.05, 0, Math.PI * 2); g.fill();
    }
  }

  // Awan: busur putih tembus pandang.
  const cloudN = planet.kind === 'ocean' ? 12 : 6;
  for (let i = 0; i < cloudN; i++) {
    const a = rng() * Math.PI * 2, d = rng() * r * 0.7;
    g.fillStyle = `rgba(255,255,255,${0.10 + rng() * 0.16})`;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.18 + rng() * 0.22), r * (0.05 + rng() * 0.06), rng() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  // Terminator: sisi malam digelapkan; mode malam = gelap lebih luas + lampu kota.
  const night = mode === 'night' ? 0.62 : 0.34;
  const term = g.createLinearGradient(cx - r, cy, cx + r * 0.6, cy);
  term.addColorStop(0, 'rgba(2,4,12,0)');
  term.addColorStop(1 - night, 'rgba(2,4,12,0)');
  term.addColorStop(1, `rgba(2,4,12,${mode === 'night' ? 0.88 : 0.55})`);
  g.fillStyle = term; g.fillRect(0, 0, size, size);

  if (mode === 'night') {
    // Lampu kota: titik emas di sisi malam, rapat di sekitar benua NUSA.
    const lights = planet.id === 'NUSA' ? 90 : 26;
    for (let i = 0; i < lights; i++) {
      const a = rng() * Math.PI * 2, d = r * (0.25 + rng() * 0.7);
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      if (px < cx + r * 0.1) continue; // hanya sisi malam (kanan)
      g.fillStyle = rng() > 0.7 ? 'rgba(255,220,140,0.95)' : 'rgba(255,190,90,0.8)';
      g.beginPath(); g.arc(px, py, 1 + rng() * 1.6, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();

  // Cincin untuk EMBUN: digambar terpisah di render (setengah di belakang planet).
  return c;
}

// Pijar warp: jejak cahaya emas di belakang kapal saat warp aktif.
export function warpGlowColor(mode) {
  return mode === 'night' ? 'rgba(255,190,80,0.85)' : 'rgba(255,210,110,0.7)';
}
