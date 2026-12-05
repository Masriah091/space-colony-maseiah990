// market.js — the trade economy: five goods, per-colony buy/sell prices,
// seeded price drift on every visit, and the buy/sell transactions.
// One job: money changing hands. Cargo counts live in cargo.js.

// Base prices in credits. A colony's table is base x its multiplier:
// cheap good x0.7, dear good x1.6, far colonies pay more for everything.
export const GOODS = ['BERAS', 'GARAM', 'OBAT', 'MESIN', 'REMPAH'];
export const BASE_PRICES = { BERAS: 24, GARAM: 26, OBAT: 42, MESIN: 114, REMPAH: 200 };
export const GOOD_COLORS = { BERAS: '#e8c33c', GARAM: '#e8e8e8', OBAT: '#5fd97a', MESIN: '#7fa8d9', REMPAH: '#c07fe0' };

// Seeded jitter for a colony on a given visit count: 0 on the first visit
// (the printed ticker prices), then +/-20% afterwards, deterministic.
export function visitJitter(colonyId, visits, seed) {
  if (visits <= 0) return 0;
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < colonyId.length; i++) h = (Math.imul(h, 31) + colonyId.charCodeAt(i)) >>> 0;
  h = (Math.imul(h, 131) + visits * 7919) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return ((h % 1000) / 1000 - 0.5) * 0.4;
}

export function colonyMultiplier(colony, good) {
  if (colony.id === 'nusa') return 0.7; // big port: everything cheap to buy
  if (colony.id === 'rimba') return 1.6; // far rim: everything dear
  if (colony.cheap === good) return 0.7;
  if (colony.dear === good || colony.dear === 'ALL') return 1.6;
  if (colony.id === 'embun') return 1.2; // remote station pays a premium
  return 1.0;
}

// Buy price of one unit of a good at a colony (credits, integer).
export function buyPrice(colony, good, visits, seed) {
  const m = colonyMultiplier(colony, good) * (1 + visitJitter(colony.id, visits, seed));
  return Math.max(1, Math.round(BASE_PRICES[good] * m));
}

// Sell price: the colony takes a 15% cut off its own buy price.
export function sellPrice(colony, good, visits, seed) {
  return Math.max(1, Math.round(buyPrice(colony, good, visits, seed) * 0.85));
}

// Full price table for a colony, in GOODS order.
export function priceTable(colony, visits, seed) {
  const table = {};
  for (const g of GOODS) table[g] = { buy: buyPrice(colony, g, visits, seed), sell: sellPrice(colony, g, visits, seed) };
  return table;
}
