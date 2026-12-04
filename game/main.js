// main.js — JALUR KOLONI: kapten kargo GEROBAK antar-koloni.
// Titik masuk game. Satu tugas: menggabungkan semua modul menjadi game yang
// bisa dimainkan — state, loop, input keyboard + mouse, suara, dan status
// screenshot deterministik (?shot=cover|play|log|map) untuk juri.

import { COLONIES, CONTRACTS, colonyById } from './colonies.js';
import { initialPrices, shiftPricesOnVisit, buyGood, sellGood, marketTip } from './market.js';
import { emptyCargo, deliverableContracts, deliverContract } from './cargo.js';
import { MAX_FUEL, START_FUEL, TOTAL_SOL, tickClock, refuel, stormDrain } from './fuel.js';
import { newShip, stepShip, autopilot, warpTo, isDocked, distanceToColony } from './hauler.js';
import { addLog, recordRoute, stampText } from './ledgerLog.js';
import { buildStars } from './starMap.js';
import { drawGame } from './render.js';

const SEED = 5505;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Mode screenshot: sembunyikan teks bantuan di bawah kanvas supaya kanvas
// 1280x720 pas di viewport dan tidak ada yang terpotong di atas.
if (new URLSearchParams(location.search).get('shot')) {
  const help = document.getElementById('help');
  if (help) help.style.display = 'none';
  document.body.style.alignItems = 'flex-start';
}

export function newState() {
  const state = {
    seed: SEED,
    credits: 500,
    fuel: START_FUEL,
    maxFuel: MAX_FUEL,
    sol: TOTAL_SOL,
    solUsed: 0,
    solTimer: 0,
    cargoCap: 12,
    cargo: emptyCargo(),
    spent: 0,
    earned: 0,
    prices: initialPrices(),
    visits: {},
    ship: newShip(COLONIES[0].x + 60, COLONIES[0].y + 40),
    target: COLONIES[2],
    dockedAt: null,
    lastDocked: COLONIES[0],
    distToTarget: 0,
    log: [],
    ledger: [],
    contracts: CONTRACTS.map((c) => ({ ...c, done: false })),
    stars: buildStars(SEED, 170),
    panel: null,
    banner: null,
    bannerSub: '',
    bannerT: 0,
    warpFlash: 0,
    warpFrom: null,
    gameOver: false,
    gameOverTitle: '',
    gameOverText: '',
    discoveredRimba: false,
    time: 0,
    shot: null,
  };
  addLog(state, 'GEROBAK berangkat dari Koloni Padi. KREDIT 500.', 'info');
  addLog(state, 'KONTRAK: 6 BERAS → Nusa, sebelum Sol 20.', 'contract');
  addLog(state, 'TIP: beli BERAS murah di Padi, jual mahal di Nusa.', 'tip');
  return state;
}

const state = newState();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(state, shot);

function showBanner(s, text, sub) {
  s.banner = text; s.bannerSub = sub || ''; s.bannerT = 0;
}

// Suara WebAudio synthesized — bip pendek, tanpa file aset.
let audioCtx = null;
function beep(freq, dur, type) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* suara opsional; game tetap jalan tanpa audio */ }
}

function dockCheck(s) {
  for (const c of COLONIES) {
    if (isDocked(s, c)) {
      if (!s.dockedAt || s.dockedAt.id !== c.id) {
        const prev = s.lastDocked;
        s.dockedAt = c;
        s.lastDocked = c;
        s.visits[c.id] = (s.visits[c.id] || 0) + 1;
        const shift = shiftPricesOnVisit(s.prices, c.id, s.visits[c.id]);
        addLog(s, `MERAPAT di ${c.name}. ${shift.up} naik, ${shift.down} turun.`, 'dock');
        if (prev && prev.id !== c.id) {
          recordRoute(s, prev.name, c.name, 'penerbangan antar-koloni', 0);
        }
        if (c.risk >= 2) stormDrain(s, c.risk);
        if (c.id === 'rimba' && !s.discoveredRimba) {
          s.discoveredRimba = true;
          showBanner(s, '★ KOLONI TERPENCIL DITEMUKAN ★', 'Rimba Jauh minta 3 REMPAH — bayaran 900 kr!');
          addLog(s, 'DISCOVERY: Koloni Rimba Jauh ditemukan! Kontrak REMPAH 900 kr.', 'discovery');
          beep(880, 0.3, 'triangle');
        } else {
          beep(520, 0.12, 'sine');
        }
        const ready = deliverableContracts(s, c.id);
        if (ready.length > 0) {
          showBanner(s, '★ KONTRAK SIAP DIANTAR ★', 'Tekan K untuk serahkan barang di pasar (M).');
        }
      }
      return;
    }
  }
  s.dockedAt = null;
}

