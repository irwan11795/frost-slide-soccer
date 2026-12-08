// FROST SLIDE — main.ts
// One job: hand the game in. Copy game/ and screenshots/ from this
// repository into the output directory and write /output/dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22 standard library only.
// The program runs twice and both runs write the same bytes: the copies are
// byte copies and buildDossier is deterministic, so nothing here varies.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function clearDir(dir) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main() {
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/: no such directory');
  if (!existsSync(shotsDir)) throw new Error('screenshots/: no such directory');

  // The output directory itself is the grader's mount: clear its contents,
  // never the directory.
  clearDir(out);
  cpSync(gameDir, join(out, 'game'), { recursive: true });
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`FROST SLIDE handed in: dossier.json ${dossier.length} bytes`);
}

main();
