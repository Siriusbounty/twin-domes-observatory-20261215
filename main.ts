// Packaging entry point: copy the playable game + screenshots into the
// output directory and write the make.fun dossier next to them.
// Run: node main.ts   (honours MAKEFUN_OUTPUT_DIR, defaults to /output)

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(repoDir, "screenshots"), join(outDir, "screenshots"), { recursive: true });

const dossier = buildDossier(repoDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
// buildDossier returns the dossier already serialized as bytes.
writeFileSync(join(outDir, "dossier.json"), dossier as Uint8Array);

console.log(`Twin Domes packaged -> ${outDir} (game/, screenshots/, dossier.json)`);
