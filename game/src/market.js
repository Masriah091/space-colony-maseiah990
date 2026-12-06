// market.js — harga, jual-beli, kontrak, dan teks ticker harga.
// Aturan dagang: beli murah di planet penghasil, jual mahal di planet yang butuh.
import { cargoUsed, planetById } from './world.js';

export function priceAt(world, planetId, good) {
  const row = world.prices.find((r) => r.planet === planetId && r.good === good);
  return row ? row.price : 20;
}

export function cheapestPlanet(world, good) {
  let best = null;
  for (const p of world.planets) {
    const price = priceAt(world, p.id, good);
    if (!best || price < best.price) best = { id: p.id, price };
  }
  return best;
}

export function buy(world, planetId, good, qty) {
  const price = priceAt(world, planetId, good);
  const cost = price * qty;
  if (world.credits < cost) return 'KREDIT KURANG';
  if (cargoUsed(world) + qty > world.cargoMax) return 'MUATAN PENUH';
  world.credits -= cost;
  world.cargo[good] = (world.cargo[good] || 0) + qty;
  return `BELI ${qty} ${good} @ ${price} — ${cost} kredit`;
}

export function sell(world, planetId, good, qty) {
  const have = world.cargo[good] || 0;
  if (have < qty) return 'MUATAN KURANG';
  const price = priceAt(world, planetId, good);
  world.credits += price * qty;
  world.cargo[good] = have - qty;
  return `JUAL ${qty} ${good} @ ${price} — +${price * qty} kredit`;
}

// Ticker harga penuh: semua barang di semua planet, berputar di strip bawah.
export function tickerText(world) {
  const parts = [];
  for (const p of world.planets) {
    const g = p.good;
    parts.push(`${p.name}: ${g} ${priceAt(world, p.id, g)}`);
  }
  parts.push('BERAS termurah di EMAS 17', 'BESI termahal di BARA 42', 'REMPAH langka di NILA 58');
  return parts.join('   •   ') + '   •   ';
}

// Margin rute: selisih harga jual vs beli untuk satu barang di dua planet.
export function routeMargin(world, good, fromId, toId) {
  return priceAt(world, toId, good) - priceAt(world, fromId, good);
}
export function completeContract(world) {
  const c = world.contract;
  if (c.status === 'TERKIRIM') return false;
  const have = world.cargo[c.good] || 0;
  if (have < c.qty) return false;
  world.cargo[c.good] = have - c.qty;
  world.credits += c.pay;
  c.status = 'TERKIRIM';
  world.delivered += 1;
  return true;
}

export function contractPlanet(world) {
  return planetById(world, 'EMAS');
}
