// log.js — LOG PENEMUAN: catatan apa yang ditemukan, dengan nomor Sol.
// Discovery mengubah langkah berikut: tiap temuan membuka petunjuk rute baru.
import { planetById } from './world.js';

export function addLog(world, text) {
  world.log.unshift({ sol: world.sol, text });
  if (world.log.length > 6) world.log.length = 6;
}

// Scan planet: jawaban langsung + temuan yang dicatat ke log.
export function scanPlanet(world, planetId) {
  const p = planetById(world, planetId);
  if (!p) return 'TIDAK ADA TARGET';
  world.scanPulse = 1;
  world.discoveries += 1;
  const finds = {
    NUSA: 'DITEMUKAN: dermaga tersembunyi di teluk utara NUSA — dok gratis.',
    EMAS: 'DITEMUKAN: ladang beras liar di EMAS — panen +12 karung.',
    EMBUN: 'DITEMUKAN: cincin es EMBUN mengandung air murni — depot baru.',
    BARA: 'DITEMUKAN: reruntuhan stasiun tua di orbit BARA — peta lama.',
    KAPAS: 'DITEMUKAN: gua es KAPAS menyimpan oksigen beku.',
    NILA: 'DITEMUKAN: rempah langka mekar di awan NILA — harga naik.',
  };
  addLog(world, finds[planetId] || `SCAN ${p.name}: tidak ada anomali.`);
  return finds[planetId] || 'SCAN SELESAI';
}

// Entri log terbaru (untuk baris status di bawah peta).
export function latestLog(world) {
  return world.log.length ? world.log[0].text : 'Belum ada penemuan.';
}
export function discoverySummary(world) {
  return `${world.discoveries} PENEMUAN • ${world.delivered} TERKIRIM`;
}
