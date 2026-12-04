// colonies.js — data 6 koloni JALUR KOLONI + RNG ber-seed tetap (seed akun 5: 5505).
// Satu tugas: mendefinisikan dunia — siapa koloni itu, di mana, apa yang ia jual murah,
// dan seberapa berisiko jalurnya. Tidak ada logika dagang di sini; itu urusan market.js.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Barang dagangan: harga dasar (kredit per unit) + bobot kargo.
export const GOODS = {
  BERAS:  { base: 12,  weight: 1, label: 'Beras Padi' },
  GARAM:  { base: 18,  weight: 1, label: 'Garam Laut' },
  OBAT:   { base: 45,  weight: 1, label: 'Obat Herbal' },
  MESIN:  { base: 80,  weight: 2, label: 'Suku Cadang' },
  REMPAH: { base: 140, weight: 1, label: 'Rempah Langka' },
};

// Koloni: x,y dalam kanvas 1280x720. cheap = barang yang dijual murah di sini,
// dear = barang yang dibeli mahal di sini. risk 0 aman — 3 badai surya.
export const COLONIES = [
  { id: 'padi',   name: 'Koloni Padi',      x: 170,  y: 190, color: '#ffd166', cheap: 'BERAS',  dear: 'MESIN',  risk: 0, blurb: 'Lumbung padi orbit dalam. Aman, murah, ramai.' },
  { id: 'garam',  name: 'Stasiun Garam',    x: 420,  y: 170, color: '#f4f1de', cheap: 'GARAM',  dear: 'OBAT',   risk: 0, blurb: 'Tambang garam kristal. Jalan tenang.' },
  { id: 'nusa',   name: 'Pelabuhan Nusa',   x: 690,  y: 210, color: '#8ecae6', cheap: 'OBAT',   dear: 'BERAS',  risk: 1, blurb: 'Pelabuhan hub antar-koloni. Semua rute lewat sini.' },
  { id: 'teratai',name: 'Koloni Teratai',   x: 960,  y: 160, color: '#e07a9a', cheap: 'MESIN',  dear: 'GARAM',  risk: 1, blurb: 'Bengkel terapung. Mesin murah, antrean panjang.' },
  { id: 'embun',  name: 'Stasiun Embun',    x: 1090, y: 430, color: '#90e0a0', cheap: 'GARAM',  dear: 'REMPAH', risk: 2, blurb: 'Stasiun embun di tepi sabuk. Angin surya mulai terasa.' },
  { id: 'rimba',  name: 'Koloni Rimba Jauh',x: 640,  y: 580, color: '#c77dff', cheap: 'REMPAH', dear: 'OBAT',   risk: 3, blurb: 'Koloni terpencil. Minta REMPAH LANGKA, bayar besar.' },
];

// Jendela pengiriman: kontrak dibayar penuh hanya bila tiba sebelum batas Sol.
// Koloni terpencil (risk 3) selalu membawa kontrak barang langka bernilai besar.
export const CONTRACTS = [
  { id: 'k1', from: 'padi',  to: 'nusa',   good: 'BERAS',  qty: 6, pay: 260, deadlineSol: 20, text: 'Antar 6 BERAS Padi → Nusa' },
  { id: 'k2', from: 'garam', to: 'teratai', good: 'GARAM', qty: 4, pay: 320, deadlineSol: 16, text: 'Antar 4 GARAM Garam → Teratai' },
  { id: 'k3', from: 'teratai', to: 'rimba', good: 'REMPAH', qty: 3, pay: 900, deadlineSol: 12, text: 'Antar 3 REMPAH Teratai → Rimba Jauh' },
  { id: 'k4', from: 'nusa',  to: 'embun',  good: 'OBAT',   qty: 3, pay: 480, deadlineSol: 14, text: 'Antar 3 OBAT Nusa → Embun' },
];

export function colonyById(id) {
  return COLONIES.find((c) => c.id === id) || null;
}

// Jarak antar koloni (dipakai fuel.js untuk biaya perjalanan).
export function colonyDistance(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
