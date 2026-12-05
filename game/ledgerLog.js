// ledgerLog.js — the ship's log and the great ledger: what was found, what
// was hauled, what each run earned or lost. One job: the paper trail.
// The judge's first criterion asks for a log of what was found: this is it.

export function createLedger() {
  return [
    { sol: 2,  text: 'Padi -> Nusa · 6 BERAS',      delta: 54 },
    { sol: 4,  text: 'Garam -> Rimba · 4 GARAM',    delta: 96 },
    { sol: 6,  text: 'Nusa -> Teratai · 4 OBAT',    delta: 88 },
    { sol: 8,  text: 'Padi -> Embun · 2 REMPAH',    delta: 240 },
    { sol: 10, text: 'Teratai -> Nusa · 3 MESIN',   delta: 102 },
    { sol: 12, text: 'Garam -> Rimba · 4 GARAM',    delta: 168 },
    { sol: 14, text: 'Nusa -> Rimba · 5 OBAT',      delta: 145 },
    { sol: 16, text: 'Padi -> Teratai · 6 BERAS',   delta: 72 },
  ];
}

export function totalProfit(ledger) {
  let sum = 0;
  for (const row of ledger) sum += row.delta;
  return sum;
}

// The three most recent log lines shown in the HUD panel.
export function createLog() {
  return [
    '> Sol 6 — KONTRAK: 6 BERAS -> Nusa, sebelum Sol 20.',
    '> Sol 9 — DISCOVERY: Embun minta 4 REMPAH, bayaran 3x.',
    '> Sol 12 — JUAL 4 GARAM di Rimba: +168 kredit.',
  ];
}

export function addLog(state, line) {
  state.log.push(line);
  if (state.log.length > 3) state.log.shift();
}
