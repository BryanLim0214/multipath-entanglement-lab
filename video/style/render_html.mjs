// Render a 1920x1080 HTML style frame to PNG. Usage: node render_html.mjs <in.html> <out.png>
import { chromium } from 'file:///C:/Users/Bryan/AppData/Local/Temp/claude/a64e3bd47219c6e6/434e1eaf-8f93-4df4-b7a3-89ef740d1800/scratchpad/pwtools/node_modules/playwright/index.mjs';
import { pathToFileURL } from 'node:url';

const [, , input, output] = process.argv;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(pathToFileURL(input).href, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: output });
await browser.close();
console.log('wrote', output);
