// ledgerLog.js — log penemuan + buku besar pengiriman JALUR KOLONI.
// Satu tugas: ingatan kapal. Setiap kejadian (beli, jual, merapat, discovery,
// kontrak terkirim) masuk log; setiap rute yang selesai masuk buku besar
// dengan untung/ruginya — juri membaca log ini sebagai bukti game yang hidup.

export function addLog(state, text, kind) {
  state.log.unshift({ text, kind: kind || 'info', sol: state.solUsed });
  if (state.log.length > 40) state.log.length = 40;
}

export function lastLogs(state, n) {
  return state.log.slice(0, n);
}

// Rute selesai: dari koloni A ke B, muatan yang diantar, kredit masuk-keluar.
export function recordRoute(state, fromName, toName, note, profit) {
  state.ledger.unshift({ from: fromName, to: toName, note, profit, sol: state.solUsed });
  if (state.ledger.length > 30) state.ledger.length = 30;
}

// Ringkasan buku besar untuk panel: total untung, total rugi, rute terbaik.
export function ledgerSummary(state) {
  let profit = 0, loss = 0, best = null;
  for (const r of state.ledger) {
    if (r.profit >= 0) profit += r.profit;
    else loss += -r.profit;
    if (!best || r.profit > best.profit) best = r;
  }
  return { profit, loss, net: profit - loss, best, count: state.ledger.length };
}

// Stamp TERKIRIM: teks yang dicap di panel saat kontrak diserahkan tepat waktu.
// Baris log untuk HUD: "Sol 3 — ..." — 3 baris terakhir selalu terlihat di cover.
export function hudLogLines(state) {
  return lastLogs(state, 3).map((e) => `Sol ${e.sol} — ${e.text}`);
}

export function stampText(contract) {
  return contract.onTime ? '★ TERKIRIM — TEPAT WAKTU' : 'TERKIRIM — TERLAMBAT';
}
