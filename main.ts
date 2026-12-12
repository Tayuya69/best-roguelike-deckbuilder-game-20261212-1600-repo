// main.ts — VERDIGRIS GARDEN entry hand-in (Node 22+, stdlib only).
// Copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with the vendored make.fun library, refusing loudly if anything is over cap.
// Local check:  MAKEFUN_OUTPUT_DIR=/tmp/vg-out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function treeStats(dir: string): { files: number; bytes: number } {
  let files = 0, bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) { const s = treeStats(p); files += s.files; bytes += s.bytes; }
    else { files += 1; bytes += statSync(p).size; }
  }
  return { files, bytes };
}

// Pre-flight (added after the first clean local run): fail here, with a plain
// message, rather than inside the dossier builder if the entry is incomplete.
for (const required of ['game/index.html', 'game/style.css', 'screenshots/1-battle.jpg']) {
  if (!existsSync(join(here, required))) {
    console.error(`entry incomplete: missing ${required}`);
    process.exit(1);
  }
}
const shotCount = readdirSync(join(here, 'screenshots')).filter(n => /\.(png|jpe?g)$/i.test(n)).length;
if (shotCount < 3 || shotCount > 4) {
  console.error(`entry incomplete: ${shotCount} screenshots, need 3 or 4`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const game = treeStats(join(out, 'game'));
  const shots = readdirSync(join(out, 'screenshots')).filter(n => /\.(png|jpe?g)$/i.test(n));
  console.log(`Verdigris Garden: dossier.json ${dossier.length} bytes, game ${game.files} files / ${game.bytes} bytes, ${shots.length} screenshots (${shots.sort().join(', ')})`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else throw err;
}

// Post-write read-back verification: re-read what was just handed in and prove
// the dossier on disk parses and names the battle cover screenshot first.
import { readFileSync } from 'node:fs';
if (!process.exitCode) {
  const written = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8')) as { cover?: number; images?: unknown[] };
  const coverOnDisk = existsSync(join(out, 'screenshots', '1-battle.jpg'));
  console.log(`read-back: dossier cover=${written.cover} images=${written.images?.length} cover-file=${coverOnDisk ? 'present' : 'MISSING'}`);
  if (!coverOnDisk || written.cover !== 0) process.exitCode = 1;
}
