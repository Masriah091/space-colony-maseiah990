// cargo.js — the GEROBAK's hold: 12 slots, per-good counts, load/unload.
// One job: what the ship carries. Prices live in market.js.
import { GOODS } from './market.js';

export const CARGO_MAX = 12;

export function createCargo() {
  return { BERAS: 6, OBAT: 2, GARAM: 0, MESIN: 0, REMPAH: 0 };
}

export function cargoUsed(cargo) {
  let n = 0;
  for (const g of GOODS) n += cargo[g] || 0;
  return n;
}

export function cargoFree(cargo) {
  return CARGO_MAX - cargoUsed(cargo);
}

// Short manifest line for the HUD: "BERASx6 OBATx2".
export function cargoSummary(cargo) {
  const parts = [];
  for (const g of GOODS) if (cargo[g] > 0) parts.push(g + 'x' + cargo[g]);
  return parts.length ? parts.join(' ') : 'KOSONG';
}

export function cargoAdd(cargo, good, n) {
  const room = cargoFree(cargo);
  const take = Math.max(0, Math.min(n, room));
  cargo[good] = (cargo[good] || 0) + take;
  return take;
}

export function cargoRemove(cargo, good, n) {
  const have = cargo[good] || 0;
  const give = Math.max(0, Math.min(n, have));
  cargo[good] = have - give;
  return give;
}
