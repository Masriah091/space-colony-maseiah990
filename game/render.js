// render.js — semua gambar JALUR KOLONI di atas canvas 1280x720.
// Satu tugas: membuat game TERLIHAT. Latar bintang, koloni sebagai tempat,
// kapal GEROBAK dengan jejak thrust, HUD besar yang terbaca di 300px,
// panel pasar, buku besar, banner discovery, dan efek warp.
// Tidak ada logika game di sini — hanya menggambar state yang diberikan main.js.

import { COLONIES, GOODS } from './colonies.js';
import { cargoList } from './cargo.js';
import { tickerLine } from './market.js';
import { hudLogLines, ledgerSummary } from './ledgerLog.js';
import { routeLines, stormZones } from './starMap.js';
import { cargoWeight } from './market.js';

const W = 1280, H = 720;

export function drawGame(ctx, state, t) {
  drawSky(ctx, state, t);
  drawStorms(ctx, t);
  drawRoutes(ctx, state);
  drawColonies(ctx, state, t);
  drawShip(ctx, state, t);
  drawHud(ctx, state);
  drawTicker(ctx, state);
  drawLogPanel(ctx, state);
  if (state.panel === 'market' && state.dockedAt) drawMarket(ctx, state);
  if (state.panel === 'ledger') drawLedger(ctx, state);
  if (state.panel === 'map') drawFullMap(ctx, state, t);
  drawBanner(ctx, state, t);
  if (state.gameOver) drawGameOver(ctx, state);
}

function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070b1e'); g.addColorStop(0.6, '#0d1233'); g.addColorStop(1, '#131a3d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of state.stars) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(t * s.sp + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Nebula lembut — dua awan warna, tempat terasa sebagai tempat.
  nebula(ctx, 300, 480, 260, 'rgba(120,90,200,0.10)');
  nebula(ctx, 1000, 300, 220, 'rgba(60,160,190,0.09)');
}

function nebula(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
}

function drawStorms(ctx, t) {
  for (const z of stormZones()) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,120,80,0.45)';
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 14;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r + Math.sin(t * 1.5) * 4, 0, 6.2832); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,120,80,0.9)';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('⚠ BADAI SURYA', z.x - 52, z.y - z.r - 8);
    ctx.restore();
  }
}

