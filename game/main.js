// main.js — JALUR KOLONI v2: bootstrap, game state, input, the main loop and
// the staged screenshot scenes (?shot=cover|play|log|map).
// The game is deterministic: one fixed seed (9901), no unseeded randomness.
import { COLONIES, colonyById, nearestColony } from './colonies.js';
import { GOODS, GOOD_COLORS, priceTable, buyPrice, sellPrice } from './market.js';
import { createCargo, cargoAdd, cargoRemove, cargoUsed } from './cargo.js';
import { createStorm, burnFuel, inStorm } from './fuel.js';
import { createLedger, createLog, addLog } from './ledgerLog.js';
import { createHauler, doWarp, updateHauler } from './hauler.js';
import { buildSky, drawScene, mulberry32 } from './render.js';
import { initAudio, playWarp, playCoin, playStamp } from './audio.js';

export const SEED = 9901;

function createState() {
  const ship = createHauler(686, 416);
  ship.angle = Math.atan2(360 - 416, 430 - 686);
  ship.thrusting = true;
  ship.warpFlash = 0.18;
  ship.trail = [{ x1: 838, y1: 462, x2: 686, y2: 416, life: 0.85 }];
  const state = {
    seed: SEED,
    sky: buildSky(SEED),
    time: 0,
    sol: 18,
    credits: 742,
    fuel: 71,
    ship,
    colonies: COLONIES,
    storm: createStorm(),
    target: colonyById('nusa'),
    autopilot: true,
    docked: null,
    keys: new Set(),
    cargo: createCargo(),
    contracts: [
      { good: 'BERAS', qty: 6, dest: 'Nusa', sol: 20, pay: 324, gold: true },
      { good: 'OBAT', qty: 4, dest: 'Teratai', sol: 22, pay: 210, gold: false },
      { good: 'MESIN', qty: 3, dest: 'Rimba', sol: 24, pay: 410, gold: false },
      { good: 'REMPAH', qty: 4, dest: 'Embun', sol: 21, pay: 960, gold: true },
    ],
    log: createLog(),
    ledger: createLedger(),
    marketOpen: false,
    marketColony: null,
    view: 'game',
    visits: { padi: 0, garam: 0, nusa: 0, teratai: 0, embun: 0, rimba: 0 },
    stamp: 1,
    shot: null,
  };
  state.marketTable = (colony) => priceTable(colony, state.visits[colony.id] || 0, SEED);
  state.goodColor = (good) => GOOD_COLORS[good];
  return state;
}

// Buy one unit of the colony's cheap good (B), sell one unit of the most
// valuable good aboard (J). Only within 100 px of a colony.
function buyOne(state) {
  const c = nearestColony(state.ship.x, state.ship.y, 100);
  if (!c) return;
  const good = c.cheap || 'BERAS';
  const price = buyPrice(c, good, state.visits[c.id] || 0, SEED);
  if (state.credits < price || cargoUsed(state.cargo) >= 12) return;
  if (cargoAdd(state.cargo, good, 1) === 1) {
    state.credits -= price;
    playCoin();
    addLog(state, '> Sol ' + state.sol + ' — BELI 1 ' + good + ' di ' + c.short + ': -' + price + ' kredit.');
  }
}

function sellOne(state) {
  const c = nearestColony(state.ship.x, state.ship.y, 100);
  if (!c) return;
  let best = null;
  let bestPrice = 0;
  for (const g of GOODS) {
    if ((state.cargo[g] || 0) > 0) {
      const p = sellPrice(c, g, state.visits[c.id] || 0, SEED);
      if (p > bestPrice) { bestPrice = p; best = g; }
    }
  }
  if (!best) return;
  if (cargoRemove(state.cargo, best, 1) === 1) {
    state.credits += bestPrice;
    playCoin();
    addLog(state, '> Sol ' + state.sol + ' — JUAL 1 ' + best + ' di ' + c.short + ': +' + bestPrice + ' kredit.');
  }
}

