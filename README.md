# Jalur Koloni v3 — Pelabuhan Nusa

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Masriah091/space-colony-maseiah990/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Masriah091/space-colony-maseiah990/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

Game eksplorasi luar angkasa: kapal kargo **GEROBAK** mengantar dagangan antar 6 koloni
di sistem Nusa-7 — **Pelabuhan Nusa** (biru, koloni utama), **Emas** (beras termurah),
**Stasiun Embun** (planet hijau bercincin es), **Bara**, **Kapas**, dan **Nila**.

## Cara main

- **Klik planet** untuk menetapkan rute — garis emas menunjukkan jalur warp.
- **WASD / panah** = thrust (drift terlihat), **S** = scan planet, **D** = dock,
  **M** = pasar, **P** = peta bintang, **Esc** = tutup panel.
- Bahan bakar dan waktu membuat tiap rute jadi keputusan: makin jauh makin untung,
  tapi bahan bakar menetes. Discovery (scan) membuka petunjuk rute baru.
- Pasar: beli murah di planet penghasil (BERAS 17 di Emas), jual mahal di Nusa (21).
  Kontrak K-014 — antar 12 karung beras ke Emas, bayar 120 kredit, stempel TERKIRIM.

## Varian

- **A — sisi siang:** koloni terang, fokus dagang (default).
- **B — sisi malam:** lampu kota menyala di sisi gelap planet + pijar warp
  (`?mode=night`).

## Jalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Vanilla JS + canvas, tanpa network, tanpa library. `main.ts` (Node 22, stdlib saja)
menyalin `game/` + `screenshots/` ke `MAKEFUN_OUTPUT_DIR` dan menulis `dossier.json`.

## Lisensi

MIT — lihat `LICENSE`. Dibangun segar untuk ronde final bounty
best-space-exploration-game-20261204-1200 oleh @maseiah990.
