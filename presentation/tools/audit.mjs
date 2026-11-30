/**
 * The closed-loop scene audit. Serves the repository, opens the talk with ?audit, checks the world
 * as built once (collisions, ground contact), then plays every step forward and checks the scene
 * at four moments in each step (camera clearance, planes and cars against the ground and the
 * buildings, label overlaps, cut-offs and backing plates, text fitting its box, frame time), and
 * a step with per-click stops at every stop. Writes
 * presentation/tools/audit_report.json and exits 1 if anything is wrong, so a fix can be checked
 * by running it again.
 *
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node presentation/tools/audit.mjs
 *   AUDIT_VIEWPORT=1024x768 for a 4:3 projector; AUDIT_STEPS=s1.2,s4.2 to check some steps only.
 *   TALK=v3 audits the "How we checked it" talk (index.html?v3) and writes audit_report_v3.json and
 *   data/sightlines_v3.json, so v2's committed files are untouched.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const modPath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modPath ? pathToFileURL(modPath).href : 'playwright');
const [vw, vh] = (process.env.AUDIT_VIEWPORT || '1600x900').split('x').map(Number);
const V3 = process.env.TALK === 'v3';
const only = process.env.AUDIT_STEPS ? process.env.AUDIT_STEPS.split(',') : null;
const SAMPLES = [800, 2500, 5000, 9000];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
// Serve the same files straight from disk inside the browser, so a stalled local socket cannot fail the run.
await page.route(`http://127.0.0.1:${server.address().port}/**`, (route) => {
  const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ path: file, contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
});
const consoleErrors = [];
page.on('pageerror', (e) => consoleErrors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
// Wait for the page's structure only; the talk's own preload is waited for below. On this PC a cold file read
// can stall for seconds, which pushed the full "load" event past 30 s and failed runs before any check.
await page.goto(`http://127.0.0.1:${server.address().port}/presentation/index.html?${V3 ? 'v3&' : ''}audit`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForSelector('#preload.done', { timeout: 120000 });
await page.click('#gate-start');
await page.waitForTimeout(1200);

const staticResult = await page.evaluate(() => window.__audit.static());
const steps = await page.evaluate(() => window.__talk.director.steps.map((s) => s.step.id));
const frames = [];
for (let i = 0; i < steps.length; i++) {
  if (only && !only.includes(steps[i])) continue;
  await page.evaluate((k) => { const d = window.__talk.director; if (k === 0) d.goto(0); else { d.goto(k - 1); setTimeout(() => d.next(), 700); } }, i);
  await page.waitForTimeout(700);
  // A step with per-click stops (the history walk) is checked at each stop, as a presenter clicks.
  for (let sub = 0; ; sub++) {
    let last = 0;
    for (const t of SAMPLES) {
      await page.waitForTimeout(t - last); last = t;
      const r = await page.evaluate(() => window.__audit.frame());
      frames.push({ ...r, step: sub ? `${steps[i]}#${sub + 1}` : steps[i], at_ms: t });
    }
    const more = await page.evaluate(() => { const c = window.__talk.ctx; return !!(c.subNext && c.subNext()); });
    if (!more) break;
  }
}
await browser.close();
server.close();

// Group repeated problems so the report reads as a to-do list.
const byKey = new Map();
const note = (check, what, where) => { const k = `${check}|${what}`; if (!byKey.has(k)) byKey.set(k, { check, what, where: new Set() }); byKey.get(k).where.add(where); };
staticResult.problems.forEach((p) => note(p.check, p.what, 'world'));
frames.forEach((f) => f.problems.forEach((p) => note(p.check, p.what, f.step)));
const problems = [...byKey.values()].map((p) => ({ check: p.check, what: p.what, where: [...p.where] }));
const counts = problems.reduce((o, p) => { o[p.check] = (o[p.check] || 0) + 1; return o; }, {});
const slow = frames.filter((f) => f.frameMs > 33).map((f) => `${f.step}@${f.at_ms}ms ${f.frameMs}ms`);
const report = {
  date: new Date().toISOString().slice(0, 10), viewport: `${vw}x${vh}`, objects_checked: staticResult.counted,
  samples: frames.length, failures: problems.length + consoleErrors.length, counts, console_errors: consoleErrors, slow_frames: slow, problems,
};
fs.writeFileSync(path.join(here, V3 ? 'audit_report_v3.json' : 'audit_report.json'), `${JSON.stringify(report, null, 1)}\n`);
// Sightlines: every camera position and look target seen, so the world keeps trees out of them.
if (!only) {
  const seen = new Set();
  const lines = frames.map((f) => ({ cam: f.cam, look: f.look })).filter((l) => { const k = `${l.cam}|${l.look}`; if (seen.has(k)) return false; seen.add(k); return true; });
  // Camera distances adapt to the screen shape, so each viewport keeps its own set; the world
  // keeps trees out of all of them.
  const file = path.join(root, 'presentation', 'data', V3 ? 'sightlines_v3.json' : 'sightlines.json');
  let byViewport = {};
  try { const old = JSON.parse(fs.readFileSync(file, 'utf8')); byViewport = old.byViewport || {}; } catch (e) { byViewport = {}; }
  byViewport[`${vw}x${vh}`] = lines;
  const all = Object.values(byViewport).flat();
  const out = { note: 'Written by presentation/tools/audit.mjs: camera positions and look targets of every step, per viewport. world/detail.js keeps trees out of these lines of sight.', byViewport, lines: all };
  fs.writeFileSync(file, `${JSON.stringify(out)}\n`);
}
console.log(`objects ${report.objects_checked}, samples ${report.samples}, failures ${report.failures}`, counts);
problems.slice(0, 60).forEach((p) => console.log(`- [${p.check}] ${p.what}  (${p.where.slice(0, 6).join(', ')}${p.where.length > 6 ? ', ...' : ''})`));
process.exit(report.failures ? 1 : 0);
