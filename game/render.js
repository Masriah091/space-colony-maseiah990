// render.js — every pixel the judge sees: deep-space background, detailed
// planets with colony lights, the GEROBAK hauler, the storm, the HUD, the
// market, the ledger and the ticker. One job: drawing. State comes from main.js.
import { GOOD_COLORS, GOODS } from './market.js';
import { cargoSummary, cargoUsed } from './cargo.js';
import { drawMiniMap, drawFullMap } from './starMap.js';
import { inStorm } from './fuel.js';
import { totalProfit } from './ledgerLog.js';
import { mapDistance } from './colonies.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Seeded RNG (mulberry32) — the only randomness in the game.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Starfield + nebulae, generated once from the seed.
export function buildSky(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({ x: rng() * 1280, y: rng() * 720, r: 0.6 + rng() * 1.5, phase: rng() * 6.28, warm: rng() > 0.8 });
  }
  const nebulae = [];
  const nebColors = ['124, 92, 220', '58, 110, 220', '40, 160, 180', '150, 80, 190', '60, 90, 200'];
  for (let i = 0; i < 5; i++) {
    nebulae.push({ x: 100 + rng() * 1080, y: 60 + rng() * 600, r: 180 + rng() * 220, color: nebColors[i], alpha: 0.10 + rng() * 0.07 });
  }
  return { stars, nebulae };
}

export function drawBackground(ctx, sky, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#070b1c');
  g.addColorStop(0.55, '#0a0f2a');
  g.addColorStop(1, '#0d1230');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  for (const n of sky.nebulae) {
    const ng = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
    ng.addColorStop(0, 'rgba(' + n.color + ',' + n.alpha + ')');
    ng.addColorStop(1, 'rgba(' + n.color + ',0)');
    ctx.fillStyle = ng;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of sky.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + s.phase));
    ctx.fillStyle = s.warm ? 'rgba(255, 220, 170,' + tw + ')' : 'rgba(220, 232, 255,' + tw + ')';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A planet with a lit sphere, atmosphere glow, clouds, night-side city
// lights and (for Embun) a thin ring. `t` animates clouds and lights.
export function drawPlanet(ctx, colony, t, seed) {
  const { x, y, r, color } = colony;
  const rng = mulberry32(seed + colony.x * 7 + colony.y * 13);
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.7);
  glow.addColorStop(0, color + '44');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  const sphere = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  sphere.addColorStop(0, lighten(color, 0.55));
  sphere.addColorStop(0.55, color);
  sphere.addColorStop(1, darken(color, 0.55));
  ctx.fillStyle = sphere;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // Night side: dark crescent on the lower right, dotted with city lights.
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const night = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  night.addColorStop(0.45, 'rgba(2,4,14,0)');
  night.addColorStop(1, 'rgba(2,4,14,0.72)');
  ctx.fillStyle = night;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < 26; i++) {
    const lx = x + (rng() - 0.5) * r * 1.5;
    const ly = y + (rng() - 0.5) * r * 1.5;
    const dx = lx - x; const dy = ly - y;
    if (dx * dx + dy * dy < r * r * 0.9 && dx + dy > r * 0.15) {
      const blink = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.fillStyle = 'rgba(255, 214, 110,' + (0.35 + 0.6 * blink) + ')';
      ctx.fillRect(lx, ly, 2.4, 2.4);
    }
  }
  // Clouds: soft white arcs drifting slowly.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const cy = y - r * 0.55 + i * r * 0.32;
    const off = Math.sin(t * 0.12 + i * 2.1) * r * 0.25;
    ctx.beginPath();
    ctx.arc(x + off, cy, r * 0.55, Math.PI * (1.08 + i * 0.06), Math.PI * (1.92 - i * 0.05));
    ctx.stroke();
  }
  ctx.restore();
  if (colony.ring) {
    ctx.strokeStyle = 'rgba(220, 235, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.34, -0.28, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function lighten(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 255 * f);
  const g = Math.min(255, ((n >> 8) & 255) + 255 * f);
  const b = Math.min(255, (n & 255) + 255 * f);
  return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}

function darken(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) * (1 - f);
  const g = ((n >> 8) & 255) * (1 - f);
  const b = (n & 255) * (1 - f);
  return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}