function drawRoutes(ctx, state) {
  const from = state.dockedAt ? state.dockedAt : COLONIES[0];
  ctx.save();
  for (const r of routeLines(from)) {
    ctx.strokeStyle = r.far ? 'rgba(199,125,255,0.35)' : 'rgba(140,180,255,0.22)';
    ctx.setLineDash(r.far ? [6, 6] : []);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}
// render.js — bagian 2: koloni, kapal, HUD.
function drawColonies(ctx, state, t) {
  for (const c of COLONIES) {
    const isTarget = state.target && state.target.id === c.id;
    const isDocked = state.dockedAt && state.dockedAt.id === c.id;
    // Planet / stasiun: lingkaran berlapis + cincin orbit.
    ctx.save();
    const pulse = 1 + 0.04 * Math.sin(t * 2 + c.x);
    ctx.fillStyle = c.color;
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.arc(c.x, c.y, 34 * pulse, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(c.x, c.y, 22, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.arc(c.x - 6, c.y - 6, 12, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 34, 10, -0.4, 0, 6.2832); ctx.stroke();
    if (isTarget) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(c.x, c.y, 44, 0, 6.2832); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (isDocked) {
      ctx.fillStyle = '#7dff9a'; ctx.font = 'bold 12px monospace';
      ctx.fillText('● MERAPAT', c.x - 34, c.y + 58);
    }
    // Nama koloni — besar, terbaca.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(c.name.toUpperCase(), c.x, c.y - 42);
    ctx.font = '12px monospace';
    ctx.fillStyle = c.risk >= 2 ? '#ff9a7a' : 'rgba(255,255,255,0.65)';
    ctx.fillText(`Murah: ${c.cheap} · Mahal: ${c.dear}${c.risk >= 2 ? ' · RISIKO ' + c.risk : ''}`, c.x, c.y + 44);
    ctx.textAlign = 'left';
    ctx.restore();
  }
}

function drawShip(ctx, state, t) {
  const s = state.ship;
  // Jejak drift.
  for (const p of s.trail) {
    ctx.globalAlpha = p.a * 0.5;
    ctx.fillStyle = '#8ecae6';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Efek warp: garis-garis cahaya.
  if (state.warpFlash > 0.05) {
    ctx.save();
    ctx.globalAlpha = state.warpFlash * 0.8;
    ctx.strokeStyle = '#bde0fe';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * 16, s.y + Math.sin(a) * 16);
      ctx.lineTo(s.x + Math.cos(a) * (16 + 44 * state.warpFlash), s.y + Math.sin(a) * (16 + 44 * state.warpFlash));
      ctx.stroke();
    }
    ctx.restore();
  }
  // Kapal GEROBAK: badan kargo + kontainer + api thrust.
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  if (s.thrusting) {
    const flick = 14 + 5 * Math.sin(t * 30);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-12 - flick, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fb8500';
    ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-12 - flick * 0.6, 0); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-6, -9); ctx.lineTo(-14, -9); ctx.lineTo(-14, 9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8ecae6';
  ctx.fillRect(-12, -7, 9, 14); // kontainer kargo
  ctx.fillStyle = '#023047';
  ctx.fillRect(-12, -7, 9, 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(8, 0, 3.5, 0, 6.2832); ctx.fill(); // kokpit
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('GEROBAK', s.x - 26, s.y + 26);
}
// render.js — bagian 3: HUD, ticker, log, panel pasar, buku besar, peta penuh.
function drawHud(ctx, state) {
  ctx.save();
  // Bar atas (tinggi 96) — tiga kolom: judul+KREDIT | FUEL/SOL | muatan+tujuan.
  ctx.fillStyle = 'rgba(4,8,24,0.85)';
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('JALUR KOLONI', 16, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px monospace';
  ctx.fillText('Kapal kargo GEROBAK · beli murah, jual mahal', 16, 52);
  // KREDIT — angka resource BESAR, terbaca di 300px.
  ctx.fillStyle = '#7dff9a';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(`KREDIT ${state.credits}`, 16, 88);
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`FUEL ${Math.round(state.fuel)} / 100`, 430, 28);
  fuelBar(ctx, 430, 36, 170, state.fuel);
  ctx.fillText(`SOL ${Math.max(0, state.sol)} / 24`, 430, 68);
  ctx.fillStyle = state.sol <= 5 ? '#ff7a6b' : '#ffffff';
  ctx.fillText(state.sol <= 5 ? 'WAKTU MENIPIS!' : `Kontrak aktif: ${state.contracts.filter((c) => !c.done).length}`, 430, 90);
  ctx.fillStyle = '#ffffff';
  const cargo = cargoList(state);
  ctx.fillText(`MUATAN ${cargoWeight(state)}/${state.cargoCap} · ${cargo.map((c) => `${c.good}×${c.qty}`).join(' ') || 'kosong'}`, 650, 28);
  ctx.fillStyle = '#8ecae6';
  ctx.fillText(state.target ? `TUJUAN: ${state.target.name.toUpperCase()} · ${Math.round(state.distToTarget)} px` : 'TUJUAN: — klik koloni di peta —', 650, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px monospace';
  ctx.fillText('WASD terbang · KLIK koloni = autopilot · SPACE warp · M pasar · L buku besar · R isi fuel', 16, 114);
  // Peta mini pojok kanan atas.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(1060, 8, 204, 70);
  for (const c of COLONIES) {
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(1060 + (c.x / 1280) * 204, 8 + ((c.y - 90) / 630) * 70, 3.5, 0, 6.2832); ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(1060 + (state.ship.x / 1280) * 204, 8 + ((state.ship.y - 90) / 630) * 70, 4.5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11px monospace';
  ctx.fillText('PETA MINI', 1060, 90);
  ctx.restore();
}

function fuelBar(ctx, x, y, w, fuel) {
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = fuel < 20 ? '#ff5d5d' : '#ffb703';
  ctx.fillRect(x, y, (w * fuel) / 100, 10);
}

function drawTicker(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.75)';
  ctx.fillRect(0, 690, W, 30);
  ctx.fillStyle = '#ffd166';
  ctx.font = '13px monospace';
  const target = state.target || COLONIES[0];
  ctx.fillText('HARGA ▸ ' + tickerLine(state.prices, target.id), 12, 709);
  ctx.restore();
}

function drawLogPanel(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.82)';
  ctx.fillRect(12, 560, 470, 122);
  ctx.strokeStyle = 'rgba(255,209,102,0.6)';
  ctx.strokeRect(12, 560, 470, 122);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('LOG — APA YANG DITEMUKAN', 24, 582);
  ctx.font = '12px monospace';
  const lines = hudLogLines(state);
  lines.forEach((ln, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.75)';
    ctx.fillText('› ' + ln, 24, 606 + i * 20);
  });
  ctx.restore();
}
// render.js — bagian 4: panel pasar, buku besar, peta penuh, banner, game over.
function drawMarket(ctx, state) {
  const c = state.dockedAt;
  const x = 760, y = 130, w = 500, h = 380;
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`PASAR — ${c.name.toUpperCase()}`, x + 16, y + 32);
  ctx.font = '13px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(c.blurb, x + 16, y + 54);
  ctx.fillText('Klik BELI / JUAL · atau tekan B / J', x + 16, y + 74);
  let rowY = y + 100;
  ctx.font = 'bold 14px monospace';
  for (const key of Object.keys(GOODS)) {
    const price = state.prices[c.id][key];
    const have = state.cargo[key] || 0;
    const tag = key === c.cheap ? 'MURAH ▼' : key === c.dear ? 'MAHAL ▲' : '';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${GOODS[key].label} (${key})`, x + 16, rowY);
    ctx.fillStyle = '#7dff9a';
    ctx.fillText(`${price} kr`, x + 230, rowY);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`punya ${have}`, x + 320, rowY);
    ctx.fillStyle = tag.includes('MURAH') ? '#7dff9a' : tag ? '#ff9a7a' : 'rgba(255,255,255,0.5)';
    ctx.fillText(tag, x + 400, rowY);
    rowY += 34;
  }
  const tip = `TIP: beli ${c.cheap} di sini, jual ${c.dear} di sini.`;
  ctx.fillStyle = '#8ecae6';
  ctx.font = '13px monospace';
  ctx.fillText(tip, x + 16, rowY + 8);
  rowY += 44;
  const deliverable = state.contracts.filter((k) => !k.done && k.to === c.id && (state.cargo[k.good] || 0) >= k.qty);
  if (deliverable.length > 0) {
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('★ KONTRAK SIAP DIANTAR — tekan K untuk serahkan', x + 16, rowY + 8);
    rowY += 30;
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px monospace';
  ctx.fillText(`Isi fuel penuh: ${Math.round((100 - state.fuel) * 1.5)} kr — tekan R`, x + 16, rowY + 8);
  ctx.fillText('Tutup pasar: M / klik peta', x + 16, rowY + 30);
  ctx.restore();
}

function drawLedger(ctx, state) {
  const x = 340, y = 130, w = 600, h = 440;
  const sum = ledgerSummary(state);
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8ecae6'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('BUKU BESAR PENGIRIMAN — GEROBAK', x + 16, y + 32);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#7dff9a';
  ctx.fillText(`UNTUNG ${sum.profit} kr · RUGI ${sum.loss} kr · BERSIH ${sum.net} kr`, x + 16, y + 60);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`KREDIT ${state.credits} · DIDAPAT ${state.earned} kr · DIBELANJAKAN ${state.spent} kr`, x + 16, y + 84);
  ctx.font = '13px monospace';
  let rowY = y + 116;
  if (state.ledger.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Belum ada rute selesai. Antar barang, catat untungmu di sini.', x + 16, rowY);
  }
  for (const r of state.ledger.slice(0, 10)) {
    ctx.fillStyle = r.profit >= 0 ? '#7dff9a' : '#ff7a6b';
    ctx.fillText(`Sol ${r.sol} · ${r.from} → ${r.to} · ${r.note} · ${r.profit >= 0 ? '+' : ''}${r.profit} kr`, x + 16, rowY);
    rowY += 24;
  }
  const done = state.contracts.filter((k) => k.done);
  if (done.length > 0) {
    rowY += 8;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('KONTRAK TERKIRIM:', x + 16, rowY);
    rowY += 22;
    ctx.font = '13px monospace';
    for (const k of done) {
      ctx.fillStyle = '#7dff9a';
      ctx.fillText(`★ ${k.text} — ${k.paid} kr ${k.onTime ? '(TEPAT WAKTU)' : '(TERLAMBAT)'}`, x + 16, rowY);
      rowY += 22;
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Tutup: L', x + 16, y + h - 16);
  ctx.restore();
}

function drawFullMap(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.92)';
  ctx.fillRect(180, 130, 920, 480);
  ctx.strokeStyle = '#8ecae6'; ctx.lineWidth = 2;
  ctx.strokeRect(180, 130, 920, 480);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PETA BINTANG — 6 KOLONI', 200, 162);
  ctx.font = '13px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Dekat = aman & murah · Jauh = mahal & badai surya · Rimba Jauh membayar paling besar', 200, 184);
  for (const c of COLONIES) {
    const mx = 200 + (c.x / 1280) * 880;
    const my = 200 + ((c.y - 90) / 630) * 380;
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(mx, my, 16, 0, 6.2832); ctx.fill();
    // Nama di ATAS titik, info harga di BAWAH titik, keduanya rata tengah —
    // label koloni tetangga tidak lagi bertabrakan.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(c.name, mx, my - 24);
    ctx.font = '12px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`Murah ${c.cheap} · Mahal ${c.dear}`, mx, my + 34);
    ctx.textAlign = 'left';
  }
  // Kapal di peta penuh.
  const sx = 200 + (state.ship.x / 1280) * 880;
  const sy = 200 + ((state.ship.y - 90) / 630) * 380;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 6.2832); ctx.fill();
  ctx.font = 'bold 12px monospace';
  ctx.fillText('GEROBAK', sx + 10, sy - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Tutup: M / L', 200, 590);
  ctx.restore();
}

function drawBanner(ctx, state, t) {
  if (!state.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerT * 2);
  // Kanan bawah — tidak menutup nama koloni maupun panel log kiri bawah.
  const x = 760, y = 576, w = 500, h = 66;
  ctx.fillStyle = 'rgba(4,8,24,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner, x + w / 2, y + 27);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.bannerSub || '', x + w / 2, y + 50);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.88)';
  ctx.fillRect(240, 220, 800, 240);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.strokeRect(240, 220, 800, 240);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.gameOverTitle, 640, 290);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.fillText(state.gameOverText, 640, 330);
  ctx.fillText(`KREDIT AKHIR ${state.credits} · RUTE SELESAI ${state.ledger.length} · KONTRAK ${state.contracts.filter((k) => k.done).length}/${state.contracts.length}`, 640, 360);
  ctx.fillText('Tekan R untuk main lagi', 640, 400);
  ctx.textAlign = 'left';
  ctx.restore();
}
