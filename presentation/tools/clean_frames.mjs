// usage: node cleanframes.mjs <url> <outDir> <stepId:waitMs>...
// Plays each step forward and saves a frame of the 3D stage only (captions, panels, labels hidden).
import { chromium } from 'playwright';
const [url, outDir, ...specs] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const logs = [];
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(url);
await page.waitForSelector('#preload.done', { timeout: 120000 });
await page.click('#gate-start').catch(() => {});
await page.waitForTimeout(1500);
await page.addStyleTag({ content: '#hud, #labels, #card, .letterbox, #gate, #preload { visibility: hidden !important; opacity: 0 !important; }' });
const all = await page.evaluate(() => window.__talk.director.steps.map((s) => s.step.id));
for (const spec of specs) {
  const [id, w] = spec.split(':');
  const i = all.indexOf(id);
  await page.evaluate((k) => { const d = window.__talk.director; if (k === 0) d.goto(0); else { d.goto(k - 1); setTimeout(() => d.next(), 900); } }, i);
  await page.waitForTimeout(900 + Number(w || 6000));
  // Cards are skipped in stills: clear any card still on screen before the frame.
  await page.evaluate(() => { if (window.__talk.ctx.cards) window.__talk.ctx.cards.clear(); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${id}.png` });
}
console.log(logs.join('\n') || 'frames ok');
await browser.close();
