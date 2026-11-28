/**
 * Record the backup video of the whole talk (about 15 minutes, in real time).
 * Opens presentation/index.html?record in Chrome at 1920 by 1080, lets the talk play itself on
 * the plan, captures the screen with Playwright and the live score from the page, then joins
 * them into presentation/backup/many-roads-or-one.mp4 with ffmpeg (must be on PATH).
 *
 * Needs Playwright (not a project dependency):
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node presentation/tools/record_backup.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const outDir = path.join(root, 'presentation', 'backup');
const tmpDir = path.join(outDir, 'tmp');
fs.mkdirSync(tmpDir, { recursive: true });
const modPath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modPath ? pathToFileURL(modPath).href : 'playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: tmpDir, size: { width: 1920, height: 1080 } } });
const page = await context.newPage();
const t0 = Date.now();
// The ultra tier (depth of field, moon shadows) is the look of the talk machine.
const tier = process.env.RECORD_TIER || 'ultra';
await page.goto(`http://127.0.0.1:${port}/presentation/index.html?record&tier=${tier}`);
await page.waitForSelector('#preload.done', { timeout: 120000 });
await page.waitForTimeout(1500);
await page.keyboard.press('Enter');
console.log('recording... the talk plays itself for about 15 minutes');
await page.waitForFunction(() => window.__backup, null, { timeout: 25 * 60 * 1000, polling: 2000 });
const backup = await page.evaluate(() => window.__backup);
const pageStartMs = await page.evaluate(() => performance.timeOrigin);
const videoPath = await page.video().path();
await context.close();
await browser.close();
server.close();

const audioPath = path.join(tmpDir, 'score.webm');
fs.writeFileSync(audioPath, Buffer.from(backup.audio || '', 'base64'));
// The screen capture starts when the page opens; the score starts at the gate.
const offset = Math.max(0, (pageStartMs + backup.offsetMs - t0) / 1000);
const mp4 = path.join(outDir, 'many-roads-or-one.mp4');
execFileSync('ffmpeg', ['-y', '-i', videoPath, '-itsoffset', offset.toFixed(3), '-i', audioPath,
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', mp4], { stdio: 'inherit' });
console.log(`wrote ${mp4} (audio offset ${offset.toFixed(2)} s)`);
