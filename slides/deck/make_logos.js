// Renders the deck's logos and icons to PNG.
// - Brand glyphs from Simple Icons (CC0 data, official brand colours) for tools that are in it.
// - Official logo files from each project's own repository (slides/deck/logos/src/, see logos/SOURCES.md).
// - Line icons from Lucide (ISC licence), drawn in the deck's ink colours.
// Usage: NODE_PATH=<folder with simple-icons, lucide-static, sharp> node make_logos.js
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const si = require('simple-icons');

const DECK = __dirname;
const SRC = path.join(DECK, 'logos', 'src');
const OUT_LOGO = path.join(DECK, 'logos');
const OUT_ICON = path.join(DECK, 'icons');
const LUCIDE = path.join(path.dirname(require.resolve('lucide-static/package.json')), 'icons');

/** Rasterize an SVG or PNG to a transparent PNG no taller than h and no wider than w. */
async function render(input, file, w = 640, h = 320) {
  await sharp(input, { density: 300, limitInputPixels: false }).resize(w, h, { fit: 'inside', withoutEnlargement: false }).png().toFile(path.join(OUT_LOGO, file));
}

/** A Simple Icons glyph in its official brand colour. */
async function brand(slug, file) {
  const icon = Object.values(si).find((x) => x && x.slug === slug);
  if (!icon) throw new Error(`no simple-icon ${slug}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`;
  await sharp(await sharp(Buffer.from(svg), { density: 1200 }).resize(320, 320).png().toBuffer()).trim().png().toFile(path.join(OUT_LOGO, file));
  return `${icon.title} (#${icon.hex})`;
}

/** A Lucide line icon in one colour. */
async function line(name, hex, file) {
  let svg = fs.readFileSync(path.join(LUCIDE, `${name}.svg`), 'utf8');
  svg = svg.replace(/currentColor/g, `#${hex}`).replace(/stroke-width="[\d.]+"/, 'stroke-width="2.2"');
  await sharp(Buffer.from(svg), { density: 1200 }).resize(256, 256).png().toFile(path.join(OUT_ICON, file));
}

(async () => {
  fs.mkdirSync(OUT_LOGO, { recursive: true });
  fs.mkdirSync(OUT_ICON, { recursive: true });
  const brands = {
    claude: 'claude', anthropic: 'anthropic', python: 'python', numpy: 'numpy', pandas: 'pandas', scipy: 'scipy',
    pytest: 'pytest', yaml: 'yaml', latex: 'latex', github: 'github', git: 'git', githubactions: 'githubactions',
    threejs: 'threedotjs', gsap: 'greensock', chrome: 'googlechrome', nodejs: 'nodedotjs', webgpu: 'webgpu', ieee: 'ieee',
  };
  for (const [file, slug] of Object.entries(brands)) console.log('brand', file, await brand(slug, `${file}.png`));

  // Official files from the projects themselves.
  await render(path.join(SRC, 'matplotlib.svg'), 'matplotlib.png', 900, 260);
  await render(path.join(SRC, 'networkx.svg'), 'networkx_banner.png', 1200, 280);
  const nx = await sharp(path.join(SRC, 'networkx.svg'), { density: 300, limitInputPixels: false }).resize({ height: 600 }).png().toBuffer();
  const meta = await sharp(nx).metadata();
  await sharp(nx).extract({ left: 0, top: 0, width: Math.round(meta.width * 0.205), height: meta.height }).trim().png().toFile(path.join(OUT_LOGO, 'networkx.png'));
  await render(path.join(SRC, 'highs.png'), 'highs.png', 400, 400);
  await render(path.join(SRC, 'qunetsim_favicon.png'), 'qunetsim.png', 400, 400);
  await render(path.join(SRC, 'playwright.svg'), 'playwright.png', 400, 400);
  await render(path.join(SRC, 'coin-or.png'), 'pulp_coinor.png', 400, 400);
  await render(path.join(SRC, 'openai.png'), 'openai.png', 400, 400);
  await render(path.join(SRC, 'tonejs.png'), 'tonejs.png', 400, 400);
  const utpb = fs.readFileSync(path.join(SRC, 'utpb.svg'), 'utf8');
  await render(Buffer.from(utpb), 'utpb.png', 1400, 312);
  await render(Buffer.from(utpb.replace('<path d="M96.76', '<path fill="#F3EDE4" d="M96.76')), 'utpb_white.png', 1400, 312);
  console.log('official logos done');

  // Line icons: dark ink for use inside coloured circles, light ink for use on the dark slides.
  const icons = ['users', 'bot', 'shield-check', 'hammer', 'search', 'clapperboard', 'flask-conical', 'gavel', 'scan-search',
    'clipboard-check', 'scroll-text', 'lock', 'file-search', 'hand', 'database', 'list-checks', 'bug', 'grid-3x3', 'file-text',
    'book-open', 'list', 'calendar-days', 'circle-x', 'eye', 'monitor-play', 'presentation', 'terminal', 'target', 'cpu', 'sparkles'];
  for (const n of icons) {
    await line(n, '070B16', `${n}_dark.png`);
    await line(n, 'F3EDE4', `${n}_light.png`);
  }
  console.log('icons done:', icons.length);
})();
