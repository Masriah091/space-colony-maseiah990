# JALUR KOLONI — Kapal Kargo GEROBAK Antar-Koloni

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Masriah091/space-colony-maseiah990/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Masriah091/space-colony-maseiah990/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

> Repo ini dibuat setelah kompetisi dibuka (4 Des 2026 19:00 WIB) dan berisi
> entry asli yang ditulis dari nol di sesi build ini.

Entry **@maseiah990** untuk kompetisi MakeFun
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## Game-nya

Kamu kapten kapal kargo **GEROBAK** di peta bintang 6 koloni. Beli barang murah di
satu koloni, jual mahal di koloni lain — harga berubah tiap kunjungan. Antar
kontrak pengiriman sebelum batas Sol untuk bonus tepat waktu. Koloni terpencil
**Rimba Jauh** meminta Rempah Langka dengan bayaran besar, tapi jalurnya badai surya.

- **Resource:** KREDIT + FUEL. Fuel terbakar tiap thrust dan warp; Sol terus berjalan.
- **Log:** buku besar pengiriman (rute, untung/rugi) + log penemuan di HUD.
- **Discovery:** menemukan Koloni Rimba Jauh membuka kontrak 900 kr.
- **Peta:** 6 koloni — dekat aman/murah, jauh mahal/berisiko.

## Cara main

- **WASD / panah** — terbang (thrust + drift Newton)
- **Klik koloni** — autopilot ke sana
- **SPACE** — warp (mahal fuel, lompat 55% jarak)
- **M** — pasar (saat merapat) / peta penuh
- **B / J** — beli / jual barang di pasar
- **K** — serahkan kontrak (stamp TERKIRIM)
- **L** — buku besar · **R** — isi fuel penuh

## Teknologi

HTML5 + canvas 2D vanilla, ES modules, tanpa library, tanpa build step, tanpa
network. Suara WebAudio synthesized di dalam kode. RNG ber-seed tetap (mulberry32,
seed 5505) — dua run menghasilkan output byte-identik.

## Jalankan

```sh
node serve.ts
# buka http://localhost:8080
```

Status screenshot deterministik: `?shot=cover`, `?shot=play`, `?shot=log`, `?shot=map`.

## Struktur source

| File | Tugas |
|---|---|
| `game/hauler.js` | Fisika kapal GEROBAK: thrust, drift, warp, merapat |
| `game/colonies.js` | Data 6 koloni + kontrak + RNG ber-seed |
| `game/market.js` | Harga, beli/jual, ticker, pergeseran harga per kunjungan |
| `game/cargo.js` | Muatan palka + penyerahan kontrak |
| `game/fuel.js` | Fuel, warp cost, jam Sol, badai surya |
| `game/ledgerLog.js` | Log penemuan + buku besar pengiriman |
| `game/starMap.js` | Peta bintang, rute, zona badai, peta mini |
| `game/render.js` | Semua gambar di canvas |
| `game/main.js` | State, loop, input, status screenshot |

## Lisensi

MIT — lihat `LICENSE`.