function deliverReady(s) {
  if (!s.dockedAt) return;
  const ready = deliverableContracts(s, s.dockedAt.id);
  if (ready.length === 0) { addLog(s, 'Belum ada kontrak yang bisa diserahkan di sini.', 'info'); return; }
  for (const k of ready) {
    const res = deliverContract(s, k);
    recordRoute(s, k.from, s.dockedAt.name, `kontrak ${k.good}×${k.qty}`, res.pay);
    showBanner(s, stampText(k), `${k.text} — dibayar ${res.pay} kr`);
    addLog(s, `${stampText(k)}: ${k.text} — ${res.pay} kr.`, 'delivery');
    beep(990, 0.25, 'triangle');
  }
}
// main.js — bagian 2: input, loop, status screenshot.
const keys = { up: false, left: false, right: false };

window.addEventListener('keydown', (e) => {
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.up = true;
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = true;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = true;
  if (e.key === ' ') {
    e.preventDefault();
    if (state.target && !state.gameOver) {
      const res = warpTo(state, state.target);
      if (res.ok) {
        addLog(state, `WARP ke ${state.target.name} — fuel -${res.cost}.`, 'warp');
        showBanner(state, '≫ WARP ≪', `Melompat menuju ${state.target.name}`);
        beep(300, 0.3, 'sawtooth');
      } else {
        addLog(state, `Warp gagal: ${res.reason}.`, 'info');
      }
    }
  }
  if (e.key === 'm' || e.key === 'M') {
    if (state.dockedAt) { state.panel = state.panel === 'market' ? null : 'market'; }
    else if (state.panel === 'map') state.panel = null;
    else state.panel = 'map';
  }
  if (e.key === 'l' || e.key === 'L') state.panel = state.panel === 'ledger' ? null : 'ledger';
  if (e.key === 'k' || e.key === 'K') deliverReady(state);
  if (e.key === 'r' || e.key === 'R') {
    if (state.gameOver) location.reload();
    else if (state.dockedAt) {
      const res = refuel(state);
      if (res.ok) { addLog(state, `Isi fuel penuh di ${state.dockedAt.name} — ${res.cost} kr.`, 'fuel'); beep(440, 0.12, 'sine'); }
      else addLog(state, `Isi fuel gagal: ${res.reason}.`, 'info');
    }
  }
  if (e.key === 'b' || e.key === 'B') tradeSelected(1);
  if (e.key === 'j' || e.key === 'J') tradeSelected(-1);
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.up = false;
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = false;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = false;
});

// Beli (+1) atau jual (-1) barang termurah/termahal di koloni tempat merapat.
function tradeSelected(dir) {
  if (!state.dockedAt || state.gameOver) return;
  const tip = marketTip(state.prices, state.dockedAt.id);
  if (dir > 0) {
    const res = buyGood(state, state.dockedAt.id, tip.buyCheap, 1);
    if (res.ok) { addLog(state, `BELI 1 ${tip.buyCheap} di ${state.dockedAt.name} — ${res.cost} kr.`, 'trade'); beep(660, 0.1, 'sine'); }
    else addLog(state, `Beli gagal: ${res.reason}.`, 'info');
  } else {
    const res = sellGood(state, state.dockedAt.id, tip.sellDear, 1);
    if (res.ok) { addLog(state, `JUAL 1 ${tip.sellDear} di ${state.dockedAt.name} — +${res.gain} kr.`, 'trade'); beep(760, 0.1, 'sine'); }
    else addLog(state, `Jual gagal: ${res.reason}.`, 'info');
  }
}

