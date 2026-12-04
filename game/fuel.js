// fuel.js — bahan bakar + waktu (Sol) JALUR KOLONI.
// Satu tugas: setiap keputusan rute punya harga. Thrust membakar fuel,
// warp membakar banyak sekaligus, dan Sol terus berjalan —
// kapal yang boros fuel atau lambat akan kehabisan keduanya sebelum untung.

export const MAX_FUEL = 100;
export const START_FUEL = 86;
export const TOTAL_SOL = 24;

// Biaya thrust per detik menahan tombol gas.
export function thrustBurnRate() { return 2.2; }

// Biaya warp = jarak / 14, dibulatkan ke atas, minimal 8 unit fuel.
export function warpCost(distance) {
  return Math.max(8, Math.ceil(distance / 14));
}

// Biaya terbang manual antar koloni (autopilot) = jarak / 40.
export function cruiseCost(distance) {
  return Math.ceil(distance / 40);
}

export function burnFuel(state, amount) {
  state.fuel = Math.max(0, state.fuel - amount);
  return state.fuel;
}

export function refuel(state) {
  const bought = MAX_FUEL - state.fuel;
  const cost = Math.round(bought * 1.5);
  if (state.credits < cost) return { ok: false, reason: 'KREDIT KURANG' };
  state.credits -= cost;
  state.fuel = MAX_FUEL;
  return { ok: true, cost, bought };
}

// Sol berjalan: 1 Sol = 20 detik permainan. Kembalikan true bila waktu habis.
export function tickClock(state, dtSeconds) {
  state.solTimer += dtSeconds;
  if (state.solTimer >= 20) {
    state.solTimer -= 20;
    state.sol -= 1;
    state.solUsed += 1;
  }
  return state.sol <= 0;
}

// Badai surya di jalur berisiko: tiap Sol, kapal di zona risk >= 2 kehilangan
// 3 fuel ekstra. Inilah harga pergi jauh — dan alasan hadiahnya lebih besar.
export function stormDrain(state, colonyRisk) {
  if (colonyRisk >= 2) burnFuel(state, 3);
}

export function timeLow(state) { return state.sol <= 5; }
