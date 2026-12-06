// world.js — data dunia Jalur Koloni: 6 planet, barang dagang, kontrak,
// dan state awal permainan. Satu-satunya tempat definisi peta bintang.
import { WORLD_SEED } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Jarak label dari tepi planet (px) — gerbang anti-sentuh v3: label nama di atas
// planet, label harga di bawah planet, tidak pernah menempel tepi.
export const LABEL_GAP = 30;
export const TAG_GAP = 34;

export function makePlanets() {
  return [
    { id: 'NUSA',  name: 'PELABUHAN NUSA', x: 770, y: 348, r: 112, seed: 11, kind: 'ocean',
      colors: ['#7ec8ff', '#2f7fe0', '#123f7d'], good: 'BERAS', price: 21, labelDy: 30,
      blurb: 'Koloni biru — pelabuhan utama, gudang beras penuh.' },
    { id: 'EMAS',  name: 'EMAS',           x: 370, y: 180, r: 62,  seed: 23, kind: 'desert',
      colors: ['#ffe9a8', '#f2b63d', '#8a5a12'], good: 'BERAS', price: 17, labelDy: 30,
      blurb: 'Planet emas — beras termurah se-sistem, panen melimpah.' },
    { id: 'EMBUN', name: 'STASIUN EMBUN',  x: 920, y: 200, r: 50,  seed: 37, kind: 'ringed',
      colors: ['#b8f5c8', '#3fae62', '#14532a'], good: 'ES',    price: 31, labelDy: 58, labelDx: -12,
      blurb: 'Planet hijau bercincin es — stasiun embun di orbitnya.' },
    { id: 'BARA',  name: 'BARA',           x: 176, y: 468, r: 48,  seed: 41, kind: 'volcanic',
      colors: ['#ffb08a', '#e0492f', '#5f130a'], good: 'BESI',  price: 42, labelDy: 30,
      blurb: 'Planet bara — tambang besi, lava mengalir di ngarai.' },
    { id: 'KAPAS', name: 'KAPAS',          x: 1088, y: 462, r: 44,  seed: 53, kind: 'ice',
      colors: ['#ffffff', '#cfe6f2', '#6d8ea6'], good: 'ES',    price: 26, labelDy: 30,
      blurb: 'Planet kapas — hamparan es putih, depot air minum.' },
    { id: 'NILA',  name: 'NILA',           x: 520, y: 512, r: 42,  seed: 67, kind: 'gas',
      colors: ['#d9b8ff', '#7a4fd0', '#2c1660'], good: 'REMPAH', price: 58, labelDy: 30,
      blurb: 'Planet nila — kabut ungu, rempah langka di awannya.' },
  ];
}

export const GOODS = [
  { name: 'BERAS',  base: 20, unit: 'karung' },
  { name: 'BESI',   base: 44, unit: 'batang' },
  { name: 'ES',     base: 28, unit: 'balok' },
  { name: 'REMPAH', base: 55, unit: 'peti' },
];

// Harga pasar per planet: harga jual di planet itu (murah = beli, mahal = jual).
export function priceTable(planets) {
  const rows = [];
  for (const p of planets) {
    for (const g of GOODS) {
      const spread = ((p.seed * 7 + g.base * 3) % 17) - 8;
      // Harga barang utama planet = harga patokan planet (tag, ticker, pasar sama).
      const price = g.name === p.good ? p.price : Math.max(9, g.base + spread);
      rows.push({ planet: p.id, good: g.name, price });
    }
  }
  return rows;
}

export function makeContract() {
  return {
    id: 'K-014',
    title: 'KONTRAK K-014 — ANTAR BERAS',
    from: 'PELABUHAN NUSA',
    to: 'EMAS',
    good: 'BERAS',
    qty: 12,
    pay: 120,
    status: 'TERKIRIM',
    note: '12 karung beras sampai utuh. Bonus rute cepat +15 kredit.',
  };
}

export function createWorld(mode) {
  const planets = makePlanets();
  return {
    mode, // 'day' | 'night'
    seed: WORLD_SEED,
    time: 0,
    sol: 14,
    fuel: 82,
    fuelMax: 100,
    credits: 1240,
    cargo: { BERAS: 12, BESI: 0, ES: 4, REMPAH: 0 },
    cargoMax: 24,
    planets,
    prices: priceTable(planets),
    contract: makeContract(),
    log: [
      { sol: 14, text: 'DITEMUKAN: ladang beras liar di EMAS — panen +12 karung.' },
      { sol: 14, text: 'SCAN EMBUN: cincin es mengandung air murni, depot baru.' },
      { sol: 13, text: 'WARP NUSA → EMAS: 3,2 detik, bahan bakar −6.' },
      { sol: 13, text: 'DITEMUKAN: reruntuhan stasiun tua di orbit BARA.' },
    ],
    ship: {
      x: 452, y: 332, vx: 0, vy: 0, angle: 0.35,
      thrust: 0, warp: true, docked: null, target: 'EMAS',
    },
    view: 'fly', // fly | market | map
    scanPulse: 0,
    tickerOffset: 0,
    paused: false,
    discoveries: 3,
    delivered: 1,
  };
}

export function planetById(world, id) {
  return world.planets.find((p) => p.id === id);
}

// Rute dagang tetap: NUSA jadi hub, garis emas menghubungkan semua koloni.
export const TRADE_ROUTES = [
  ['NUSA', 'EMAS'], ['NUSA', 'EMBUN'], ['NUSA', 'BARA'],
  ['NUSA', 'KAPAS'], ['NUSA', 'NILA'], ['EMAS', 'BARA'], ['EMBUN', 'KAPAS'],
];

export function cargoUsed(world) {
  return Object.values(world.cargo).reduce((a, b) => a + b, 0);
}