// Deliver a contract when the ship docks carrying the goods: stamp it,
// pay the bonus, log it.
function checkDeliveries(state) {
  if (!state.docked) return;
  const dest = state.docked;
  for (const ct of state.contracts) {
    if (ct.done || ct.dest !== dest.short) continue;
    if ((state.cargo[ct.good] || 0) < ct.qty) continue;
    cargoRemove(state.cargo, ct.good, ct.qty);
    const onTime = state.sol <= ct.sol;
    const pay = onTime ? Math.round(ct.pay * 1.5) : ct.pay;
    state.credits += pay;
    ct.done = true;
    state.stamp = 1;
    playStamp();
    addLog(state, '> Sol ' + state.sol + ' — TERKIRIM ' + ct.qty + ' ' + ct.good + ' ke ' + ct.dest + ': +' + pay + ' kredit.');
  }
  state.contracts = state.contracts.filter((ct) => !ct.done);
}

// Staged scenes for the screenshots: fixed, deterministic frames.
function stageShot(state, shot) {
  state.shot = shot;
  if (shot === 'cover') {
    state.view = 'game';
    state.marketOpen = false;
    state.stamp = 1;
  } else if (shot === 'play') {
    state.view = 'game';
    state.ship.x = 318; state.ship.y = 482;
    state.ship.angle = Math.atan2(470 - 482, 250 - 318);
    state.ship.vx = 0; state.ship.vy = 0;
    state.ship.thrusting = false;
    state.ship.trail = [];
    state.ship.warpFlash = 0;
    state.target = colonyById('padi');
    state.autopilot = false;
    state.docked = colonyById('padi');
    state.marketOpen = true;
    state.marketColony = colonyById('padi');
    state.storm.x = 480; state.storm.y = 150; state.storm.r = 70;
    state.stamp = 0;
  } else if (shot === 'log') {
    state.view = 'ledger';
    state.marketOpen = false;
    state.stamp = 0;
  } else if (shot === 'map') {
    state.view = 'map';
    state.marketOpen = false;
    state.stamp = 0;
  }
}

function bindInput(state, canvas) {
  window.addEventListener('keydown', (e) => {
    initAudio();
    if (e.code === 'Space') { e.preventDefault(); if (doWarp(state)) playWarp(); }
    if (e.code === 'KeyM') state.view = state.view === 'map' ? 'game' : 'map';
    if (e.code === 'KeyL') state.view = state.view === 'ledger' ? 'game' : 'ledger';
    if (e.code === 'KeyB') buyOne(state);
    if (e.code === 'KeyJ') sellOne(state);
    if (e.code === 'Escape') { state.marketOpen = false; state.view = 'game'; }
    state.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => state.keys.delete(e.code));
  canvas.addEventListener('click', (e) => {
    initAudio();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (1280 / rect.width);
    const y = (e.clientY - rect.top) * (720 / rect.height);
    const c = nearestColony(x, y, 90);
    if (c) {
      state.target = c;
      state.autopilot = true;
      state.marketOpen = false;
      state.visits[c.id] = (state.visits[c.id] || 0) + 1;
    }
  });
  canvas.addEventListener('dblclick', () => {
    const c = nearestColony(state.ship.x, state.ship.y, 100);
    if (c) { state.marketOpen = true; state.marketColony = c; }
  });
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = createState();
  window.__game = state; // for debugging in the browser console
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) stageShot(state, shot);
  bindInput(state, canvas);
  if (shot) {
    // Staged screenshot: one fixed frame at t = 2.0 s, no animation loop.
    state.time = 2.0;
    drawScene(ctx, state, 2.0);
    document.title = 'JALUR KOLONI — ' + shot;
    return;
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    updateHauler(state, dt);
    burnFuel(state, dt, state.ship.thrusting, state.time);
    if (state.stamp > 0) state.stamp -= dt;
    checkDeliveries(state);
    drawScene(ctx, state, state.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
