// main.ts — Jalur Koloni v3 (@maseiah990), Node 22 stdlib saja.
// Menyalin game/ + screenshots/ dari repo ke MAKEFUN_OUTPUT_DIR (default /output)
// lalu menulis dossier.json via buildDossier dari vendor/makefun-game.ts.
// Deterministik: dua run menulis byte yang sama. Hanya children outDir yang
// dihapus — outDir sendiri tidak pernah di-rm (aturan grader).
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function clearChildren(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

clearChildren(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Catatan: buildDossier membaca game/ + screenshots/ dari outDir yang sama,
// jadi urutan di atas (salin dulu, dossier kemudian) tidak boleh dibalik.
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
