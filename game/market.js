// market.js — harga, beli, jual, dan ticker harga JALUR KOLONI.
// Satu tugas: ekonomi. Harga tiap koloni = harga dasar × murah/mahal koloni itu,
// digoyang permintaan ber-seed tiap kunjungan. Beli murah, jual mahal —
// itulah seluruh permainan, dan pasarlah yang memutuskan kapan untung.

import { GOODS, COLONIES, colonyById, mulberry32 } from './colonies.js';

export const SEED = 5505;

// Harga awal tiap koloni: barang cheap -35%, dear +45%, sisanya harga dasar.
export function initialPrices() {
  const prices = {};
  for (const c of COLONIES) {
    prices[c.id] = {};
    for (const key of Object.keys(GOODS)) {
      let p = GOODS[key].base;
      if (key === c.cheap) p = Math.round(p * 0.65);
      if (key === c.dear) p = Math.round(p * 1.45);
      prices[c.id][key] = p;
    }
  }
  return prices;
}

// Tiap kunjungan ke sebuah koloni, permintaan lokal bergeser (seeded, deterministik):
// satu barang naik, satu turun. Harga lama dicatat untuk ticker.
export function shiftPricesOnVisit(prices, colonyId, visitCount) {
  const rng = mulberry32(SEED + visitCount * 97 + colonyId.length * 13);
  const keys = Object.keys(GOODS);
  const up = keys[Math.floor(rng() * keys.length)];
  let down = keys[Math.floor(rng() * keys.length)];
  if (down === up) down = keys[(keys.indexOf(up) + 2) % keys.length];
  const before = { ...prices[colonyId] };
  prices[colonyId][up] = Math.max(4, Math.round(prices[colonyId][up] * 1.22));
  prices[colonyId][down] = Math.max(4, Math.round(prices[colonyId][down] * 0.82));
  return { up, down, before };
}

export function priceAt(prices, colonyId, good) {
  return prices[colonyId][good];
}

// Beli: kredit cukup + muatan cukup. Kembalikan {ok, reason, cost}.
export function buyGood(state, colonyId, good, qty) {
  const price = priceAt(state.prices, colonyId, good);
  const cost = price * qty;
  if (state.credits < cost) return { ok: false, reason: 'KREDIT KURANG' };
  if (!canLoad(state, good, qty)) return { ok: false, reason: 'MUATAN PENUH' };
  state.credits -= cost;
  state.cargo[good] = (state.cargo[good] || 0) + qty;
  state.spent += cost;
  return { ok: true, cost, price };
}

// Jual: barang ada di muatan. Untung/rugi vs harga beli rata-rata dicatat ledger.
export function sellGood(state, colonyId, good, qty) {
  const have = state.cargo[good] || 0;
  if (have < qty) return { ok: false, reason: 'TIDAK ADA BARANG' };
  const price = priceAt(state.prices, colonyId, good);
  const gain = price * qty;
  state.cargo[good] = have - qty;
  state.credits += gain;
  state.earned += gain;
  return { ok: true, gain, price };
}

export function canLoad(state, good, qty) {
  return cargoWeight(state) + GOODS[good].weight * qty <= state.cargoCap;
}

export function cargoWeight(state) {
  let w = 0;
  for (const k of Object.keys(state.cargo)) w += GOODS[k].weight * state.cargo[k];
  return w;
}

export function cargoCount(state) {
  let n = 0;
  for (const k of Object.keys(state.cargo)) n += state.cargo[k];
  return n;
}

// Barang termurah untuk dibeli di koloni ini, dan termahal untuk dijual —
// petunjuk dagang yang ditampilkan di panel pasar.
// Ticker harga: satu baris teks berjalan untuk HUD — harga terbaru di koloni tujuan.
export function tickerLine(prices, colonyId) {
  const c = colonyById(colonyId);
  const parts = Object.keys(GOODS).map((k) => `${k} ${prices[colonyId][k]}`);
  return `${c.name.toUpperCase()} ▸ ${parts.join(' · ')}`;
}

export function marketTip(prices, colonyId) {
  const c = colonyById(colonyId);
  return { buyCheap: c.cheap, sellDear: c.dear, buyPrice: prices[colonyId][c.cheap], sellPrice: prices[colonyId][c.dear] };
}
