// hud.js — semua panel antarmuka: bar atas, LOG PENEMUAN, KARTU KONTRAK,
// bar kontrol bawah, strip ticker harga, overlay pasar & peta.
// Jarak dijaga: bar kontrol (596–652) dan ticker (660–712) dipisah celah 8 px.
import { BUTTONS, marketHint } from './input.js';
import { cargoUsed, planetById } from './world.js';
import { tickerText, priceAt } from './market.js';
import { discoverySummary } from './log.js';

export const TOP_H = 52;
export const CONTROLS_Y = 596;
export const TICKER_Y = 660;

function panel(g, x, y, w, h, fill, stroke) {
  g.fillStyle = fill;
  g.strokeStyle = stroke || 'rgba(140,190,255,0.35)';
  g.lineWidth = 1;
  g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill(); g.stroke();
}

function pill(g, x, y, text, fg, bg) {
  g.font = 'bold 13px system-ui, sans-serif';
  const w = g.measureText(text).width + 18;
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(x - w / 2, y - 11, w, 22, 11); g.fill();
  g.fillStyle = fg;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + 0.5);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  return w;
}

function wrap(g, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawTopBar(g, world) {
  g.fillStyle = world.mode === 'night' ? '#070b1a' : '#0a1226';
  g.fillRect(0, 0, 1280, TOP_H);
  g.fillStyle = 'rgba(140,190,255,0.25)';
  g.fillRect(0, TOP_H - 1, 1280, 1);
  g.fillStyle = '#ffd76a';
  g.font = 'bold 19px system-ui, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('JALUR KOLONI', 16, 27);
  g.fillStyle = '#9fc4ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText('PELABUHAN NUSA • SISTEM NUSA-7', 178, 27);
  const chips = [
    `BAHAN BAKAR ${Math.round(world.fuel)}/${world.fuelMax}`,
    `KREDIT ${world.credits.toLocaleString('en-US')}`,
    `MUATAN ${cargoUsed(world)}/${world.cargoMax} • BERAS ${world.cargo.BERAS}`,
    `SOL ${world.sol}`,
    discoverySummary(world),
  ];
  let x = 1264;
  g.font = 'bold 13px system-ui, sans-serif';
  for (let i = chips.length - 1; i >= 0; i--) {
    const w = g.measureText(chips[i]).width + 20;
    x -= w;
    g.fillStyle = 'rgba(30,60,110,0.85)';
    g.beginPath(); g.roundRect(x, 10, w, 32, 8); g.fill();
    g.strokeStyle = 'rgba(140,190,255,0.4)'; g.stroke();
    g.fillStyle = '#eaf3ff';
    g.fillText(chips[i], x + 10, 27);
    x -= 8;
  }
  g.textBaseline = 'alphabetic';
}

export function drawLogPanel(g, world) {
  panel(g, 14, 62, 288, 236, 'rgba(6,12,26,0.82)');
  g.fillStyle = '#ffd76a';
  g.font = 'bold 14px system-ui, sans-serif';
  g.fillText('LOG PENEMUAN', 28, 88);
  g.fillStyle = '#8fb8ef';
  g.font = '11px system-ui, sans-serif';
  g.fillText('apa yang ditemukan kapal GEROBAK', 28, 106);
  g.font = '12.5px system-ui, sans-serif';
  let y = 128;
  for (const entry of world.log.slice(0, 4)) {
    g.fillStyle = '#7fa8dd';
    g.fillText(`SOL ${entry.sol}`, 28, y);
    g.fillStyle = '#eaf3ff';
    const lines = wrap(g, entry.text, 252);
    for (const line of lines.slice(0, 2)) { y += 15; g.fillText(line, 28, y); }
    y += 12;
    if (y > 280) break;
  }
}

export function drawContractCard(g, world) {
  const c = world.contract;
  panel(g, 978, 62, 288, 218, 'rgba(6,12,26,0.82)');
  g.fillStyle = '#ffd76a';
  g.font = 'bold 14px system-ui, sans-serif';
  g.fillText('KARTU KONTRAK', 992, 88);
  g.fillStyle = '#eaf3ff';
  g.font = 'bold 15px system-ui, sans-serif';
  g.fillText(c.title, 992, 112);
  g.font = '13px system-ui, sans-serif';
  g.fillStyle = '#cfe2ff';
  g.fillText(`${c.from}  →  ${c.to}`, 992, 136);
  g.fillText(`${c.qty} ${c.good}  •  BAYAR ${c.pay} kredit`, 992, 158);
  g.fillStyle = '#8fb8ef';
  g.font = '12px system-ui, sans-serif';
  const note = wrap(g, c.note, 260);
  let y = 180;
  for (const line of note) { g.fillText(line, 992, y); y += 15; }
  // Stempel TERKIRIM: di dalam kartu, miring, tidak menutupi teks.
  g.save();
  g.translate(1150, 246); g.rotate(-0.2);
  g.strokeStyle = '#ffd76a'; g.lineWidth = 2.5;
  g.strokeRect(-58, -15, 116, 30);
  g.fillStyle = '#ffd76a';
  g.font = 'bold 15px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('TERKIRIM ✓', 0, 1);
  g.restore();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}

export function drawControlsBar(g, world) {
  panel(g, 14, CONTROLS_Y, 1252, 56, 'rgba(6,12,26,0.82)');
  for (const b of BUTTONS) {
    const active = (b.id === 'market' && world.view === 'market') || (b.id === 'map' && world.view === 'map');
    g.fillStyle = active ? '#ffd76a' : 'rgba(40,80,150,0.9)';
    g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 8); g.fill();
    g.fillStyle = active ? '#1a1206' : '#eaf3ff';
    g.font = 'bold 14px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  g.fillStyle = '#9fc4ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText('Klik planet = tetapkan rute  •  WASD / panah = thrust  •  S = scan  •  D = dock', 700, 628);
}

export function drawTicker(g, world) {
  g.fillStyle = '#0b0f1e';
  g.fillRect(0, TICKER_Y, 1280, 52);
  g.fillStyle = 'rgba(255,215,106,0.3)';
  g.fillRect(0, TICKER_Y, 1280, 1);
  g.fillStyle = '#ffd76a';
  g.font = 'bold 13px system-ui, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('HARGA', 16, TICKER_Y + 27);
  const text = tickerText(world);
  g.font = '14px system-ui, sans-serif';
  g.fillStyle = '#ffe9b0';
  const fullW = g.measureText(text).width;
  let off = -(world.tickerOffset % fullW);
  g.save();
  g.beginPath(); g.rect(96, TICKER_Y, 1184, 52); g.clip();
  while (off < 1184) { g.fillText(text, 96 + off, TICKER_Y + 27); off += fullW; }
  g.restore();
  g.textBaseline = 'alphabetic';
}

// Label nama planet: DI ATAS planet, jarak labelDy dari tepi (gerbang v3).
// labelDx menggeser label (dipakai EMBUN supaya tidak menyentuh kartu kontrak).
export function drawPlanetLabel(g, planet) {
  const y = planet.y - planet.r - planet.labelDy + 11;
  pill(g, planet.x + (planet.labelDx || 0), y, planet.name, '#eaf3ff', 'rgba(6,12,26,0.85)');
}

// Label harga: DI BAWAH planet, jarak TAG_GAP dari tepi (gerbang v3).
export function drawPriceTag(g, world, planet) {
  const y = planet.y + planet.r + 34;
  const cheap = planet.id === 'EMAS' ? ' ★ MURAH' : '';
  pill(g, planet.x, y, `${planet.good} ${planet.price}${cheap}`, '#1a1206', '#ffd76a');
}

export function drawMarketOverlay(g, world) {
  g.fillStyle = 'rgba(2,5,12,0.72)';
  g.fillRect(0, 0, 1280, 720);
  panel(g, 330, 120, 620, 460, '#0a1428', 'rgba(255,215,106,0.6)');
  const docked = world.ship.docked ? planetById(world, world.ship.docked) : planetById(world, 'NUSA');
  g.fillStyle = '#ffd76a';
  g.font = 'bold 19px system-ui, sans-serif';
  g.fillText(`PASAR — ${docked.name}`, 356, 158);
  g.fillStyle = '#9fc4ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText(marketHint(world), 356, 182);
  g.font = 'bold 13px system-ui, sans-serif';
  g.fillStyle = '#cfe2ff';
  g.fillText('BARANG', 356, 214);
  g.fillText('HARGA', 560, 214);
  g.fillText('MUATAN', 680, 214);
  g.fillText('CATATAN', 800, 214);
  g.fillStyle = 'rgba(140,190,255,0.35)';
  g.fillRect(356, 224, 568, 1);
  let y = 252;
  for (const good of ['BERAS', 'BESI', 'ES', 'REMPAH']) {
    const price = priceAt(world, docked.id, good);
    const isCheap = good === 'BERAS' && docked.id === 'EMAS';
    g.font = 'bold 15px system-ui, sans-serif';
    g.fillStyle = '#eaf3ff';
    g.fillText(good, 356, y);
    g.fillText(String(price), 560, y);
    g.fillText(String(world.cargo[good] || 0), 680, y);
    g.font = '13px system-ui, sans-serif';
    g.fillStyle = isCheap ? '#ffd76a' : '#9fc4ff';
    g.fillText(isCheap ? 'Murah: BERAS 17 ★ beli di sini' : (good === docked.good ? 'Hasil utama planet ini' : '—'), 800, y);
    y += 34;
  }
  g.fillStyle = 'rgba(140,190,255,0.35)';
  g.fillRect(356, y + 4, 568, 1);
  g.fillStyle = '#eaf3ff';
  g.font = '13px system-ui, sans-serif';
  const lines = wrap(g, 'Tips: beli BERAS murah di EMAS (17), jual di NUSA (21). Beli 1 karung [B], jual 1 karung [J]. Kontrak K-014 sudah TERKIRIM — bonus +15 kredit.', 568);
  let ty = y + 32;
  for (const line of lines) { g.fillText(line, 356, ty); ty += 18; }
  g.fillStyle = '#8fb8ef';
  g.font = '12px system-ui, sans-serif';
  g.fillText('Esc = tutup pasar • D = lepas landas', 356, 556);
}
