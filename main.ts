// Pipkin's Great Escape — the hand-in program for turkey-run-game-01.
// Node 22, standard library only. The game itself is plain static files
// under game/ (game/index.html plus its ES modules, no library, no network
// request), and this program is what hands it in: it gathers game/ and
// screenshots/ from beside this file into the output directory and writes
// /output/dossier.json, the summary the judge reads, using the vendored
// make.fun library. It is a hand-in program, not the game: the game runs
// without it, from any static server.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// SPDX-License-Identifier: MIT

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const dropDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

function countGameFiles() {
  let total = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else total += 1;
    }
  };
  walk(gameDir);
  return total;
}

// The gate refuses a game over its caps, so refuse early with a plain
// message instead of handing in something the scorer would reject.
const gameFiles = countGameFiles();
if (gameFiles > 993) {
  throw new Error(`game/ holds ${gameFiles} files, over the gate cap of 993`);
}

mkdirSync(dropDir, { recursive: true });
cpSync(gameDir, join(dropDir, 'game'), { recursive: true });
mkdirSync(join(dropDir, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(dropDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files in all, or a path under game/ over 1000 bytes).
const dossierText = buildDossier(dropDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(dropDir, 'dossier.json'), dossierText);
console.log(`Handed in ${gameFiles} game files to ${dropDir}`);
