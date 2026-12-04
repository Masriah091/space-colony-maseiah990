// main.ts — JALUR KOLONI (akun @maseiah990). Node 22, stdlib saja.
// Menyerahkan entry: salin game/ + screenshots/ dari repo ini ke /output
// (atau MAKEFUN_OUTPUT_DIR di luar grader) lalu tulis /output/dossier.json
// memakai library make.fun yang divendor dari kit, tanpa diubah.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps gerbang game (RULES.txt): teks dossier 160 KiB, maks 4 screenshot @256 KiB,
// game maks 993 file / 48 MiB / path 1000 byte.
// Jalankan lokal: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (di luar grader; di grader, /output dipakai langsung). Dua run harus
// menghasilkan byte yang identik — game deterministik, seed 5505.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier ditolak: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
