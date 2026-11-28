/**
 * Render the chapter cards of the live talk (eight) to MP4 with HyperFrames, one per chapter, from
 * story/script_v2.json (the same Part, title and question the live cards show). Output goes to
 * presentation/backup/cards/ (not in git). Needs HyperFrames (npm i hyperframes), for example:
 *   HYPERFRAMES_CLI=/path/to/node_modules/hyperframes/bin/hyperframes.mjs node presentation/hyperframes/render_cards.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const pres = path.resolve(here, '..');
const script = JSON.parse(fs.readFileSync(path.join(pres, 'story', 'script_v2.json'), 'utf8'));
const chapters = script.scenes.filter((s) => s.question);
const outDir = path.join(pres, 'backup', 'cards');
fs.mkdirSync(outDir, { recursive: true });
// HYPERFRAMES_CLI: path to hyperframes/bin/hyperframes.mjs (run with this node, so the JSON
// variables pass through untouched on every platform).
const cli = process.env.HYPERFRAMES_CLI || path.join(process.cwd(), 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs');
const only = process.argv.slice(2);

chapters.forEach((scene, i) => {
  if (only.length && !only.includes(scene.id)) return;
  const vars = { no: String(script.scenes.indexOf(scene)).padStart(2, '0'), total: String(chapters.length).padStart(2, '0'), part: scene.part, title: scene.title, question: scene.question };
  const out = path.join(outDir, `${scene.id}_${scene.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.mp4`);
  console.log(`[${i + 1}/${chapters.length}] ${scene.id} ${scene.title}`);
  execFileSync(process.execPath, [cli, 'render', path.join(here, 'chapter-cards'), '--fps', '60', '--quality', 'delivery', '--variables', JSON.stringify(vars), '-o', out, '--quiet'], { stdio: 'inherit' });
});
console.log(`cards in ${outDir}`);
