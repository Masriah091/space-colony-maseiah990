// starMap.js — peta bintang JALUR KOLONI.
// Satu tugas: dunia yang terlihat. Bintang-bintang ber-seed, 6 koloni di tempatnya,
// garis rute antar koloni, zona badai surya di tepi jauh, dan peta mini.
// Peta menghadiahi yang pergi lebih jauh: koloni terjauh membayar paling besar.

import { COLONIES, mulberry32 } from './colonies.js';

export function buildStars(seed, count) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * 1280, y: 90 + rng() * 620,
      r: 0.6 + rng() * 1.7, tw: rng() * 6.28, sp: 0.4 + rng() * 1.2,
    });
  }
  return stars;
}

// Garis rute: dari koloni asal kapal ke semua koloni lain (jalur dagang).
// Rute ke koloni jauh digambar putus-putus — menandakan risiko + hadiah.
export function routeLines(fromColony) {
  return COLONIES.filter((c) => c.id !== fromColony.id).map((c) => ({
    x1: fromColony.x, y1: fromColony.y, x2: c.x, y2: c.y,
    far: c.risk >= 2, to: c.name,
  }));
}

// Zona badai surya: cincin di sekitar koloni berisiko tinggi.
export function stormZones() {
  return COLONIES.filter((c) => c.risk >= 2).map((c) => ({
    x: c.x, y: c.y, r: 78 + c.risk * 12, risk: c.risk,
  }));
}

// Peta mini (pojok kanan atas HUD): posisi kapal + koloni dalam kotak kecil.
// Koloni terjauh dari titik awal (Koloni Padi) — penanda "pergi lebih jauh = dibayar lebih".
export function farthestColony() {
  const padi = COLONIES[0];
  let best = null, bd = -1;
  for (const c of COLONIES) {
    const d = Math.hypot(c.x - padi.x, c.y - padi.y);
    if (d > bd) { bd = d; best = c; }
  }
  return best;
}

export function minimapPoints(state) {
  const pts = COLONIES.map((c) => ({ x: c.x / 1280, y: (c.y - 90) / 630, color: c.color, name: c.name }));
  const ship = { x: state.ship.x / 1280, y: (state.ship.y - 90) / 630 };
  return { points: pts, ship };
}
