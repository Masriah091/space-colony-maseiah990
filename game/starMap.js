// starMap.js — the star map in both sizes: the 200x110 minimap inset in the
// HUD corner and the full-screen map view (M). One job: showing where things
// are. Colony data lives in colonies.js.
import { COLONIES } from './colonies.js';

// Draw the minimap: dark panel, six colony dots, the ship, the gold route.
export function drawMiniMap(ctx, state, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 22, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140, 170, 255, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA MINI', x + 6, y + 13);
  const sx = (px) => x + 8 + (px / 1280) * (w - 16);
  const sy = (py) => y + 20 + (py / 720) * (h - 28);
  if (state.target) {
    ctx.strokeStyle = '#e8c33c';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sx(state.ship.x), sy(state.ship.y));
    ctx.lineTo(sx(state.target.x), sy(state.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const c of COLONIES) {
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(sx(c.x), sy(c.y), c.id === 'nusa' || c.id === 'embun' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Full-screen star map (M key): every colony with its prices, the ship's
// gold route, the storm zone, and a legend of the goods.
export function drawFullMap(ctx, state, t) {
  const W = 1280;
  const H = 720;
  ctx.save();
  ctx.fillStyle = '#070b1c';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(90, 120, 220, 0.14)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 80) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
  for (let gy = 0; gy <= H; gy += 80) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA BINTANG — JALUR KOLONI', 36, 52);
  ctx.fillStyle = '#9fb4e8';
  ctx.font = '14px sans-serif';
  ctx.fillText('6 koloni · klik koloni untuk autopilot · M untuk kembali', 36, 78);
  // Storm zone.
  const st = state.storm;
  const pulse = 1 + 0.08 * Math.sin(t * 1.7 + st.seed);
  const sg = ctx.createRadialGradient(st.x, st.y, 10, st.x, st.y, st.r * pulse);
  sg.addColorStop(0, 'rgba(255, 140, 40, 0.30)');
  sg.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(st.x, st.y, st.r * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 160, 60, 0.8)';
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(st.x, st.y, st.r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb060';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BADAI SURYA', st.x, st.y - st.r * pulse - 8);
  // Gold route from the ship to its target.
  if (state.target) {
    ctx.strokeStyle = '#e8c33c';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(state.target.x, state.target.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Colonies with their buy prices.
  ctx.textAlign = 'center';
  for (const c of state.colonies) {
    const table = state.marketTable(c);
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(14, c.r * 0.55), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(14, c.r * 0.55), 0, Math.PI * 2); ctx.stroke();
    const labelY = c.y + Math.max(14, c.r * 0.55) + 20;
    // Only the long price line is clamped; name/sub stay under the dot.
    const cx = Math.max(185, Math.min(1095, c.x));
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(c.name, c.x, labelY);
    ctx.fillStyle = '#cfe0ff';
    ctx.font = '13px sans-serif';
    const cheap = c.cheap ? 'Murah: ' + c.cheap + ' ' + table[c.cheap].buy : '';
    const dear = c.dear ? 'Mahal: ' + (c.dear === 'ALL' ? 'SEMUA' : c.dear + ' ' + table[c.dear].buy) : '';
    ctx.fillText([cheap, dear].filter(Boolean).join('  ·  '), c.x, labelY + 18);
    ctx.fillStyle = '#8fa8d8';
    ctx.font = '12px sans-serif';
    ctx.fillText('BERAS ' + table.BERAS.buy + ' · GARAM ' + table.GARAM.buy + ' · OBAT ' + table.OBAT.buy + ' · MESIN ' + table.MESIN.buy + ' · REMPAH ' + table.REMPAH.buy, cx, labelY + 36);
  }
  // Ship marker.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GEROBAK', state.ship.x + 16, state.ship.y + 5);
  // Legend of goods.
  ctx.fillStyle = 'rgba(4, 8, 22, 0.85)';
  ctx.fillRect(36, 600, 420, 92);
  ctx.strokeStyle = 'rgba(140, 170, 255, 0.55)';
  ctx.strokeRect(36.5, 600.5, 419, 91);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('LEGENDA BARANG', 52, 624);
  ctx.font = '13px sans-serif';
  const goods = ['BERAS', 'GARAM', 'OBAT', 'MESIN', 'REMPAH'];
  goods.forEach((g, i) => {
    ctx.fillStyle = state.goodColor(g);
    ctx.fillRect(52 + i * 82, 636, 12, 12);
    ctx.fillStyle = '#dfe8ff';
    ctx.fillText(g, 68 + i * 82, 646);
  });
  ctx.fillStyle = '#9fb4e8';
  ctx.fillText('Beli murah di pelabuhan, jual mahal di koloni jauh. Badai membakar fuel 2,5x.', 52, 672);
  ctx.restore();
}