// Klik koloni = autopilot ke sana. Klik pasar saat merapat = buka pasar.
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (1280 / rect.width);
  const y = (e.clientY - rect.top) * (720 / rect.height);
  let best = null, bd = 1e9;
  for (const c of COLONIES) {
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < bd) { bd = d; best = c; }
  }
  if (best && bd < 60) {
    state.target = best;
    state.panel = null;
    addLog(state, `Kursus: ${best.name}. Autopilot jalan.`, 'info');
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shot) tick(dt);
  drawGame(ctx, state, state.time);
  requestAnimationFrame(frame);
}

function tick(dt) {
  state.time += dt;
  if (state.banner) { state.bannerT += dt; if (state.bannerT > 3.2) state.banner = null; }
  if (state.warpFlash > 0) state.warpFlash = Math.max(0, state.warpFlash - dt * 1.5);
  if (state.gameOver) return;
  if (state.target) {
    state.distToTarget = distanceToColony(state, state.target);
    autopilot(state, state.target, dt);
    if (state.distToTarget < 46) state.target = null;
  } else {
    stepShip(state, keys, dt);
  }
  dockCheck(state);
  const timeUp = tickClock(state, dt);
  if (state.fuel <= 0) {
    state.gameOver = true;
    state.gameOverTitle = 'FUEL HABIS — GEROBAK TERDAMPAR';
    state.gameOverText = 'Kapal kehabisan fuel di tengah peta bintang. Isi fuel sebelum berangkat jauh!';
  } else if (timeUp) {
    state.gameOver = true;
    state.gameOverTitle = 'WAKTU HABIS — MUSIM DAGANG SELESAI';
    state.gameOverText = 'Sol 24 berakhir. Buku besar ditutup — berapa untungmu?';
  }
}
// main.js — bagian 3: status screenshot deterministik (?shot=...).
// Tiap status me-render satu frame gameplay NYATA dari kode game yang sama —
// bukan komposit. Waktu dibekukan (t tetap) supaya screenshot bisa diulang.
function applyShot(s, shot) {
  s.shot = shot;
  s.time = 2.4; // waktu beku: bintang + api thrust sama di tiap run
  if (shot === 'cover') {
    // VARIAN A (pemenang duel): GEROBAK melaju dengan thrust ke Pelabuhan Nusa,
    // HUD lengkap, log 3 baris, ticker harga, banner kontrak baru. Kapal,
    // jejak drift, dan 6 koloni semuanya terlihat — terbaca di 300px.
    s.ship.x = 430; s.ship.y = 330;
    s.ship.vx = 90; s.ship.vy = -20;
    s.ship.angle = -0.35;
    s.ship.thrusting = true;
    s.ship.trail = [];
    for (let i = 0; i < 22; i++) s.ship.trail.push({ x: 430 - i * 7, y: 330 + i * 2.4, a: 0.5 - i * 0.02 });
    s.target = COLONIES[2];
    s.distToTarget = 262;
    s.credits = 742;
    s.fuel = 71;
    s.cargo = { BERAS: 6, GARAM: 0, OBAT: 2, MESIN: 0, REMPAH: 0 };
    s.spent = 96; s.earned = 338;
    s.sol = 18; s.solUsed = 6;
    s.log = [
      { text: 'KONTRAK: 6 BERAS → Nusa, sebelum Sol 20.', kind: 'contract', sol: 6 },
      { text: 'BELI 6 BERAS di Koloni Padi — 48 kr (murah!).', kind: 'trade', sol: 5 },
      { text: 'GEROBAK berangkat dari Koloni Padi. KREDIT 500.', kind: 'info', sol: 0 },
    ];
    s.ledger = [{ from: 'Koloni Padi', to: 'Pelabuhan Nusa', note: 'penerbangan antar-koloni', profit: 0, sol: 5 }];
    showBanner(s, '★ KONTRAK BARU ★', 'Antar 6 BERAS ke Nusa — bonus bila tepat waktu');
    s.bannerT = 1.2;
    s.panel = null;
  } else if (shot === 'play') {
    // Aksi: warp menuju Koloni Rimba Jauh, badai surya, discovery mendarat.
    s.ship.x = 700; s.ship.y = 470;
    s.ship.vx = 60; s.ship.vy = 40;
    s.ship.angle = 0.5;
    s.ship.thrusting = true;
    s.ship.trail = [];
    for (let i = 0; i < 22; i++) s.ship.trail.push({ x: 700 - i * 6, y: 470 - i * 4, a: 0.5 - i * 0.02 });
    s.target = COLONIES[5];
    s.distToTarget = 148;
    s.warpFlash = 0.85;
    s.credits = 1180;
    s.fuel = 44;
    s.cargo = { BERAS: 0, GARAM: 2, OBAT: 0, MESIN: 1, REMPAH: 3 };
    s.spent = 410; s.earned = 1090;
    s.sol = 11; s.solUsed = 13;
    s.discoveredRimba = true;
    s.log = [
      { text: 'DISCOVERY: Rimba Jauh ditemukan! Kontrak REMPAH 900 kr.', kind: 'discovery', sol: 13 },
      { text: 'WARP ke Koloni Rimba Jauh — fuel -18.', kind: 'warp', sol: 13 },
      { text: 'JUAL 2 MESIN di Koloni Teratai — +232 kr.', kind: 'trade', sol: 12 },
    ];
    showBanner(s, '★ KOLONI TERPENCIL DITEMUKAN ★', 'Rimba Jauh minta 3 REMPAH — bayaran 900 kr!');
    s.bannerT = 1.2;
    s.panel = null;
  } else if (shot === 'log') {
    // Buku besar terbuka: kapal merapat di Pelabuhan Nusa, kontrak terkirim.
    s.ship.x = COLONIES[2].x + 52; s.ship.y = COLONIES[2].y + 30;
    s.ship.angle = -2.2;
    s.dockedAt = COLONIES[2];
    s.target = null;
    s.credits = 1264;
    s.fuel = 92;
    s.cargo = { BERAS: 0, GARAM: 4, OBAT: 0, MESIN: 0, REMPAH: 0 };
    s.spent = 210; s.earned = 974;
    s.sol = 15; s.solUsed = 9;
    s.log = [
      { text: '★ TERKIRIM — TEPAT WAKTU: 6 BERAS → Nusa — 325 kr.', kind: 'delivery', sol: 9 },
      { text: 'MERAPAT di Pelabuhan Nusa. OBAT naik, BERAS turun.', kind: 'dock', sol: 9 },
      { text: 'JUAL 6 BERAS di Pelabuhan Nusa — +174 kr.', kind: 'trade', sol: 9 },
    ];
    s.ledger = [
      { from: 'Koloni Padi', to: 'Pelabuhan Nusa', note: 'kontrak BERAS×6', profit: 325, sol: 9 },
      { from: 'Stasiun Garam', to: 'Koloni Padi', note: 'jual GARAM×4', profit: 96, sol: 7 },
      { from: 'Koloni Padi', to: 'Stasiun Garam', note: 'beli BERAS×6', profit: -48, sol: 5 },
    ];
    s.contracts[0].done = true; s.contracts[0].paid = 325; s.contracts[0].onTime = true;
    s.panel = 'ledger';
  } else if (shot === 'map') {
    // Peta penuh: semua rute, 6 koloni, kapal di tengah perjalanan jauh.
    s.ship.x = 820; s.ship.y = 380;
    s.ship.vx = 70; s.ship.vy = 10;
    s.ship.angle = -0.2;
    s.ship.thrusting = true;
    s.ship.trail = [];
    for (let i = 0; i < 22; i++) s.ship.trail.push({ x: 820 - i * 7, y: 380 - i * 1.2, a: 0.5 - i * 0.02 });
    s.target = COLONIES[5];
    s.distToTarget = 288;
    s.credits = 940;
    s.fuel = 58;
    s.cargo = { BERAS: 0, GARAM: 0, OBAT: 3, MESIN: 0, REMPAH: 0 };
    s.sol = 14; s.solUsed = 10;
    s.log = [
      { text: 'Kursus: Koloni Rimba Jauh. Autopilot jalan.', kind: 'info', sol: 10 },
      { text: 'JUAL 3 OBAT di Pelabuhan Nusa — +261 kr.', kind: 'trade', sol: 9 },
      { text: 'MERAPAT di Pelabuhan Nusa. GARAM naik, MESIN turun.', kind: 'dock', sol: 9 },
    ];
    s.panel = 'map';
  }
  // Setelah preset, banner tidak memudar (t beku) — bannerT sudah diset di atas.
}

requestAnimationFrame(frame);
