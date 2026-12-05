# JALUR KOLONI v2 — Kapal Kargo GEROBAK

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Masriah091/space-colony-maseiah990/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Masriah091/space-colony-maseiah990/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Kapten kargo **GEROBAK** antar-koloni di peta bintang: beli murah di satu koloni,
jual mahal di koloni lain, kejar kontrak sebelum Sol habis, dan hindari badai surya.

- **Ekonomi hidup** — 5 barang (BERAS, GARAM, OBAT, MESIN, REMPAH), harga beda tiap
  koloni dan berubah tiap kunjungan; kargo 12 slot.
- **Kontrak berjangka** — 4 kontrak aktif, bonus +50% bila tepat waktu; koloni
  terpencil Stasiun Embun meminta REMPAH dengan bayaran 3×.
- **Terbang** — WASD thrust 140 px/s², klik koloni untuk autopilot, SPACE warp
  (lompat 400 px, bakar 15 fuel, cooldown 4 dtk).
- **Fuel & waktu** — fuel 100, badai surya membakar fuel 2,5×; Sol 18/24 menghitung mundur.
- **Log** — buku besar pengiriman: rute, untung/rugi, kontrak, total profit.

## Main

Buka `game/index.html` di browser desktop (tanpa server pun bisa lewat `node serve.ts`
bila tersedia, atau serve statis apa pun). Tanpa network, tanpa library luar.

- `WASD` terbang · klik koloni = autopilot · `SPACE` warp · `M` peta bintang ·
  `L` buku besar · `B` beli · `J` jual (di dekat koloni, <100 px) · dobel-klik
  koloni = buka pasar.

## Struktur

- `game/main.js` — bootstrap, state, input, loop, staging screenshot
- `game/hauler.js` — gerak kapal, thrust, autopilot, warp
- `game/colonies.js` — 6 koloni di peta bintang
- `game/market.js` — harga beli/jual ber-seed per koloni
- `game/cargo.js` — muatan 12 slot
- `game/fuel.js` — fuel, badai surya, hitung Sol
- `game/ledgerLog.js` — log penemuan + buku besar pengiriman
- `game/starMap.js` — peta mini + peta bintang penuh
- `game/render.js` — semua gambar: planet, kapal, HUD, pasar, ticker
- `game/audio.js` — efek suara WebAudio (warp, koin, stamp)

Deterministik: seed `mulberry32(9901)`; tidak ada `Date.now()` / `Math.random()`
tak ber-seed di logika game.

Entri untuk kompetisi [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200) di make.fun.
