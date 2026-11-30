/**
 * Smoke run for the live talk: serves the repository, opens the talk in Chrome, steps through
 * every step and records console errors, the backend and frame rate. Runs twice: WebGPU at the
 * normal tier, then the WebGL2 fallback at the low tier with the CPU slowed 4x (a stand-in for a
 * classroom PC, at a 4:3 1024 by 768 size like an old projector). Writes presentation/tools/smoke_report.json (smoke_report_v3.json with TALK=v3) and screenshots to tools/out/.
 *
 * Needs Playwright (not a project dependency). Run, for example:
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node presentation/tools/smoke.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const outDir = path.join(here, 'out');
fs.mkdirSync(outDir, { recursive: true });
const modPath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modPath ? pathToFileURL(modPath).href : 'playwright');
const DWELL = Number(process.env.SMOKE_DWELL_MS || 2600);
// v2 is the default talk; SMOKE_V1=1 walks the v1 fallback (index.html?v1); TALK=v3 walks the
// "How we checked it" talk (index.html?v3) and writes smoke_report_v3.json, so v2's report is untouched.
const V3 = process.env.TALK === 'v3';
const V1 = !!process.env.SMOKE_V1 && !V3;
const SCRIPT = path.join(root, V3 ? 'presentation/story/script_v3.json' : V1 ? 'presentation/story/script.json' : 'presentation/story/script_v2.json');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };

/** Serve the repository root on a free port. @returns {Promise<{server: object, port: number}>} */
function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

/**
 * Walk the whole talk once.
 * @param {object} browser Playwright browser.
 * @param {string} url Talk URL.
 * @param {{name: string, throttle?: number}} mode Run settings.
 * @returns {Promise<object>} Result for the report.
 */
async function walk(browser, url, mode) {
  const page = await browser.newPage({ viewport: mode.viewport || { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  if (mode.throttle) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: mode.throttle });
  }
  await page.goto(url);
  // Wait for the preload (models, textures, shader warm-up), then leave the gate.
  await page.waitForSelector('#preload.done', { timeout: 120000 }).catch(() => errors.push('preload did not finish'));
  await page.waitForTimeout(800);
  await page.keyboard.press('Enter');
  const total = await page.evaluate(() => window.__talk.director.steps.length);
  const steps = [];
  const expectedIds = JSON.parse(fs.readFileSync(SCRIPT, 'utf8')).scenes.flatMap((sc) => sc.steps.map((st) => st.id));
  for (let i = 0; i < total; i++) {
    // Wait until the talk reports this step (a slow machine may take a moment to set up a scene).
    await page.waitForFunction((id) => location.hash === `#/${id}`, expectedIds[i], { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(DWELL);
    const info = await page.evaluate(() => ({ id: location.hash.slice(2), fps: Math.round(1000 / window.__talk.stage.frameMs()), tier: window.__talk.quality.current().name }));
    steps.push(info);
    await page.screenshot({ path: path.join(outDir, `${mode.name}_${String(i).padStart(2, '0')}_${info.id}.png`) });
    if (i < total - 1) {
      // Some steps have sub-steps (one history card per click): press until the step changes.
      const before = info.id;
      for (let k = 0; k < 8; k++) {
        await page.keyboard.press('ArrowRight');
        // Give a slow scene up to 10 s to set up before pressing again (a second press would skip a step).
        // 5 s was too short on the 4x-slowed WebGL path when the PC was busy: one scene took longer and was skipped.
        const changed = await page.waitForFunction((b) => location.hash.slice(2) !== b, before, { timeout: 10000 }).then(() => true).catch(() => false);
        if (changed) break;
      }
    }
  }
  const backend = await page.evaluate(() => document.documentElement.dataset.backend);
  await page.close();
  const ids = steps.map((s) => s.id);
  const expected = await (async () => { const s = JSON.parse(fs.readFileSync(SCRIPT, 'utf8')); return s.scenes.flatMap((sc) => sc.steps.map((st) => st.id)); })();
  const missing = expected.filter((id) => !ids.includes(id));
  const slowest = [...steps].sort((a, b) => a.fps - b.fps).slice(0, 5).map((s) => `${s.id}:${s.fps}`);
  return { backend, steps: steps.length, min_fps: Math.min(...steps.map((s) => s.fps)), median_fps: steps.map((s) => s.fps).sort((a, b) => a - b)[Math.floor(steps.length / 2)], slowest_steps: slowest, final_tier: steps[steps.length - 1].tier, missing_steps: missing, errors };
}

const { server, port } = await serve();
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const base = `http://127.0.0.1:${port}/presentation/index.html`;
const runs = {};
const flag = V3 ? 'v3' : V1 ? 'v1' : '';
const q = flag ? `?${flag}&` : '?';
runs.WebGPU = await walk(browser, flag ? `${base}?${flag}` : base, { name: flag ? `${flag}_webgpu` : 'webgpu' });
runs.WebGL2 = await walk(browser, `${base}${q}webgl&tier=low`, { name: flag ? `${flag}_webgl_low` : 'webgl_low_cpu4x_4by3', throttle: 4, viewport: { width: 1024, height: 768 } });
await browser.close();
server.close();
const failures = Object.values(runs).reduce((n, r) => n + r.errors.length + r.missing_steps.length, 0);
const report = { date: new Date().toISOString().slice(0, 10), script: flag || 'v2', dwell_ms: DWELL, failures, runs };
fs.writeFileSync(path.join(here, V3 ? 'smoke_report_v3.json' : 'smoke_report.json'), `${JSON.stringify(report, null, 1)}\n`);
console.log(JSON.stringify(report, null, 1));
process.exit(failures ? 1 : 0);
