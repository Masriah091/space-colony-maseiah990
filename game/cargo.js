// cargo.js — muatan kapal GEROBAK.
// Satu tugas: apa yang ada di palka, berapa beratnya, dan kontrak mana yang
// sudah terpenuhi begitu kapal merapat di koloni tujuan. Muat / bongkar di sini,
// hitung untung di ledgerLog.js.

import { GOODS } from './colonies.js';

export function emptyCargo() {
  return { BERAS: 0, GARAM: 0, OBAT: 0, MESIN: 0, REMPAH: 0 };
}

// Daftar isi palka untuk HUD: hanya barang yang jumlahnya > 0.
export function cargoList(state) {
  return Object.keys(state.cargo)
    .filter((k) => state.cargo[k] > 0)
    .map((k) => ({ good: k, qty: state.cargo[k], label: GOODS[k].label }));
}

// Kontrak yang bisa diserahkan di koloni ini: barang + jumlah sudah di palka.
// Isi palka dari pasar: beli 1 unit — dipakai tombol BELI di panel pasar.
export function loadOne(state, good) {
  state.cargo[good] = (state.cargo[good] || 0) + 1;
}

// Bongkar 1 unit — dipakai tombol JUAL di panel pasar.
export function unloadOne(state, good) {
  if ((state.cargo[good] || 0) > 0) state.cargo[good] -= 1;
}

export function deliverableContracts(state, colonyId) {
  return state.contracts.filter(
    (c) => !c.done && c.to === colonyId && (state.cargo[c.good] || 0) >= c.qty,
  );
}

// Serahkan kontrak: barang keluar dari palka, bayaran masuk, stamp TERKIRIM.
// Tepat waktu (sol tersisa >= 0 saat deadline) = bayaran penuh + bonus 25%.
// Terlambat = setengah bayaran, tanpa bonus.
export function deliverContract(state, contract) {
  state.cargo[contract.good] -= contract.qty;
  const onTime = state.sol >= 0 && state.solUsed <= contract.deadlineSol;
  const pay = onTime ? Math.round(contract.pay * 1.25) : Math.round(contract.pay * 0.5);
  state.credits += pay;
  state.earned += pay;
  contract.done = true;
  contract.paid = pay;
  contract.onTime = onTime;
  return { pay, onTime };
}