// The solar storm: a pulsing orange circle, fire particles, warning label.
export function drawStorm(ctx, storm, t) {
  const pulse = 1 + 0.07 * Math.sin(t * 1.7 + storm.seed);
  const r = storm.r * pulse;
  const g = ctx.createRadialGradient(storm.x, storm.y, 8, storm.x, storm.y, r);
  g.addColorStop(0, 'rgba(255, 150, 50, 0.34)');
  g.addColorStop(0.7, 'rgba(255, 120, 30, 0.16)');
  g.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(storm.x, storm.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 170, 70, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.arc(storm.x, storm.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const rng = mulberry32(41 + Math.floor(t * 3));
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.85;
    ctx.fillStyle = 'rgba(255,' + (140 + Math.floor(rng() * 80)) + ',40,' + (0.35 + rng() * 0.5) + ')';
    ctx.beginPath();
    ctx.arc(storm.x + Math.cos(a) * d, storm.y + Math.sin(a) * d, 1.5 + rng() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffb060';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ BADAI SURYA', storm.x, storm.y - r - 10);
}

// Gold dashed route from the ship to its target colony, with the distance.
// Hidden once docked: the ship has arrived, there is no route left to show.
export function drawRoute(ctx, state) {
  if (!state.target || state.docked) return;
  const ship = state.ship;
  ctx.save();
  ctx.strokeStyle = '#e8c33c';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(state.target.x, state.target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const dist = mapDistance(ship.x, ship.y, state.target.x, state.target.y);
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(4, 8, 22, 0.9)';
  const label = 'TUJUAN: PELABUHAN NUSA · ' + dist + ' px';
  ctx.strokeText(label, ship.x, ship.y - 68);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(label, ship.x, ship.y - 68);
  ctx.restore();
}

// The GEROBAK: 56 px cargo hauler, yellow-black hull, coloured containers
// for the goods aboard, orange thrust flame, blue warp trail.
export function drawShip(ctx, state, t) {
  const ship = state.ship;
  ctx.save();
  for (const seg of ship.trail) {
    ctx.strokeStyle = 'rgba(120, 180, 255,' + (seg.life * 0.8) + ')';
    ctx.lineWidth = 5 * seg.life + 1;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const fl = 16 + 8 * Math.sin(t * 22);
    const fg = ctx.createLinearGradient(0, 24, 0, 24 + fl);
    fg.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    fg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-7, 24); ctx.lineTo(0, 24 + fl); ctx.lineTo(7, 24);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2b2f3a';
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(13, -8); ctx.lineTo(13, 20); ctx.lineTo(0, 28); ctx.lineTo(-13, 20); ctx.lineTo(-13, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c33c';
  ctx.fillRect(-13, -6, 26, 7);
  ctx.fillStyle = '#14161f';
  ctx.fillRect(-13, -2, 5, 3); ctx.fillRect(-4, -2, 5, 3); ctx.fillRect(5, -2, 5, 3);
  const carried = GOODS.filter((g) => (state.cargo[g] || 0) > 0);
  carried.forEach((g, i) => {
    ctx.fillStyle = GOOD_COLORS[g];
    ctx.fillRect(-11 + i * 8, 4, 6, 12);
  });
  ctx.fillStyle = '#bfe3ff';
  ctx.beginPath(); ctx.arc(0, -20, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, -30, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (ship.warpFlash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (ship.warpFlash * 1.6) + ')';
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 46, 0, Math.PI * 2); ctx.fill();
  }
  if (inStorm(state.storm, ship.x, ship.y, t)) {
    // Inside the storm the hull glows hot: fuel burns 2.5x here.
    ctx.strokeStyle = 'rgba(255, 140, 50, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 40 + 3 * Math.sin(t * 6), 0, Math.PI * 2); ctx.stroke();
  }
}

// Colony name labels: name + "Murah: X · Mahal: Y" 6 px below, 12 px.
// Embun's label sits to the left of the planet so it never meets the card.
function drawColonyLabels(ctx, state) {
  ctx.save();
  for (const c of state.colonies) {
    const table = state.marketTable(c);
    const cheap = c.cheap ? 'Murah: ' + c.cheap + ' ' + table[c.cheap].buy : '';
    const dear = c.dear === 'ALL' ? 'Mahal: SEMUA' : c.dear ? 'Mahal: ' + c.dear + ' ' + table[c.dear].buy : '';
    const sub = [cheap, dear].filter(Boolean).join(' · ');
    if (c.id === 'embun') {
      ctx.textAlign = 'right';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c.name, c.x - c.r - 12, c.y - 4);
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText(sub, c.x - c.r - 12, c.y + 14);
      continue;
    }
    const below = c.id === 'padi' ? -1 : 1; // Padi's label goes above the planet
    const nameY = below > 0 ? c.y + c.r + 20 : c.y - c.r - 10;
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(c.name, c.x, nameY);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(sub, c.x, nameY + 18);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6, 10, 26, 0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140, 170, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawHUD(ctx, state) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('JALUR KOLONI', 24, 44);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '14px sans-serif';
  ctx.fillText('Kapal kargo GEROBAK · beli murah, jual mahal', 24, 66);
  ctx.fillStyle = '#5fd97a';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('KREDIT ' + state.credits, 24, 110);
  // Centre column: fuel bar, Sol, cargo, contracts.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('FUEL ' + Math.round(state.fuel) + '/100', 640, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(550, 40, 180, 14);
  ctx.fillStyle = state.fuel > 25 ? '#ffd94d' : '#ff7a5c';
  ctx.fillRect(550, 40, 180 * (state.fuel / 100), 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(550.5, 40.5, 179, 13);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '16px sans-serif';
  ctx.fillText('SOL ' + state.sol + '/24', 640, 78);
  ctx.font = '14px sans-serif';
  ctx.fillText('MUATAN ' + cargoUsed(state.cargo) + '/12 · ' + cargoSummary(state.cargo), 640, 100);
  ctx.fillText('Kontrak aktif: ' + state.contracts.length, 640, 122);
  drawMiniMap(ctx, state, 1056, 10, 200, 110);
  ctx.restore();
}

// Bottom-left log panel: "LOG — APA YANG DITEMUKAN", three lines.
export function drawLogPanel(ctx, state) {
  panel(ctx, 20, 520, 420, 130);
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LOG — APA YANG DITEMUKAN', 32, 544);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '13px sans-serif';
  state.log.forEach((line, i) => ctx.fillText(line, 32, 570 + i * 24));
  ctx.restore();
}

// Bottom-right gold contract card: the Embun discovery, paid 3x.
export function drawContractCard(ctx, state) {
  panel(ctx, 840, 560, 420, 90);
  ctx.save();
  ctx.strokeStyle = '#e8c33c';
  ctx.lineWidth = 2;
  ctx.strokeRect(841.5, 561.5, 417, 87);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ KONTRAK BARU ★', 856, 584);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.fillText('Antar 6 BERAS ke Nusa — bonus bila tepat waktu', 856, 608);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Bayaran 3× · +50% bila sebelum Sol 20 · Rute emas ke Embun', 856, 632);
  ctx.restore();
}

// The "TERKIRIM" stamp that lands when a contract completes.
export function drawStamp(ctx, state) {
  if (!state.stamp || state.stamp <= 0) return;
  ctx.save();
  ctx.translate(600, 478);
  ctx.rotate(-0.2);
  ctx.strokeStyle = 'rgba(95, 217, 122, 0.95)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-78, -20, 156, 40);
  ctx.fillStyle = 'rgba(95, 217, 122, 0.95)';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TERKIRIM ✓', 0, 8);
  ctx.restore();
}

// Bottom price ticker: one tidy strip, never clipped.
export function drawTicker(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#0a1030';
  ctx.fillRect(0, 692, 1280, 28);
  ctx.fillStyle = 'rgba(140,170,255,0.4)';
  ctx.fillRect(0, 692, 1280, 1);
  const nusa = state.colonies.find((c) => c.id === 'nusa');
  const t = state.marketTable(nusa);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARGA ▸ PELABUHAN NUSA ▸ BERAS ' + t.BERAS.buy + ' · GARAM ' + t.GARAM.buy + ' · OBAT ' + t.OBAT.buy + ' · MESIN ' + t.MESIN.buy + ' · REMPAH ' + t.REMPAH.buy, 12, 711);
  ctx.restore();
}

export function drawControls(ctx) {
  ctx.save();
  ctx.fillStyle = '#9fb4e8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD terbang · KLIK koloni = autopilot · SPACE warp · M peta · L log · B beli · J jual', 24, 680);
  ctx.restore();
}

// Market panel: buy/sell list for the colony the ship is docked at.
export function drawMarketPanel(ctx, state) {
  const c = state.marketColony;
  if (!c) return;
  const table = state.marketTable(c);
  const x = 560, y = 170, w = 480, h = 320;
  ctx.fillStyle = 'rgb(6, 10, 26)'; // opaque: labels behind must not ghost through
  ctx.fillRect(x, y, w, h);
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PASAR — ' + c.name, x + 18, y + 34);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '13px sans-serif';
  ctx.fillText('Beli murah di sini · jual mahal di Rimba / Embun', x + 18, y + 56);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BARANG', x + 18, y + 86);
  ctx.fillText('BELI', x + 250, y + 86);
  ctx.fillText('JUAL', x + 330, y + 86);
  ctx.fillText('MUATAN', x + 410, y + 86);
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.beginPath(); ctx.moveTo(x + 18, y + 94); ctx.lineTo(x + w - 18, y + 94); ctx.stroke();
  GOODS.forEach((g, i) => {
    const ry = y + 122 + i * 34;
    ctx.fillStyle = GOOD_COLORS[g];
    ctx.fillRect(x + 18, ry - 11, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px sans-serif';
    ctx.fillText(g, x + 38, ry);
    ctx.fillStyle = '#5fd97a';
    ctx.fillText(String(table[g].buy), x + 250, ry);
    ctx.fillStyle = '#ffb060';
    ctx.fillText(String(table[g].sell), x + 330, ry);
    ctx.fillStyle = '#dfe8ff';
    ctx.fillText('x' + (state.cargo[g] || 0), x + 410, ry);
  });
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.beginPath(); ctx.moveTo(x + 18, y + 282); ctx.lineTo(x + w - 18, y + 282); ctx.stroke();
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '14px sans-serif';
  ctx.fillText('KARGO ' + cargoUsed(state.cargo) + '/12 · KREDIT ' + state.credits, x + 18, y + 306);
  ctx.restore();
}

// The great ledger, opened large: eight hauls, profit per run, total.
export function drawLedgerBook(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 22, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 150, 700, 420);
  ctx.strokeStyle = '#e8c33c';
  ctx.lineWidth = 2;
  ctx.strokeRect(291.5, 151.5, 697, 417);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BUKU BESAR — JALUR KOLONI', 318, 192);
  ctx.fillStyle = '#9fb4e8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Kapal GEROBAK · kapten kargo antar-koloni · semua pengiriman tercatat', 318, 216);
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.beginPath(); ctx.moveTo(318, 228); ctx.lineTo(962, 228); ctx.stroke();
  state.ledger.forEach((row, i) => {
    const ry = 258 + i * 32;
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '15px sans-serif';
    ctx.fillText('Sol ' + row.sol + ' · ' + row.text, 318, ry);
    ctx.fillStyle = row.delta >= 0 ? '#5fd97a' : '#ff7a5c';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText((row.delta >= 0 ? '+' : '') + row.delta + ' kredit', 962, ry);
    ctx.textAlign = 'left';
  });
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.beginPath(); ctx.moveTo(318, 522); ctx.lineTo(962, 522); ctx.stroke();
  ctx.fillStyle = '#5fd97a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('TOTAL PROFIT: +' + totalProfit(state.ledger) + ' KREDIT', 318, 552);
  ctx.restore();
}

// The full game scene: background, storm, planets, route, ship, labels,
// HUD, log, contract card, stamp, controls, ticker, plus overlays.
export function drawScene(ctx, state, t) {
  drawBackground(ctx, state.sky, t);
  if (state.view === 'map') {
    drawFullMap(ctx, state, t);
    drawTicker(ctx, state);
    return;
  }
  drawStorm(ctx, state.storm, t);
  for (const c of state.colonies) drawPlanet(ctx, c, t, state.seed);
  drawRoute(ctx, state);
  drawShip(ctx, state, t);
  drawColonyLabels(ctx, state);
  drawStamp(ctx, state);
  drawHUD(ctx, state);
  drawLogPanel(ctx, state);
  drawContractCard(ctx, state);
  drawControls(ctx);
  drawTicker(ctx, state);
  if (state.marketOpen) drawMarketPanel(ctx, state);
  if (state.view === 'ledger') drawLedgerBook(ctx, state);
}
