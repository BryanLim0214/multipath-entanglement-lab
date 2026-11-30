// Builds the final presentation, in the exact order of PresentationInstructions.docx (slides 1 to 12, a
// closing slide, then backups). Earlier deck builder this grew from: build_v3_pptx.js. Our work, our AI agent team and how we prompted
// it, what we found, our extension and our checks, with still frames from the 3D talks. Every number is
// read from presentation/data/story.json (and the talk scripts and audit reports) at build time.
// Usage: NODE_PATH=<pptxgenjs install> APPLY_THEME=<pptx skill>/scripts/apply_theme.js
//        node build_v3_pptx.js <repoRoot> <out.pptx>
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const JSZip = require('jszip');
const { applyTheme } = require(process.env.APPLY_THEME);

const ROOT = process.argv[2];
const OUT = process.argv[3];
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const story = readJson('presentation/data/story.json');
const N = story.num;
const V3 = story.v3;
const talks = ['v2', 'v3'].map((v) => readJson(`presentation/story/script_${v}.json`));
const audits = ['audit_report.json', 'audit_report_v3.json'].map((f) => readJson(`presentation/tools/${f}`));

/** One value as the talks show it (same rules as presentation/js/text.js). */
function formatValue(raw, mode) {
  if (mode === 'pct') return `${Math.round(Number(raw) * 100)}%`;
  if (/^\d{5,}$/.test(String(raw))) return Number(raw).toLocaleString('en-US');
  return String(raw);
}
/** Fill {{key}} and {{pct:key}} from story.num; a missing key is an error. */
function F(t) {
  return String(t).replace(/\{\{(?:(pct):)?([A-Za-z0-9]+)\}\}/g, (_, mode, key) => {
    if (!(key in N)) throw new Error(`story.json has no key "${key}"`);
    return formatValue(N[key], mode || '');
  });
}
const pct = (k) => formatValue(N[k], 'pct');
/** A difference of two shares, as whole percentage points. */
const pts = (k) => `${Math.round(Number(N[k]) * 100)} percentage points`;
const num = (k) => Number(N[k]);
const IMG = (name) => path.join(__dirname, name.includes('/') ? '' : 'img_v3', name.endsWith('.jpg') ? name : `${name}.jpg`);

const THEME = {
  name: 'Night studio',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '070B16', lt1: 'F3EDE4', dk2: '0B1020', lt2: 'B9AE9F',
    accent1: 'FFB347', accent2: '56B4E9', accent3: 'FF6B3D', accent4: '2FD3A0', accent5: '18223B', accent6: '8A7F72',
    hlink: '56B4E9', folHlink: 'B9AE9F',
  },
};
const HEX = THEME.colors;
const MONO = 'Consolas';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pres.title = 'Does splitting the load help? Rechecking a quantum network study';
const AUTHORS = [].concat(talks[1].authors).join(' and ');
pres.author = AUTHORS;
pres.company = 'University of Texas of the Permian Basin';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const TOTAL = 14;

const FOOT = 'Does splitting the load help?  ·  Lim and Akinmade  ·  UTPB';
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.62, w: 12.1, h: 0.8, fontSize: 30, color: C.background1, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.02, w: 7, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.02, w: 0.5, h: 0.3, fontSize: 10, color: HEX.accent6, align: 'right' },
});
pres.defineSlideMaster({ title: 'FULL', background: { color: HEX.dk1 }, objects: [] });

/** Plain text box. */
function text(s, t, o) {
  // An empty run makes PowerPoint refuse the whole file once Morph links the slides, so never write one.
  if (Array.isArray(t) && t.some((r) => r.text === '')) throw new Error('empty text run');
  s.addText(t, { isTextBox: true, margin: 0, color: C.background1, fontSize: 15, valign: 'top', ...o });
}
/** The small gold label above a title. */
function kicker(s, t, x = 0.6, y = 0.3) { text(s, t.toUpperCase(), { x, y, w: 8, h: 0.3, fontSize: 11, bold: true, charSpacing: 2, color: C.accent1, objectName: '!!kicker' }); }
/** Where we are: one dot per main slide in the footer; the gold one slides along (Morph). */
function progress(s, i) {
  const step = 0.26; const x0 = 12.0 - TOTAL * step;
  for (let k = 0; k < TOTAL; k++) s.addShape(pres.shapes.OVAL, { x: x0 + k * step, y: 7.1, w: 0.11, h: 0.11, fill: { color: HEX.accent5 }, line: { color: HEX.accent6, width: 0.5 }, objectName: `dot ${k + 1}` });
  s.addShape(pres.shapes.OVAL, { x: x0 + i * step - 0.025, y: 7.075, w: 0.16, h: 0.16, fill: { color: HEX.accent1 }, line: { color: HEX.accent1 }, objectName: '!!now' });
}
/** A slide on the content layout. */
function content(i, kick, title, section) {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: section });
  kicker(s, kick);
  s.addText(title, { placeholder: 'title' });
  progress(s, i);
  return s;
}
/** A numbered gold circle (the deck's motif). */
function badge(s, n, x, y, hex = C.accent1, d = 0.42) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: hex }, line: { color: hex }, objectName: `badge ${n}` });
  s.addText(String(n), { isTextBox: true, x, y, w: d, h: d, margin: 0, align: 'center', valign: 'middle', fontSize: 14, bold: true, color: C.text1 });
}
const LOGO = (n) => path.join(__dirname, 'logos', `${n}.png`);
const ICON = (n, ink = 'dark') => path.join(__dirname, 'icons', `${n}_${ink}.png`);
/** Width and height of a PNG, read from its header. */
function pngSize(file) { const b = fs.readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
/** Place an image inside a box, keeping its shape, centred. */
function fitImage(s, file, x, y, w, h, alt, name) {
  const { w: iw, h: ih } = pngSize(file); const r = Math.min(w / iw, h / ih); const dw = iw * r; const dh = ih * r;
  s.addImage({ path: file, x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh, altText: alt, objectName: name });
}
/** A real logo on a white tile, like an app icon (see logos/SOURCES.md). wide stretches the tile for wordmarks. */
function logoChip(s, n, x, y, size, alt, wide = 1) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: size * wide, h: size, rectRadius: 0.06, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF' }, objectName: `logo tile ${n}` });
  const pad = size * 0.14; fitImage(s, LOGO(n), x + pad, y + pad, size * wide - 2 * pad, size - 2 * pad, alt, `logo ${n}`);
  return x + size * wide;
}
/** A line icon (Lucide) inside a coloured circle: the deck's motif. */
function iconBadge(s, n, x, y, hex = C.accent1, d = 0.42) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: hex }, line: { color: hex }, objectName: `icon badge ${n}` });
  const q = d * 0.23; fitImage(s, ICON(n, 'dark'), x + q, y + q, d - 2 * q, d - 2 * q, `${n} icon`, `icon ${n}`);
}
/** A light line icon straight on the dark slide. */
function lineIcon(s, n, x, y, size) { fitImage(s, ICON(n, 'light'), x, y, size, size, `${n} icon`, `icon ${n}`); }
/** A soft card, optionally with a colored left edge. */
function card(s, x, y, w, h, name, edge) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.07, fill: { color: HEX.accent5 }, line: { color: HEX.accent5 }, objectName: name });
  if (edge) s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.12, w: 0.06, h: h - 0.24, fill: { color: edge }, line: { color: edge }, objectName: `${name} edge` });
}
/** A big number with a label under it. */
function stat(s, x, y, w, value, label, color, size = 40) {
  text(s, value, { x, y, w, h: size / 52, fontFace: 'Cambria', fontSize: size, color });
  text(s, label, { x, y: y + size / 52 + 0.02, w, h: 0.62, fontSize: 13, color: C.background2 });
}
/** A 3D frame filling a box (frames are 16:9; 'cover' crops the rest). Named for Morph. */
function pic(s, file, x, y, w, h, alt, name = '!!frame') {
  s.addImage({ path: IMG(file), x, y, w, h, sizing: { type: 'cover', w, h }, altText: alt, objectName: name });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: HEX.dk1, transparency: 100 }, line: { color: '2B3550', width: 0.75 }, objectName: `${name} border` });
}
/** An arrow between two points. */
function arrow(s, x1, y1, x2, y2, hex = HEX.accent6) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001, flipH: x2 < x1, flipV: y2 < y1, line: { color: hex, width: 1.5, endArrowType: 'triangle' } });
}
/** Real lines of the project's code (read from the source by the exporter), with line numbers and one gold line. */
function codeCard(s, key, x, y, w, caption, fontSize = 13) {
  const sn = typeof key === 'string' ? V3.snippets[key] : key;
  const lineH = fontSize * 1.32 / 72;
  const h = 0.5 + sn.code.length * lineH + 0.18;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.06, fill: { color: HEX.dk1 }, line: { color: '2B3550', width: 0.75 }, objectName: `code ${sn.func}` });
  const py = sn.file.endsWith('.py');
  if (py) logoChip(s, 'python', x + 0.18, y + 0.11, 0.3, 'Python logo');
  text(s, `${sn.file}  ·  ${sn.func}()  ·  lines ${sn.start} to ${sn.end}`, { x: x + (py ? 0.6 : 0.2), y: y + 0.14, w: w - (py ? 0.8 : 0.4), h: 0.28, fontFace: MONO, fontSize: 10.5, color: C.accent6 });
  const runs = [];
  sn.code.forEach((line, i) => {
    const hot = i === sn.highlight;
    runs.push({ text: `${String(sn.start + i).padStart(3)}  `, options: { color: HEX.accent6 } });
    runs.push({ text: line.replace(/\s+#\s.*$/, ''), options: { color: hot ? HEX.accent1 : HEX.lt1, bold: hot, breakLine: i < sn.code.length - 1 } });
  });
  text(s, runs, { x: x + 0.2, y: y + 0.48, w: w - 0.3, h: sn.code.length * lineH + 0.05, fontFace: MONO, fontSize, lineSpacingMultiple: 1.0 });
  if (caption) text(s, caption, { x, y: y + h + 0.08, w, h: 0.5, fontSize: 12.5, color: C.background2 });
  return y + h;
}
/** A terminal box with commands. */
function terminal(s, lines, x, y, w, fontSize = 12) {
  const h = 0.28 + lines.length * fontSize * 1.35 / 72 + 0.12;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.06, fill: { color: HEX.dk1 }, line: { color: '2B3550', width: 0.75 }, objectName: 'terminal' });
  text(s, lines.map((l, i) => ({ text: l, options: { color: l.startsWith('#') ? HEX.accent6 : HEX.lt1, breakLine: i < lines.length - 1 } })), { x: x + 0.2, y: y + 0.16, w: w - 0.35, h: h - 0.25, fontFace: MONO, fontSize });
}
/** A quiet chart frame shared by both bar charts. */
function barChart(s, items, o) {
  s.addChart(pres.charts.BAR, [{ name: o.series, labels: items.map((i) => i[0]), values: items.map((i) => i[1]) }], {
    x: o.x, y: o.y, w: o.w, h: o.h, barDir: 'col', objectName: o.name, barGapWidthPct: 55,
    chartColors: items.map((i) => i[2]),
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0%', dataLabelColor: HEX.lt1, dataLabelFontSize: 16, dataLabelFontBold: true, dataLabelFontFace: '+mn-lt',
    showTitle: true, title: o.title, titleColor: HEX.lt1, titleFontSize: 13, titleFontFace: '+mn-lt',
    showLegend: false, catAxisLabelColor: HEX.lt2, valAxisLabelColor: HEX.lt2, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
    valAxisLabelFormatCode: '0%', valAxisMaxVal: o.max, valAxisMinVal: 0, valAxisMajorUnit: 0.2, valGridLine: { color: '2B3550', size: 0.75 }, catGridLine: { style: 'none' },
    catAxisLineShow: false, valAxisLineShow: false,
  });
}

const AI = V3.ai;
const aiRow = (re, field = 'task') => { const r = AI.find((x) => re.test(x[field] || '')); if (!r) throw new Error(`no AI log row for ${re}`); return r; };
const pull = (re, s) => { const m = re.exec(s); if (!m) throw new Error(`not found: ${re}`); return m[1]; };
const nDays = new Set(AI.map((r) => r.date)).size;
const nRejectedAll = AI.filter((r) => String(r.rejected || '').trim()).length;
const nCodexAll = AI.filter((r) => /codex/i.test(JSON.stringify(r))).length;
const nTests = pull(/(\d+) passed/, fs.readFileSync(path.join(__dirname, 'terminal', 'tests.txt'), 'utf8'));
const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const sayOf = (id) => {
  for (const sc of talks[1].scenes) for (const st of sc.steps) if (st.id === id) return F(st.say);
  throw new Error(`no step ${id}`);
};

// ================= The talk, in the order the presentation instructions ask for =================
// (docs: PresentationInstructions.docx, section 2: slides 1 to 12, plus a closing slide)
const TALK_DATE = process.env.TALK_DATE || 'December 2026';
const ver3 = V3.versions;
const SETUP_F = [`git clone ${V3.setup.repo}`, `cd ${path.basename(V3.setup.repo, '.git')}`, V3.setup.commands[0], V3.setup.commands[1], V3.setup.commands[4]];
const CL = readJson('presentation/data/checklist.json');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
/** The flow-style YAML lines of tests/toy_expected.md, turned into JSON (the toys are read, not retyped). */
function flowYaml(str) {
  return JSON.parse(str
    .replace(/\[([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)\]/g, (m, inner) => `[${inner.split(',').map((x) => `"${x.trim()}"`).join(', ')}]`)
    .replace(/([{,]\s*)([A-Za-z_]\w*):/g, '$1"$2":')
    .replace(/:\s*([A-Za-z_]\w*)(\s*[,}])/g, ': "$1"$2'));
}
const TOYS = (() => {
  const block = read('tests/toy_expected.md').split('```yaml')[1].split('```')[0];
  const out = {};
  for (const name of ['toy1', 'toy2']) {
    const part = block.split(`${name}:`)[1].split(/\ntoy\d:/)[0];
    const field = (k) => { const m = new RegExp(`\\n\\s+${k}: (.*)`).exec(part); return m ? m[1].replace(/\s+#.*$/, '').trim() : null; };
    out[name] = { I: Number(field('I')), f: field('f'), edges: JSON.parse(field('edges')), requests: flowYaml(field('requests')), expected: flowYaml(field('expected')) };
  }
  return out;
})();
const LOAD = read('experiments/configs/load.yaml');
const LOAD_R = JSON.parse(/\nR: (\[.*\])/.exec(LOAD)[1]);
const LOAD_Q = JSON.parse(/\nq: (\[.*\])/.exec(LOAD)[1])[0];
const DROPS = /for drop in \(([^)]*)\)/.exec(read('partB_qunetsim/run_partB.py'))[1].split(',').map((x) => Number(x.trim()));
const HYPOTHESIS = /## Hypothesis\r?\n([\s\S]*?)\r?\n\r?\n/.exec(read('docs/scope_note.md'))[1].replace(/\*\*/g, '').replace(/`/g, '').trim();
/** Real lines of a source file, found by a pattern, in the same shape as the exporter's snippets. */
function srcSnippet(file, func, re, count, hl) {
  const lines = read(file).split(/\r?\n/);
  const i = lines.findIndex((l) => re.test(l));
  if (i < 0) throw new Error(`no ${re} in ${file}`);
  const body = lines.slice(i, i + count);
  const pad = Math.min(...body.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
  return { file, func, start: i + 1, end: i + count, code: body.map((l) => l.slice(pad)), highlight: hl };
}
const HOOK = srcSnippet('partB_qunetsim/routing.py', 'crosscheck_native_swap', /net\.quantum_routing_algo, net\.use_ent_swap = dispenser, True/, 1, 0);
/** A small network drawing: lines for links (optional capacity labels), circles for stations. */
function drawNet(s, nodes, edges, o = {}) {
  const r = o.r || 0.16;
  for (const [a, b, label, hex] of edges) {
    const [x1, y1] = nodes[a]; const [x2, y2] = nodes[b];
    s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001, flipV: (x2 - x1) * (y2 - y1) < 0, line: { color: hex || HEX.lt2, width: o.lw || 2 } });
    if (label !== undefined && label !== null) text(s, String(label), { x: (x1 + x2) / 2 - 0.17, y: (y1 + y2) / 2 - 0.13, w: 0.34, h: 0.26, fontSize: 11, bold: true, align: 'center', valign: 'middle', color: C.accent1, fill: { color: HEX.dk2 } });
  }
  for (const [id, [x, y]] of Object.entries(nodes)) {
    s.addShape(pres.shapes.OVAL, { x: x - r, y: y - r, w: 2 * r, h: 2 * r, fill: { color: HEX.accent5 }, line: { color: HEX.lt1, width: 1 }, objectName: `node ${id}` });
    if (!o.noLabels) text(s, String(id), { x: x - r, y: y - r, w: 2 * r, h: 2 * r, fontSize: o.fs || 10.5, bold: true, align: 'center', valign: 'middle' });
  }
}
/** A table in the deck's style. rows[0] is the header. */
function table(s, rows, x, y, w, colW, fontSize = 12) {
  const cells = rows.map((r, i) => r.map((c) => ({ text: String(c), options: { bold: i === 0, color: i === 0 ? HEX.accent1 : HEX.lt1, fill: { color: i === 0 ? HEX.accent5 : HEX.dk1 } } })));
  s.addTable(cells, { x, y, w, colW, fontSize, fontFace: THEME.bodyFontFace, border: { type: 'solid', color: '2B3550', pt: 0.75 }, margin: 0.06, valign: 'middle' });
}
/** A real experiment figure, fitted into a box, with its caption underneath. */
function figure(s, file, x, y, w, h, alt, caption) {
  fitImage(s, path.join(ROOT, 'figures', file), x, y, w, h, alt, `figure ${file}`);
  if (caption) text(s, caption, { x, y: y + h + 0.06, w, h: 0.55, fontSize: 12, color: C.background2 });
}
/** A backup slide (after the closing slide). */
function backupSlide(kick, title) {
  const b = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Backup' });
  kicker(b, `Backup: ${kick}`);
  b.addText(title, { placeholder: 'title' });
  return b;
}
const AGENT_NOTE = 'Written by our AI agents to our instructions; ';

let s;
// ---------- 1. Title ----------
{
  pres.addSection({ title: 'Opening' });
  s = pres.addSlide({ masterName: 'FULL', sectionTitle: 'Opening' });
  pic(s, 'title', 0, 0, 13.333, 7.5, 'The 3D workbench studio of our second talk at night: the long bench with its three trays');
  kicker(s, 'Quantum networks final project', 0.7, 0.6);
  text(s, 'Does splitting the load help?\nRechecking a quantum network study', { x: 0.7, y: 0.95, w: 11.5, h: 1.55, fontFace: 'Cambria', fontSize: 40, objectName: '!!headline' });
  text(s, 'Reproducing multipath entanglement distribution, checking it in QuNetSim, and testing one extension', { x: 0.7, y: 2.6, w: 11.9, h: 0.45, fontSize: 19, color: C.accent1 });
  logoChip(s, 'ieee', 0.7, 3.17, 0.42, 'IEEE logo', 2.3);
  text(s, 'Target paper: J. Halder, E. Matus and G. Fettweis, "On the Concurrent Multipath Entanglement Distribution in Quantum Networks", IEEE GLOBECOM 2024', { x: 1.85, y: 3.12, w: 8.6, h: 0.7, fontSize: 14, color: C.background2 });
  fitImage(s, LOGO('utpb_white'), 0.7, 6.32, 3.0, 0.62, 'The University of Texas Permian Basin logo', 'utpb logo');
  text(s, `${AUTHORS}  ·  ${TALK_DATE}`, { x: 3.95, y: 6.5, w: 8.6, h: 0.4, fontSize: 14 });
  s.addNotes('Introduce yourselves and the paper in one sentence: a 2024 IEEE GLOBECOM paper claims that splitting a request for entangled pairs over several routes serves more requests. We rebuilt it, checked it in a quantum network simulator, and tested one change. We used AI agents for the coding and say exactly how on slide 13.');
}

// ---------- 2. Problem statement ----------
{
  pres.addSection({ title: 'Problem and paper' });
  s = content(1, 'Problem statement', 'Why split a request over several routes?', 'Problem and paper');
  const t1 = TOYS.toy1;
  const ox = 0.9; const oy = 1.75;
  const P = { 1: [ox, oy + 1.35], 2: [ox + 2.2, oy + 0.15], 3: [ox + 2.2, oy + 2.55], 4: [ox + 2.2, oy + 1.35], 5: [ox + 4.4, oy + 1.35] };
  card(s, 0.6, 1.55, 5.5, 4.0, 'problem picture');
  drawNet(s, P, t1.edges.map(([a, b, c]) => [a, b, c]), { r: 0.2, fs: 12 });
  const big = t1.requests.reduce((m, r) => (r.n > m.n ? r : m));
  text(s, `A request needs ${big.n} pairs from station ${big.s} to station ${big.d}. The numbers are each link's pairs this window.`, { x: 0.85, y: 4.55, w: 5.1, h: 0.55, fontSize: 12.5, color: C.background2 });
  text(s, [{ text: 'No single route has enough; split over routes that share no link, it fits.', options: { bold: true, color: C.accent2 } }], { x: 0.85, y: 5.08, w: 5.1, h: 0.4, fontSize: 12.5 });
  const pts = [
    ['Pairs are made link by link', 'An entangled pair can only be made across one link, between neighbours; middle stations join pairs into longer ones (swapping).'],
    ['They are scarce and short-lived', 'Each link makes only a few pairs per time window, by chance, and unused pairs expire.'],
    ['Requests are all or nothing', 'A request needs n pairs between two far stations before its deadline.'],
    ['One route has a ceiling', 'Single path: all n pairs over one route, limited by its weakest link. Multipath: split them over routes that share no link.'],
  ];
  pts.forEach(([h, b], i) => {
    const y = 1.55 + i * 0.86;
    iconBadge(s, ['list', 'calendar-days', 'target', 'grid-3x3'][i], 6.45, y + 0.03, C.accent1, 0.4);
    text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 7.0, y, w: 5.7, h: 0.82, fontSize: 12.5 });
  });
  card(s, 6.45, 5.12, 6.25, 1.7, 'claim', HEX.accent1);
  text(s, "The paper's claim (its best-possible planners, q = 0.9): splitting turns fewer requests away", { x: 6.7, y: 5.2, w: 5.9, h: 0.5, fontSize: 12, color: C.background2 });
  stat(s, 6.7, 5.62, 2.6, pct('paperBRMPILPqNine'), 'turned away, multipath', C.accent2, 30);
  stat(s, 9.6, 5.62, 2.6, pct('paperBRSPILPqNine'), 'turned away, single path', C.accent3, 30);
  s.addNotes(F(`The core problem. Entangled pairs can only be made across one link at a time, and middle stations join them into longer pairs. Each link makes only a few pairs per window, by chance, and they expire. A request needs all of its pairs before its deadline. One route can carry at most its weakest link. In the drawing, a request for ${big.n} pairs from station ${big.s} to ${big.d} cannot fit on any single route, but it fits when split over routes that share no link. That is why people study multipath. The paper claims {{pct:paperBRMPILPqNine}} turned away with splitting against {{pct:paperBRSPILPqNine}} with one route, for its best-possible planners at q = 0.9.`));
}

// ---------- 3. Paper summary, in our own words ----------
{
  s = content(2, 'Paper summary, in our own words', 'The paper: network, requests, blocking ratio, ILP vs heuristic', 'Problem and paper');
  const boxes = [
    ['Network model', F('A grid of stations ({{gridCities}} in the small setup). Each link has M = {{attemptsM}} memories, so {{attemptsM}} tries per time window, each working with probability q. Unused pairs are thrown away at the end of each window. Every join lowers quality: with fresh quality {{linkFidelityF}} and a required {{minFidelityf}}, a route may have at most {{maxMiddle}} middle stations.'), 'grid-3x3'],
    ['Request model', 'Source, destination, n pairs, arrival time, duration, deadline and required quality. A request may be served in any window it fits; its priority rises to 1 on its last chance. It gets all n pairs in one window, or nothing.', 'target'],
    ['Blocking ratio', 'The share of requests never served before their deadline: blocked requests divided by all requests. Lower is better.', 'circle-x'],
    ['ILP vs heuristic', 'ILP: for each window, the provably best choice of which requests to serve and how to split them, within link capacities, routes that share no link, and the hop limit; exact but slow. Heuristic: a fast step-by-step walk that serves urgent requests first, splits only when needed, and lets a request take at most half a route\'s weakest link.', 'scale'],
  ];
  boxes.forEach(([h, b, ic], i) => {
    const x = 0.6 + (i % 2) * 6.15; const y = 1.55 + Math.floor(i / 2) * 2.7;
    card(s, x, y, 5.95, 2.5, `summary ${i + 1}`, HEX.accent1);
    iconBadge(s, ic === 'scale' ? 'gavel' : ic, x + 0.25, y + 0.18, C.accent1, 0.4);
    text(s, h, { x: x + 0.78, y: y + 0.22, w: 4.9, h: 0.35, fontSize: 15, bold: true, color: C.accent1 });
    text(s, b, { x: x + 0.25, y: y + 0.7, w: 5.5, h: 1.75, fontSize: 12.5 });
  });
  s.addNotes(F('Say each box in one or two sentences. Network: a grid; each link tries {{attemptsM}} times per window with probability q; pairs expire at the end of a window; each join loses quality, so routes are limited to {{maxMiddle}} middle stations. Requests: source, destination, how many pairs, a time window and a deadline; all or nothing. Blocking ratio: the share never served; lower is better. ILP: the best possible plan for each window, slower; heuristic: a fast rule of thumb with a sharing limit. Key point for later: the ILP has no sharing limit, the heuristic does.'));
}

// ---------- 4. Experimental setup and assumptions ----------
{
  pres.addSection({ title: 'Setup' });
  s = content(3, 'Experimental setup and assumptions', 'Setup: our model (Part A) and the QuNetSim check (Part B)', 'Setup');
  // Part A column
  card(s, 0.6, 1.55, 6.0, 5.25, 'setup A', HEX.accent2);
  logoChip(s, 'python', 0.85, 1.68, 0.36, 'Python logo');
  text(s, 'Part A: abstract model in Python', { x: 1.3, y: 1.7, w: 5.1, h: 0.35, fontSize: 15, bold: true, color: C.accent2 });
  const G = {}; let n = 1;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) G[n++] = [1.15 + c * 0.62, 2.45 + r * 0.62];
  const gEdges = []; for (let k = 1; k <= 9; k++) { if (k % 3 !== 0) gEdges.push([k, k + 1]); if (k <= 6) gEdges.push([k, k + 3]); }
  drawNet(s, G, gEdges, { r: 0.13, fs: 9 });
  text(s, F(`3 by 3 grid. {{requestsR}} requests per run, {{windowCount}} windows of {{windowSlots}} slots, M = {{attemptsM}} tries per link, q = {{qLow}} to {{qHigh}}; load test ${LOAD_R[0]} to ${LOAD_R[LOAD_R.length - 1]} requests at q = ${LOAD_Q}; {{seedsA}} seeds per point.`), { x: 2.8, y: 2.3, w: 3.65, h: 1.45, fontSize: 12 });
  text(s, F('Key assumptions (ASSUMPTIONS.md, {{assumptionCount}} in all) where the paper is silent:'), { x: 0.85, y: 4.05, w: 5.6, h: 0.32, fontSize: 12, bold: true });
  const asm = [
    'A1: pairs per request n is never given; n = 2, chosen on the split share only',
    'A3: the arrival formula gives arrival times, not gaps',
    'A5: the hop limit comes from a standard quality formula (ours, inferred)',
    'A8: a pair uses one seat per link; the sharing limit caps one request',
    'A27: a request needs its n pairs once per window, not in every slot',
  ];
  text(s, asm.map((a, i) => ({ text: a, options: { bullet: true, breakLine: i < asm.length - 1 } })), { x: 0.85, y: 4.4, w: 5.6, h: 2.3, fontSize: 11.5, color: C.background2, paraSpaceAfter: 2 });
  // Part B column
  card(s, 6.75, 1.55, 5.95, 5.25, 'setup B', HEX.accent4);
  logoChip(s, 'qunetsim', 7.0, 1.68, 0.36, 'QuNetSim logo');
  text(s, `Part B: QuNetSim ${ver3.qunetsim} (pinned), Python ${ver3.python}`, { x: 7.45, y: 1.7, w: 5.1, h: 0.35, fontSize: 15, bold: true, color: C.accent4 });
  drawNet(s, { A: [7.2, 2.6], B: [7.75, 2.6], C: [8.3, 2.6] }, [['A', 'B'], ['B', 'C']], { r: 0.13, fs: 9 });
  text(s, 'chain', { x: 7.05, y: 2.85, w: 1.4, h: 0.25, fontSize: 10.5, color: C.accent6, align: 'center' });
  drawNet(s, { S: [8.85, 2.65], a1: [9.35, 2.3], a2: [9.85, 2.3], D: [10.35, 2.65], b1: [9.35, 3.0], b2: [9.85, 3.0] }, [['S', 'a1'], ['a1', 'a2'], ['a2', 'D'], ['S', 'b1'], ['b1', 'b2'], ['b2', 'D']], { r: 0.13, noLabels: true });
  text(s, 'two separate branches', { x: 8.7, y: 3.2, w: 1.8, h: 0.25, fontSize: 10.5, color: C.accent6, align: 'center' });
  const G2 = {}; n = 1;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) G2[n++] = [10.95 + c * 0.42, 2.3 + r * 0.42];
  drawNet(s, G2, gEdges, { r: 0.1, noLabels: true });
  text(s, '3 by 3 grid', { x: 10.85, y: 3.35, w: 1.05, h: 0.25, fontSize: 10.5, color: C.accent6, align: 'center' });
  const pb = [
    F('Multipath: our function picks k = 2 routes that share no link and plugs into QuNetSim\'s routing hook; pairs are split evenly and built hop by hop, with a real Bell measurement and correction.'),
    F('Failures made visible: QuNetSim\'s own link loss never touches entangled pairs, so each link gets M tries per window, each landing with probability q ({{pbTwoM}} tries on the branches, {{pbGridM}} on the grid).'),
    `Lost messages: QuNetSim's packet drop rate, ${DROPS.filter((d) => d > 0).join(', ')} (with q = 1, so only drops cause failure).`,
    F('{{pbSeeds}} seeds per setting, the same for single path and multipath.'),
  ];
  text(s, pb.map((a, i) => ({ text: a, options: { bullet: true, breakLine: i < pb.length - 1 } })), { x: 7.0, y: 3.6, w: 5.5, h: 3.1, fontSize: 11.5, paraSpaceAfter: 3 });
  s.addNotes(F(`Part A is our own Python model of the paper: the 3 by 3 grid, {{requestsR}} requests per run, {{attemptsM}} tries per link, q from {{qLow}} to {{qHigh}}, and a load test from ${LOAD_R[0]} to ${LOAD_R[LOAD_R.length - 1]} requests at q = ${LOAD_Q}, with {{seedsA}} seeds per point. Where the paper is silent we wrote the choice down; name the five on screen. Part B uses QuNetSim ${ver3.qunetsim}, pinned, on Python ${ver3.python}. Three networks: a chain, two separate branches, and the grid. Multipath plugs our k = 2 routing function into QuNetSim's routing hook. To make failures happen we give each link a budget of tries, because QuNetSim's built-in link loss does not affect entangled pairs; and we test lost messages with its packet drop rate. {{pbSeeds}} seeds per setting.`));
}

// ---------- 5. Part A: correctness check ----------
{
  pres.addSection({ title: 'Part A' });
  s = content(4, 'Part A: correctness check', 'Correctness: two toy networks, and the heuristic never beats the ILP', 'Part A');
  const t1 = TOYS.toy1; const t2 = TOYS.toy2;
  card(s, 0.6, 1.55, 6.0, 2.95, 'toy 1', HEX.accent2);
  text(s, `Toy 1 (${new Set(t1.edges.flatMap(([a, b]) => [a, b])).size} stations): is splitting needed?`, { x: 0.85, y: 1.65, w: 5.6, h: 0.32, fontSize: 13.5, bold: true, color: C.accent2 });
  const P1 = { 1: [1.05, 2.95], 2: [2.25, 2.25], 3: [2.25, 3.65], 4: [2.25, 2.95], 5: [3.45, 2.95] };
  drawNet(s, P1, t1.edges.map(([a, b, c]) => [a, b, c]), { r: 0.16 });
  const r1 = t1.requests.map((r) => `${r.id}: ${r.s} to ${r.d}, ${r.n} pair${r.n > 1 ? 's' : ''}`).join('; ');
  text(s, [
    { text: `${r1}.`, options: { breakLine: true } },
    { text: `ILP, one route: serves ${Number(t1.expected.sp_ilp)} request.`, options: { breakLine: true, color: C.accent3 } },
    { text: `ILP, split: serves both (${Number(t1.expected.mp_ilp)}).`, options: { breakLine: true, color: C.accent2 } },
    { text: `Heuristic: ${Number(t1.expected.mp_heu_delta2)} (never above the ILP).`, options: { color: C.background2 } },
  ], { x: 3.85, y: 2.05, w: 2.65, h: 2.4, fontSize: 11.5 });
  card(s, 6.75, 1.55, 5.95, 2.95, 'toy 2', HEX.accent2);
  text(s, `Toy 2 (${new Set(t2.edges.flatMap(([a, b]) => [a, b])).size} stations): does the quality limit bite?`, { x: 7.0, y: 1.65, w: 5.6, h: 0.32, fontSize: 13.5, bold: true, color: C.accent2 });
  const P2 = { 1: [7.15, 2.35], 2: [8.15, 2.35], 3: [9.15, 2.35], 4: [7.15, 3.65], 5: [8.15, 3.65], 6: [9.15, 3.65] };
  drawNet(s, P2, t2.edges.map(([a, b, c]) => [a, b, c]), { r: 0.16 });
  text(s, [
    { text: `Required quality ${t2.f} allows at most ${t2.I} middle stations, so the long route through 4, 5 and 6 is out.`, options: { breakLine: true } },
    { text: `ILP: ${Number(t2.expected.mp_ilp)} (serves ${t2.expected.mp_ilp_served.join(', ')}); without the limit it would be ${Number(t2.expected.mp_ilp_no_hop_limit).toFixed(1)}.`, options: { breakLine: true, color: C.accent2 } },
    { text: `Heuristic: ${Number(t2.expected.mp_heu_delta2)}.`, options: { color: C.background2 } },
  ], { x: 9.5, y: 2.05, w: 3.05, h: 2.4, fontSize: 11.5 });
  const checks5 = [
    ['file-search', 'Worked out first', 'The toy answers were derived step by step (the AI gave hints) and saved before any solver code existed.'],
    ['grid-3x3', 'Confirmed twice', 'A brute-force program that tries every answer agrees, and our ILP returns the same answers with both solvers (HiGHS and CBC).'],
    ['scan-search', 'Heuristic never above ILP', F('Audited in every one of {{auditWindows}} windows: {{auditViolations}} violations.')],
    ['badge-check', 'ILP proven optimal', F('In all {{ilpRuns}} runs; {{ilpTimeLimitWindows}} windows hit the time limit.')],
  ];
  checks5.forEach(([ic, h, b], i) => {
    const x = 0.6 + i * 3.05;
    card(s, x, 4.65, 2.9, 1.65, `check ${i + 1}`);
    iconBadge(s, ic === 'badge-check' ? 'shield-check' : ic, x + 0.18, 4.77, C.accent4, 0.36);
    text(s, h, { x: x + 0.62, y: 4.8, w: 2.2, h: 0.32, fontSize: 12.5, bold: true, color: C.accent4 });
    text(s, b, { x: x + 0.18, y: 5.2, w: 2.6, h: 1.05, fontSize: 11 });
  });
  text(s, 'Test files: tests/toy_expected.md (answers), test_toys.py, test_bruteforce.py, test_invariants.py; the audit is experiments/audit_invariants.py.', { x: 0.6, y: 6.42, w: 12.1, h: 0.4, fontSize: 11, color: C.accent6 });
  s.addNotes(F(`Before trusting the ILP we checked it on two tiny networks. Toy 1: a request for ${t1.requests[0].n} pairs from ${t1.requests[0].s} to ${t1.requests[0].d}; the three routes carry 2, 2 and 1, so no single route fits it, but a split does. The best one-route plan serves 1 request; the best split plan serves both. Toy 2: with required quality ${t2.f}, a route may have at most ${t2.I} middle stations, which rules out the long route; the ILP then serves only the smaller request, worth ${Number(t2.expected.mp_ilp)}, and without the limit it would serve the bigger one, worth ${Number(t2.expected.mp_ilp_no_hop_limit).toFixed(1)}. Be honest about how: the answers were derived step by step with AI hints, saved before any solver code, and confirmed by a brute-force program; you can redo Toy 1 on the board (see the guide). Then: the heuristic never beat the ILP in any of {{auditWindows}} windows, and the ILP proved its answer optimal in all {{ilpRuns}} runs.`));
}

// ---------- 6. Part A: main plot ----------
{
  s = content(5, 'Part A: main plot', 'Blocking ratio vs link quality and vs request load', 'Part A');
  figure(s, 'F1_partA_blocking.png', 0.6, 1.5, 12.1, 4.55, 'Figure F1: blocking ratio for five methods; left against link success probability q, right against the number of requests at q 0.7; shaded 95% confidence intervals; the paper\'s two printed values as circles',
    F(`n = {{seedsA}} paired seeds per point (same requests and dice for every method); shaded bands are 95% confidence intervals. Left: {{requestsR}} requests per run. Right: q = ${LOAD_Q}. SP = single path, MP = multipath; Heu = heuristic, ILP = optimal; SP-SPF = fewest hops.`));
  text(s, [{ text: 'Takeaway: ', options: { bold: true, color: C.accent4 } }, { text: 'multipath turns away fewer requests than single path, for both planners, at every q and every load we tested.' }], { x: 0.6, y: 6.6, w: 12.1, h: 0.35, fontSize: 13.5 });
  s.addNotes(F(`Read the plot slowly. Left: as links get better (q rises), fewer requests are turned away. Dashed lines are the heuristic, solid lines the ILP; blue is multipath, orange single path. At q = {{qLow}}: heuristic {{pct:brSPHeuqFive}} single path against {{pct:brMPHeuqFive}} multipath; ILP {{pct:brSPILPqFive}} against {{pct:brMPILPqFive}}. Right: more requests means more turned away; at ${LOAD_R[LOAD_R.length - 1]} requests, heuristic {{pct:brSPHeuRHundred}} against {{pct:brMPHeuRHundred}}, ILP {{pct:brSPILPRHundred}} against {{pct:brMPILPRHundred}}. {{seedsA}} seeds per point; the bands are 95% intervals, and they do not overlap where we claim a difference. The two circles are the paper's printed values.`));
}

// ---------- 7. Part A: comparison with the paper ----------
{
  s = content(6, 'Part A: comparison with the paper', 'Same trends as the paper; different levels, and we say why', 'Part A');
  card(s, 0.6, 1.55, 5.9, 2.4, 'matches', HEX.accent4);
  text(s, [
    { text: 'Matches the paper', options: { bold: true, color: C.accent4, breakLine: true } },
    { text: 'Multipath blocks less than single path for both planner pairs, at every q and load.', options: { bullet: true, breakLine: true } },
    { text: 'Blocking falls as link quality rises.', options: { bullet: true, breakLine: true } },
    { text: 'The quick multipath planner splits less as q rises.', options: { bullet: true, breakLine: true } },
    { text: 'The ILP is much slower than the heuristic.', options: { bullet: true } },
  ], { x: 0.85, y: 1.68, w: 5.5, h: 2.2, fontSize: 12.5, paraSpaceAfter: 2 });
  card(s, 0.6, 4.1, 5.9, 2.75, 'gaps', HEX.accent3);
  text(s, [
    { text: 'Gaps, explained honestly', options: { bold: true, color: C.accent3, breakLine: true } },
    { text: F("Levels: at q = {{qHigh}} the paper prints {{pct:paperBRSPILPqNine}} and {{pct:paperBRMPILPqNine}}; ours are {{pct:brSPILPqNine}} and {{pct:brMPILPqNine}}. Under the printed settings our network is far less busy."), options: { bullet: true, breakLine: true } },
    { text: F('Heuristic vs ILP: the paper says comparable; ours is {{pct:brMPHeuqFive}} against {{pct:brMPILPqFive}} at q = {{qLow}}. The sharing limit is most of the cost, which led to Part C.'), options: { bullet: true, breakLine: true } },
    { text: F("The ILP's split share is lower than the paper's ({{pct:gammaMPILPqFive}} against {{pct:paperGammaMPILPqFive}} at q = {{qLow}}): many equally good plans exist."), options: { bullet: true } },
  ], { x: 0.85, y: 4.22, w: 5.5, h: 2.55, fontSize: 12, paraSpaceAfter: 3 });
  text(s, F('Why the levels differ: other readings of the paper, tested after Part A was frozen ({{sensSeeds}} seeds, q = {{qHigh}})'), { x: 6.8, y: 1.55, w: 5.9, h: 0.55, fontSize: 13, bold: true });
  table(s, [
    ['Reading', 'One route (ILP)', 'Split (ILP)'],
    ['Ours: n pairs once per window', pct('brSPILPqNine'), pct('brMPILPqNine')],
    ['Arrival draws are gaps', pct('sensBRGapsSPILPqNine'), pct('sensBRGapsMPILPqNine')],
    ['n pairs in every slot', pct('sensBRPerSlotSPILPqNine'), pct('sensBRPerSlotMPILPqNine')],
    ['Both', pct('sensBRGapsPerSlotSPILPqNine'), pct('sensBRGapsPerSlotMPILPqNine')],
    ['The paper (printed)', pct('paperBRSPILPqNine'), pct('paperBRMPILPqNine')],
  ], 6.8, 2.15, 5.9, [3.0, 1.45, 1.45], 12);
  text(s, 'The "every slot" reading lands closest to the paper; only the authors\' code could confirm it. Under every reading, splitting never blocks more. Our main results keep the reading chosen before any results existed.', { x: 6.8, y: 4.85, w: 5.9, h: 1.3, fontSize: 12, color: C.background2 });
  s.addNotes(F('Say plainly what matched and what did not. The direction matched. The levels did not: our network is much less busy under the printed settings, because the paper leaves out what sets the load. After freezing Part A we tested other readings; reading n as needed in every slot gives {{pct:sensBRPerSlotSPILPqNine}} and {{pct:sensBRPerSlotMPILPqNine}}, closest to the paper\'s {{pct:paperBRSPILPqNine}} and {{pct:paperBRMPILPqNine}}. We do not claim that is what the authors did; only their code could confirm it. The heuristic is far behind the ILP, not comparable; the sharing limit explains most of that, and that is our extension.'));
}

// ---------- 8. Part B: main plot ----------
{
  pres.addSection({ title: 'Part B' });
  s = content(7, 'Part B: qualitative check in QuNetSim', 'QuNetSim: single path vs multipath success rate', 'Part B');
  figure(s, 'F3_partB_success.png', 0.6, 1.5, 12.1, 3.85, 'Figure F3: request success rate for single path and multipath; two-branch network, 3 by 3 grid, and grid with packet drop; error bars are 95% intervals; thin black lines are the exact analytic values',
    F('n = {{pbSeeds}} seeds per point; error bars are 95% intervals; thin black lines in (a) are the exact math. Success rate = served requests / requests.'));
  table(s, [
    ['Setting', 'Single path', 'Multipath'],
    [F('(a) Two branches, {{pbTwoN}} pairs, M = {{pbTwoM}}, q = {{pbTwoQ}}'), pct('pbTwoBranchSPnFourqNine'), pct('pbTwoBranchMPnFourqNine')],
    [F('(b) Grid, M = {{pbGridM}}, q = {{qLow}}'), pct('pbThreeGridSPnVarqFive'), pct('pbThreeGridMPnVarqFive')],
    [F('(c) Grid, q = 1, {{pct:pbDrop}} of messages lost'), pct('pbFourGridSPnVardOne'), pct('pbFourGridMPnVardOne')],
  ], 0.6, 5.95, 7.4, [4.6, 1.4, 1.4], 11.5);
  text(s, F('Also measured: completion time and tries per request. QuNetSim reports no fidelity, so we check every delivered pair instead: {{pbCorrelated}} of {{pbDelivered}} gave matching answers, and the exact math fell inside the interval in {{pbAnalyticInside}} of {{pbAnalyticTotal}} settings.'), { x: 8.2, y: 5.95, w: 4.5, h: 1.0, fontSize: 11.5, color: C.background2 });
  s.addNotes(F('Three panels. (a) Two separate branches with tries scarce: multipath serves far more, {{pct:pbTwoBranchMPnFourqNine}} against {{pct:pbTwoBranchSPnFourqNine}} at q = {{pbTwoQ}}; the thin black line is the exact math, and the simulator matches it. (b) The grid with competing requests: multipath still helps, {{pct:pbThreeGridMPnVarqFive}} against {{pct:pbThreeGridSPnVarqFive}} at q = {{qLow}}. (c) The surprise: when messages get lost, multipath does worse on the grid, {{pct:pbFourGridMPnVardOne}} against {{pct:pbFourGridSPnVardOne}} at {{pct:pbDrop}} loss. {{pbSeeds}} seeds per point, 95% intervals.'));
}

// ---------- 9. Part A vs Part B ----------
{
  s = content(8, 'Part B vs Part A', 'Does "multipath helps" hold in the simulator?', 'Part B');
  card(s, 0.6, 1.55, 6.0, 3.0, 'differences', HEX.accent2);
  text(s, [
    { text: 'How the simulator differs from the model', options: { bold: true, color: C.accent2, breakLine: true } },
    { text: 'Part A plans each window knowing every link\'s pairs; Part B picks routes first, then tries succeed or fail.', options: { bullet: true, breakLine: true } },
    { text: 'Part B shares one try budget per link among requests, and serves requests one after another.', options: { bullet: true, breakLine: true } },
    { text: 'Part B has no ILP, priority or quality limit, and its messages can be lost.', options: { bullet: true, breakLine: true } },
    { text: 'So the numbers cannot be compared directly; only the direction can.', options: { bullet: true } },
  ], { x: 0.85, y: 1.68, w: 5.6, h: 2.8, fontSize: 12, paraSpaceAfter: 3 });
  card(s, 0.6, 4.7, 6.0, 2.1, 'verdict B', HEX.accent4);
  text(s, [
    { text: 'Yes, when capacity is short: ', options: { bold: true, color: C.accent4 } },
    { text: F('multipath did better in {{pbBetterTwo}} of {{pbRunsTwo}} paired runs on the two branches (worse in none), and {{pbBetterThree}} of {{pbRunsThree}} on the grid (worse in {{pbWorseThree}}).'), options: { breakLine: true } },
    { text: 'No, when messages are lost: ', options: { bold: true, color: C.accent3 } },
    { text: F('worse in {{pbWorseFourGrid}} of {{pbRunsFourGrid}} grid runs, better in {{pbBetterFourGrid}}. Likely reason, not tested: the second route is often longer.') },
  ], { x: 0.85, y: 4.82, w: 5.6, h: 1.9, fontSize: 12 });
  pic(s, 's6.2', 6.85, 1.55, 5.85, 1.5, 'The swap in our second talk: a middle station measures its two qubits and the outer two end up linked');
  let yb = codeCard(s, 'try', 6.85, 3.17, 5.85, null, 10.5);
  text(s, `${AGENT_NOTE}checked against the exact math (partB_qunetsim/analytic.py).`, { x: 6.85, y: yb + 0.04, w: 5.85, h: 0.3, fontSize: 10.5, color: C.accent6 });
  yb = codeCard(s, HOOK, 6.85, yb + 0.38, 5.85, null, 10.5);
  text(s, `Our routes plug into QuNetSim's hook; checked in its installed source (network.py lines 109 to 128).`, { x: 6.85, y: yb + 0.04, w: 5.85, h: 0.3, fontSize: 10.5, color: C.accent6 });
  s.addNotes(F('The simulator is different from our model: routes are fixed before the dice roll, links share a try budget, and messages can be lost. So compare directions, not numbers. The direction holds when capacity is short: multipath was better in {{pbBetterTwo}} of {{pbRunsTwo}} paired runs on the two branches and {{pbBetterThree}} of {{pbRunsThree}} on the grid. It fails under message loss on the grid, worse in {{pbWorseFourGrid}} of {{pbRunsFourGrid}}. The code on the right is real: one try on a link, and the line that plugs our routes into QuNetSim. Our AI agents wrote it; it was checked against exact math and against QuNetSim\'s installed source.'));
}

// ---------- 10. Part C: extension and hypothesis ----------
{
  pres.addSection({ title: 'Part C' });
  s = content(9, 'Part C: extension and hypothesis', 'Our extension: lift the sharing limit on a request\'s last chance', 'Part C');
  text(s, [{ text: 'The choice: ', options: { bold: true, color: C.accent1 } }, { text: 'a heuristic variant (an option in the lab handout). The paper\'s heuristic lets a request take at most half of a route\'s weakest link (delta = 2); its ILP has no such limit. We use delta = 1 only on a request\'s last chance.' }], { x: 0.6, y: 1.55, w: 6.0, h: 1.05, fontSize: 12.5 });
  table(s, [
    ['Step', 'Old rule', 'Last chance, our rule'],
    ['Weakest link has', '3 pairs', '3 pairs'],
    ['Request needs', '2 pairs', '2 pairs'],
    ['Allowed on this route', '3 / 2, rounded down = 1', 'all 3'],
    ['Result', 'not enough', 'served'],
  ], 0.6, 2.7, 6.0, [2.0, 2.0, 2.0], 11.5);
  const yd = codeCard(s, 'delta', 0.6, 4.75, 6.0, null, 12);
  text(s, `${AGENT_NOTE}a planted bug where the planner ignores the limit must make the tests fail.`, { x: 0.6, y: yd + 0.04, w: 6.0, h: 0.5, fontSize: 10.5, color: C.accent6 });
  card(s, 6.85, 1.55, 5.85, 3.7, 'hypothesis', HEX.accent1);
  iconBadge(s, 'target', 7.08, 1.68, C.accent1, 0.4);
  text(s, 'Hypothesis, written before any test (docs/scope_note.md)', { x: 7.6, y: 1.72, w: 5.0, h: 0.35, fontSize: 13, bold: true, color: C.accent1 });
  text(s, `"${HYPOTHESIS}"`, { x: 7.1, y: 2.2, w: 5.45, h: 2.95, fontSize: 13, italic: true });
  card(s, 6.85, 5.4, 5.85, 1.4, 'dates', HEX.accent4);
  text(s, [
    { text: F('Committed {{hypothesisWhen}}; first Part C result {{firstResultWhen}}.'), options: { bold: true, color: C.accent4, breakLine: true } },
    { text: F('Compared with the old rule, delta = 1 for everyone, the multipath ILP and the single-path heuristic, on the same {{seedsA}} seeds.') },
  ], { x: 7.1, y: 5.5, w: 5.45, h: 1.25, fontSize: 12 });
  s.addNotes(F('Our extension is one rule. The paper\'s quick planner lets a request take at most half of a route\'s weakest link; the paper\'s best-possible planner has no such limit. Our rule: on a request\'s last chance, lift the limit. Walk through the table: 3 pairs, a request for 2, the old rule allows 1, our rule allows all 3. Then read the hypothesis on the right exactly as written. It was committed on {{hypothesisWhen}}, before the first result on {{firstResultWhen}}, and the checklist checks that order from the git history.'));
}

// ---------- 11. Part C: result plot ----------
{
  s = content(10, 'Part C: result plot', 'Result: supported, and a surprise', 'Part C');
  figure(s, 'F4_partC_extension.png', 0.6, 1.5, 8.4, 2.8, 'Figure F4: left, blocking ratio of the heuristic variants and the ILP against q; right, the paired difference between the old rule and our rule, with the pre-registered threshold of 0.03',
    F('n = {{seedsA}} paired seeds per point, the same baselines and runs as Part A; bands and bars are 95% intervals. Right: the improvement from our rule, with the bar we set in advance (dashed).'));
  barChart(s, [
    ['Old rule', num('brMPHeuqFive'), HEX.accent2],
    ['Our rule', num('brMPHeuDeadqFive'), HEX.accent4],
    ['No limit at all', num('brMPHeuDoneqFive'), '7BE3C2'],
    ['ILP', num('brMPILPqFive'), HEX.accent6],
  ], { x: 9.15, y: 1.45, w: 3.6, h: 3.55, max: 0.6, name: 'part C bars', series: 'Turned away', title: F('Turned away at q = {{qLow}}') });
  card(s, 0.6, 5.2, 4.0, 1.6, 'supported', HEX.accent4);
  text(s, [{ text: F('Supported: {{extVerdict}}'), options: { bold: true, color: C.accent4, breakLine: true } }, { text: `A cut of ${pts('extDiffqFive')} (95% interval ${Math.round(num('extCIloqFive') * 100)} to ${Math.round(num('extCIhiqFive') * 100)}); the bar was ${Math.round(num('extThreshold') * 100)}.` }], { x: 0.82, y: 5.3, w: 3.65, h: 1.45, fontSize: 12.5 });
  card(s, 4.75, 5.2, 4.0, 1.6, 'surprise', HEX.accent1);
  text(s, [{ text: 'The surprise', options: { bold: true, color: C.accent1, breakLine: true } }, { text: `No limit for everyone did better: a cut of ${pts('extDoneDiffqFive')}, closing ${pct('extGapDoneqFive')} of the gap to the ILP.` }], { x: 4.97, y: 5.3, w: 3.65, h: 1.45, fontSize: 12.5 });
  card(s, 8.9, 5.2, 3.8, 1.6, 'meaning', HEX.accent2);
  text(s, [{ text: 'What it means', options: { bold: true, color: C.accent2, breakLine: true } }, { text: 'The deadline did not matter; the sharing limit itself was the cost. The gain shrinks as q rises.' }], { x: 9.12, y: 5.3, w: 3.45, h: 1.45, fontSize: 12.5 });
  s.addNotes(F(`The prediction held: our rule cut the share turned away from {{pct:brMPHeuqFive}} to {{pct:brMPHeuDeadqFive}} at q = {{qLow}}, ${pts('extDiffqFive')}, with a 95% interval well above zero and above our bar of ${Math.round(num('extThreshold') * 100)} points. Same baselines, same {{seedsA}} seeds, same runs as Part A. The surprise: removing the limit for everyone did even better, {{pct:brMPHeuDoneqFive}}, close to the ILP at {{pct:brMPILPqFive}}. So our prediction came true for a duller reason than we expected: the limit itself was the cost. Right panel of the figure: the improvement shrinks as links get better.`));
}

// ---------- 12. Limitations and honest reflection ----------
{
  pres.addSection({ title: 'Reflection' });
  s = content(11, 'Limitations and honest reflection', 'What we reproduced, what we did not, and what we cannot claim', 'Reflection');
  table(s, [
    ['Reproduced', 'Not reproduced'],
    ['Multipath turns away fewer requests than single path', "The paper's blocking levels (ours are far lower)"],
    ['Blocking falls as link quality rises', 'The heuristic being comparable to the ILP'],
    ['The heuristic splits less as quality rises', "The ILP's split share"],
    ['The ILP is much slower than the heuristic', 'The large 5 by 5 setup (not run)'],
  ], 0.6, 1.55, 12.1, [6.05, 6.05], 12.5);
  const lim = [
    ['Our model is a simplification', 'Joins always succeed, pairs do not fade inside a window, and quality only sets a hop limit. Real quantum networks are messier.', 'cpu'],
    ['QuNetSim is a qualitative check', 'Ideal pairs, no measured fidelity, failures from our own try budget: it does not represent real quantum hardware.', 'monitor-play'],
    ['Bound to our choices', F('Every conclusion holds for the topologies and parameters we picked (3 by 3 grid, n = 2, q {{qLow}} to {{qHigh}}, our load range) and our {{assumptionCount}} assumptions.'), 'list-checks'],
  ];
  lim.forEach(([h, b, ic], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 3.95, 3.95, 2.0, `limit ${i + 1}`, HEX.accent3);
    iconBadge(s, ic, x + 0.22, 4.07, C.accent3, 0.38);
    text(s, h, { x: x + 0.72, y: 4.1, w: 3.1, h: 0.36, fontSize: 13, bold: true, color: C.accent3 });
    text(s, b, { x: x + 0.22, y: 4.55, w: 3.6, h: 1.35, fontSize: 11.5 });
  });
  text(s, [{ text: 'Open questions: ', options: { bold: true, color: C.accent1 } }, { text: 'why saved seats go unused, and why longer second routes lose under message loss, are likely reasons we did not test separately; the heuristic\'s gap under the "every slot" reading is unexplained.' }], { x: 0.6, y: 6.1, w: 12.1, h: 0.7, fontSize: 12.5 });
  s.addNotes(F('The instructions ask for four things here; say each one. What we reproduced and what we did not (the table). Our model is a simplification. QuNetSim is only a qualitative check, not real hardware. And every conclusion is tied to the networks and settings we chose, and our {{assumptionCount}} written assumptions. Then name the open questions; it is fine to say we do not know.'));
}

// ---------- 13. AI use and reproducibility ----------
{
  s = content(12, 'AI-use disclosure and reproducibility', 'How we used AI, one example we checked, and how to rerun it', 'Reflection');
  card(s, 0.6, 1.55, 5.8, 2.25, 'ai use', HEX.accent1);
  logoChip(s, 'claude', 0.82, 1.68, 0.42, 'Claude logo');
  logoChip(s, 'openai', 1.32, 1.68, 0.42, 'OpenAI logo');
  text(s, 'How we used AI', { x: 1.85, y: 1.72, w: 4.4, h: 0.35, fontSize: 14, bold: true, color: C.accent1 });
  text(s, [
    { text: 'AI agents (Claude Code, with builder, hostile-reviewer and showrunner roles) wrote the code, tests and plots and drafted the writing; we directed, decided and checked.', options: { bullet: true, breakLine: true } },
    { text: `Codex (OpenAI) gave ${nCodexAll} outside critiques. AI_LOG.md: ${AI.length} entries; ${nRejectedAll} record a rejection.`, options: { bullet: true, breakLine: true } },
    { text: 'Every result is checked by programs, not by the AI: tests, the referee, the audit, the checklist.', options: { bullet: true } },
  ], { x: 0.82, y: 2.18, w: 5.45, h: 1.6, fontSize: 11.5, paraSpaceAfter: 2 });
  card(s, 0.6, 3.95, 5.8, 2.85, 'example', HEX.accent3);
  logoChip(s, 'qunetsim', 0.82, 4.07, 0.42, 'QuNetSim logo');
  text(s, 'One AI output we rejected, against QuNetSim\'s source', { x: 1.35, y: 4.12, w: 4.95, h: 0.35, fontSize: 13, bold: true, color: C.accent3 });
  const rProbe = aiRow(/feasibility probes P1 to P6/i);
  text(s, [
    { text: 'The plan: ', options: { bold: true } }, { text: 'model link failures with QuNetSim\'s built-in per-link loss.', options: { breakLine: true } },
    { text: 'The check: ', options: { bold: true } }, { text: 'probe P3 and the installed source showed that loss only acts on data qubits, never on entangled pairs.', options: { breakLine: true } },
    { text: 'The fix: ', options: { bold: true } }, { text: 'our own per-link try budget (assumption A22). Several other API claims were corrected against the installed source too.', options: { breakLine: true } },
    { text: `AI_LOG.md, ${day(rProbe.date)}. Also: the toy answers were confirmed by a brute-force program.`, options: { color: C.accent6, fontSize: 10.5 } },
  ], { x: 0.82, y: 4.55, w: 5.45, h: 2.2, fontSize: 11.5 });
  card(s, 6.55, 1.55, 6.15, 5.25, 'rerun', HEX.accent4);
  logoChip(s, 'github', 6.77, 1.68, 0.42, 'GitHub logo');
  text(s, 'Reproducibility from the README', { x: 7.3, y: 1.72, w: 5.3, h: 0.35, fontSize: 14, bold: true, color: C.accent4 });
  terminal(s, SETUP_F, 6.77, 2.2, 5.75, 9);
  const human = CL.status['D-rerun-human'] === 'PASS';
  text(s, [
    { text: F('Quick rerun: the last line, {{quickSeeds}} seeds, checked automatically by the checklist.'), options: { bullet: true, breakLine: true } },
    { text: 'Full rerun: run_all.py --full regenerates every plot in this talk from the code.', options: { bullet: true, breakLine: true } },
    { text: human ? 'A classmate reran it from the README: confirmed.' : 'A classmate rerun from the README: still to be confirmed before the talk.', options: { bullet: true, color: human ? HEX.accent4 : HEX.accent3 } },
  ], { x: 6.77, y: 3.75, w: 5.75, h: 2.9, fontSize: 12.5, paraSpaceAfter: 6 });
  s.addNotes(F(`Be direct: AI agents wrote our code, tests and plots and drafted our writing; we directed the work, made the decisions and checked everything, and every decision is in the AI log. The example the instructions ask for: the AI's plan used QuNetSim's built-in link loss; probe P3 and the installed source showed it never touches entangled pairs, so we rejected it and built our own try budget. Reproducibility: the README commands on screen; the quick rerun is checked automatically; the full rerun makes every plot. ${human ? 'A classmate has rerun it.' : 'Say honestly whether a classmate has rerun it yet.'}`));
}

// ---------- 14. Questions ----------
{
  pres.addSection({ title: 'Close' });
  s = content(13, 'Thank you', 'Questions?', 'Close');
  pic(s, 's11.1', 0.6, 1.55, 6.6, 3.71, 'The final shot of the studio: the bench and the three trays at rest');
  const finds = [
    ['The direction held', 'Multipath turns away fewer requests, in our model and in QuNetSim when capacity is short.', HEX.accent4],
    ['The levels did not', "The paper's numbers did not repeat; with lost messages, multipath did worse on the grid.", HEX.accent3],
    ['Our extension helped', F('Lifting the sharing limit cut blocking; removing it everywhere closed {{pct:extGapDoneqFive}} of the gap.'), HEX.accent1],
  ];
  finds.forEach(([h, b, col], i) => {
    const y = 1.55 + i * 1.27;
    card(s, 7.45, y, 5.25, 1.15, `finding ${i + 1}`, col);
    text(s, [{ text: h, options: { bold: true, color: col, breakLine: true } }, { text: b }], { x: 7.7, y: y + 0.1, w: 4.9, h: 1.0, fontSize: 12.5 });
  });
  text(s, `${AUTHORS}  ·  github.com/${V3.setup.repo.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')}`, { x: 0.6, y: 5.45, w: 6.6, h: 0.35, fontSize: 13, color: C.background2 });
  fitImage(s, LOGO('utpb_white'), 0.6, 5.9, 2.2, 0.46, 'The University of Texas Permian Basin logo', 'utpb logo close');
  text(s, 'Built with', { x: 7.45, y: 5.48, w: 1.2, h: 0.28, fontSize: 11, color: C.accent6 });
  ['claude', 'openai', 'python', 'networkx', 'numpy', 'pulp_coinor', 'highs', 'qunetsim', 'github'].forEach((lg, k) => logoChip(s, lg, 7.45 + k * 0.58, 5.85, 0.48, `${lg} logo`));
  s.addNotes('Three sentences, then questions. The direction held; the levels did not; our one-rule change helped, and removing the limit helped more. For questions, use the guide: every ILP rule, every parameter choice and every odd point in the plots is explained there, and the backup slides follow.');
}

// ================= Backup slides =================
pres.addSection({ title: 'Backup' });
// B. The ILP's rules, one by one (the instructions: be able to explain every ILP constraint).
{
  s = backupSlide('the ILP', "The ILP's rules, one by one, in plain words");
  table(s, [
    ['Rule (paper label)', 'What it says, in plain words'],
    ['Goal', 'Serve as many requests as possible, each weighted by its priority (last chance counts most), plus a tiny tie-breaker.'],
    ['(2a) path flow', 'A route used by a request leaves the source once, arrives at the destination once, and is unbroken in between.'],
    ['(2b), (2c) served', 'A request counts as served only if it uses at least one route, and it uses at most K routes.'],
    ['(2e), (2f) hop limit', 'Mark every middle station a route passes; at most I middle stations (I comes from the quality limit).'],
    ['(3a), (3b) all or nothing', 'Pairs go only on routes in use, and a served request gets exactly n pairs in total.'],
    ['(4a), (4b) pairs per link', 'Count, on every link a route uses, the pairs that route carries (a standard trick to keep it linear).'],
    ['(4c) capacity', "All requests together never use more pairs on a link than it made this window."],
    ['A7 no shared links', "One request's routes share no link."],
  ], 0.6, 1.55, 12.1, [2.8, 9.3], 12);
  text(s, 'src/qmp/ilp.py: solve_arc is the paper\'s form; solve_path is an equivalent, faster form with the same rules (checked equal on random windows). Written by our AI agents; the labels in the code match the paper\'s equations.', { x: 0.6, y: 6.35, w: 12.1, h: 0.5, fontSize: 11.5, color: C.accent6 });
  s.addNotes('If asked about any ILP constraint, read its plain meaning from this table. The two that matter most: (4c), link capacity, and (3b), all or nothing.');
}
// B. Why we chose these settings.
{
  s = backupSlide('parameter choices', 'Why we chose these settings');
  table(s, [
    ['Setting', 'Value', 'Why'],
    ['Network, requests, tries, windows, quality', F('3 by 3, {{requestsR}}, M = {{attemptsM}}, {{windowCount}} x {{windowSlots}} slots, {{linkFidelityF}} / {{minFidelityf}}'), "The paper's own small setup, so we can compare."],
    ['Link quality q', F('{{qLow}} to {{qHigh}}'), "The paper's range."],
    ['Pairs per request n', F('{{pairsPer}}'), F('The paper never gives it; chosen only on the split share (typical miss {{gammaRMSE}}), so blocking stays a fair test.')],
    ['Load range', `${LOAD_R[0]} to ${LOAD_R[LOAD_R.length - 1]} requests at q = ${LOAD_Q}`, F("From light to heavy around the paper's {{requestsR}}, at a middle q, as the lab asks (blocking vs load).")],
    ['Seeds', F('{{seedsA}} (A), {{pbSeeds}} (B)'), 'The lab minimums (the paper used 10); the same seeds for every method.'],
    ['Part B tries per link', F('{{pbTwoM}} on the branches, {{pbGridM}} on the grid'), 'Few enough that capacity is short, which is where splitting can matter.'],
    ['Lost messages', DROPS.join(', '), 'Enough loss to see failures; q = 1 so only drops cause them.'],
    ['Part B networks', 'chain, two branches, 3 by 3 grid', 'The lab\'s list; QuNetSim is slow (one process per qubit), so networks stay small.'],
  ], 0.6, 1.55, 12.1, [3.2, 3.4, 5.5], 11.5);
  s.addNotes('Use this when asked to justify a parameter.');
}
// B. Odd things in our plots, and why.
{
  s = backupSlide('anomalies', 'Odd things in our plots, and the reasons');
  const odd = [
    ['Fewest stops = quick one route', F('SP-SPF ({{pct:brSPSPFqFive}}) and SP-Heu ({{pct:brSPHeuqFive}}) nearly match: the gain comes from being allowed to split, not from clever route choice.')],
    ["The ILP's split share is not smooth", 'Many equally good plans exist; which one the solver returns decides how often it splits.'],
    ['Heuristic far behind the ILP', F('The ILP with the sharing limit turns away {{pct:brMPILPDeltaqFive}}, the heuristic without it {{pct:brMPHeuDoneqFive}}: the limit and the greedy walk together cost the most.')],
    ['Two branches tie under message loss', 'Both routes have 3 links and the same seed drops the same messages, so single path and multipath tie exactly.'],
    ['No limit can beat the ILP over a run', 'The ILP is only best within each window; over a whole run a different plan can do as well or better.'],
    ['Our rule helps less at high q', 'With good links, few requests reach their last chance.'],
  ];
  odd.forEach(([h, b], i) => {
    const x = 0.6 + (i % 2) * 6.15; const y = 1.55 + Math.floor(i / 2) * 1.75;
    card(s, x, y, 5.95, 1.6, `odd ${i + 1}`, HEX.accent1);
    text(s, [{ text: h, options: { bold: true, color: C.accent1, breakLine: true } }, { text: b }], { x: x + 0.25, y: y + 0.12, w: 5.55, h: 1.4, fontSize: 12.5 });
  });
  s.addNotes('Use this when asked about anything unexpected in a plot.');
}
// B. The calibration figure.
{
  s = backupSlide('choosing n', 'How we chose 2 pairs per request: the split share');
  figure(s, 'F2_partA_gamma.png', 0.6, 1.5, 12.1, 4.4, 'Figure F2: split share Gamma against link quality for the multipath heuristic and ILP, with 95% intervals',
    F('Split share = served requests that used several routes. n was chosen so the quick multipath planner\'s split share matched the paper best (typical miss {{gammaRMSE}}); blocking was never used for this choice. n = {{seedsA}} seeds, 95% intervals.'));
  s.addNotes('If asked why n = 2: the paper never says; we picked the value that matched the paper\'s split share, and never looked at blocking while choosing.');
}

// ---- the AI story, kept as backup slides ----
{
// ---------- 4. Who did what ----------
s = backupSlide('who did what', 'Who did what: we directed, AI agents built, programs judged');
const cols = [
  ['We, two students', HEX.accent4, [
    'set the goal and the quality bar',
    'gave the instructions: what each task must do, and the rules every agent follows',
    'approved the plans before work started',
    'made the calls: which idea to drop, what counts as a result, the prediction before the first result',
    'checked every result, review and screenshot, then kept, changed or rejected it',
    'present it and answer for it',
  ]],
  ['Our AI agents', HEX.accent1, [
    "read the sources: the paper, the handout, QuNetSim's source code",
    'wrote all the code and all the tests',
    'ran the experiments and drew the figures',
    'drafted the report, the guide, both 3D talks and these slides',
    'reviewed the work: a hostile reviewer, a showrunner, and Codex as an outside critic',
  ]],
  ['Programs, with no opinions', HEX.accent2, [
    `${nTests} automatic tests, all passing`,
    'the referee: rejects any illegal plan',
    F('the audit: {{auditWindows}} windows, {{auditViolations}} violations'),
    F('the checklist: {{checklistPass}} of {{checklistTotal}} items pass'),
    'they decide whether a result stands',
  ]],
];
cols.forEach(([h, col, items], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 1.55, 3.9, 3.05, `who ${i + 1}`, col);
  if (i === 1) logoChip(s, 'claude', x + 0.25, 1.64, 0.4, 'Claude logo');
  else iconBadge(s, i === 0 ? 'users' : 'shield-check', x + 0.25, 1.64, col, 0.4);
  text(s, h, { x: x + 0.75, y: 1.69, w: 3.0, h: 0.36, fontSize: 15, bold: true, color: col });
  text(s, items.map((it, k) => ({ text: it, options: { bullet: true, breakLine: k < items.length - 1 } })), { x: x + 0.25, y: 2.08, w: 3.5, h: 2.45, fontSize: 12, paraSpaceAfter: 3, color: C.background1 });
});
pic(s, 's10.1', 0.6, 4.78, 3.75, 2.11, 'The AI log stand in the second talk: one real row of our log laid out as asked, made, kept and rejected');
card(s, 4.55, 4.78, 8.15, 2.11, 'log card', HEX.accent1);
const rEx = aiRow(/critical review of Part A/i);
text(s, [
  { text: `Every piece of AI work has a row in our AI log: ${AI.length} rows over ${nDays} working days, ${nRejectedAll} rejections. One row, ${day(rEx.date)}:`, options: { bold: true, color: C.accent1, breakLine: true } },
  { text: 'We asked: ', options: { bold: true, color: C.accent4 } }, { text: `${rEx.task.charAt(0).toLowerCase() + rEx.task.slice(1)}.`, options: { breakLine: true } },
  { text: 'The agents found: ', options: { bold: true, color: C.accent1 } }, { text: `${rEx.outcome.split(':')[0]}: the report said "solved to optimality" when it was not.`, options: { breakLine: true } },
  { text: 'We decided: ', options: { bold: true, color: C.accent4 } }, { text: 'change it; an equivalent model now proves every window optimal, and Part A was rerun.' },
], { x: 4.8, y: 4.92, w: 7.75, h: 1.9, fontSize: 13.5, paraSpaceAfter: 4 });
s.addNotes(`Say this plainly, because it is the truth and it is the interesting part: we did not write the code. Our AI agents wrote all the code and the tests, ran the experiments and drafted the documents and the talks. Our job was to direct them: we set the goal and the quality bar, gave the instructions and the rules, approved the plans, made the decisions, and checked everything. And neither we nor the agents decide whether a result is true: the programs do. ${nTests} automatic tests, the referee, the audit and the checklist. Every piece of AI work has a row in our AI log with our decision: ${AI.length} rows over ${nDays} working days, ${nRejectedAll} rejections.`);

}

{
// ---------- 5. Our agent team ----------
s = backupSlide('the agentic system', 'Our AI agent team: one lead agent, three roles, one outside critic');
card(s, 0.6, 1.6, 3.6, 1.15, 'us', HEX.accent4);
iconBadge(s, 'users', 0.85, 1.75, HEX.accent4, 0.5);
text(s, [{ text: 'Us, two students', options: { bold: true, color: C.accent4, breakLine: true } }, { text: 'set the goal, approve each plan, decide what we keep', options: { color: C.background2 } }], { x: 1.5, y: 1.7, w: 2.6, h: 1.0, fontSize: 13.5 });
arrow(s, 4.25, 2.17, 4.75, 2.17, HEX.accent4);
card(s, 4.8, 1.6, 7.9, 1.15, 'lead agent', HEX.accent1);
logoChip(s, 'claude', 5.0, 1.8, 0.7, 'Claude logo');
text(s, [{ text: 'Claude Code (Claude, by Anthropic): the lead agent', options: { bold: true, color: C.accent1, breakLine: true } }, { text: 'writes a plan first, splits the work into small tasks, hands them to the roles below, runs every check', options: { color: C.background2 } }], { x: 5.9, y: 1.7, w: 6.7, h: 1.0, fontSize: 13.5 });
const roles = [
  ['Builder', 'builds one task, tests first; touches only the files the task names', 'reads, writes, runs code', HEX.accent2],
  ['Hostile reviewer', 'hunts errors and overclaims; every finding cites a file and line', 'read-only', HEX.accent3],
  ['Showrunner', 'checks the 3D talks: script, timing, honesty, every number', 'read-only', HEX.accent1],
  ['Codex (OpenAI)', `not a worker: ${V3.ai.filter((r) => /codex/i.test(JSON.stringify(r))).length} outside critiques of our plans, talks and slides`, 'read-only sandbox', HEX.lt2],
];
// one bus from the lead agent down to the four roles
const busY = 2.98; const centers = roles.map((_, i) => 0.6 + i * 3.06 + 1.45);
s.addShape(pres.shapes.LINE, { x: 8.75, y: 2.75, w: 0.001, h: busY - 2.75, line: { color: HEX.accent6, width: 1.5 } });
s.addShape(pres.shapes.LINE, { x: centers[0], y: busY, w: 8.75 - centers[0], h: 0.001, line: { color: HEX.accent6, width: 1.5 } });
s.addShape(pres.shapes.LINE, { x: 11.9, y: 2.75, w: 0.001, h: 0.47, line: { color: HEX.lt2, width: 1.5, dashType: 'dash', endArrowType: 'triangle' } });
roles.forEach(([n, job, access, col], i) => {
  const x = 0.6 + i * 3.06;
  if (i < 3) arrow(s, centers[i], busY, centers[i], 3.22, HEX.accent6);
  if (i < 3) card(s, x, 3.25, 2.9, 1.45, `role ${n}`, col);
  else s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.25, w: 2.9, h: 1.45, rectRadius: 0.07, fill: { color: HEX.dk1 }, line: { color: HEX.lt2, width: 1, dashType: 'dash' }, objectName: `role ${n}` });
  if (i < 3) iconBadge(s, ['hammer', 'search', 'clapperboard'][i], x + 0.2, 3.34, col, 0.4);
  else logoChip(s, 'openai', x + 0.2, 3.34, 0.4, 'OpenAI logo');
  text(s, n, { x: x + 0.7, y: 3.4, w: 2.1, h: 0.3, fontSize: 13, bold: true, color: col });
  text(s, [{ text: job, options: { breakLine: true } }, { text: access, options: { color: C.accent6, fontSize: 11 } }], { x: x + 0.22, y: 3.8, w: 2.6, h: 0.86, fontSize: 12.5 });
});
const rejRow = V3.ai.find((r) => /first extension idea/i.test(r.rejected || ''));
const nRejected = V3.ai.filter((r) => String(r.rejected || '').trim()).length;
card(s, 0.6, 4.85, 12.1, 0.62, 'log example', HEX.accent3);
text(s, [{ text: `One real row of our AI log, ${rejRow.date}:  `, options: { bold: true, color: C.accent3 } }, { text: `rejected: ${rejRow.rejected.split(' and really')[0].replace(/^The f/, 'the f')}.` }], { x: 0.85, y: 4.98, w: 11.7, h: 0.4, fontSize: 13 });
text(s, 'Checks the agents cannot overrule', { x: 0.6, y: 5.62, w: 6, h: 0.33, fontSize: 13, bold: true, color: C.accent4 });
const gates = [
  ['Tests', 'run before every report'],
  ['Checker', 'rejects any illegal plan'],
  ['Audit', F('{{auditWindows}} windows, {{auditViolations}} violations')],
  ['Checklist', F('{{checklistPass}} of {{checklistTotal}} pass; {{checklistOpen}} open')],
  ['AI log', `${V3.ai.length} rows; ${nRejected} record a rejection`],
];
gates.forEach(([h, b], i) => {
  const x = 0.6 + i * 2.44;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 5.97, w: 2.3, h: 0.82, rectRadius: 0.07, fill: { color: HEX.dk1 }, line: { color: HEX.accent4, width: 1 }, objectName: `gate ${h}` });
  lineIcon(s, ['flask-conical', 'gavel', 'scan-search', 'clipboard-check', 'scroll-text'][i], x + 1.9, 6.05, 0.28);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2, fontSize: 11.5 } }], { x: x + 0.15, y: 6.04, w: 1.72, h: 0.72, fontSize: 13 });
});
s.addNotes(`We used Claude in Claude Code as the lead agent. It writes a plan first; we approve it. It then splits the work into small tasks for three roles, each set up as a written prompt file in .claude/agents: a builder that writes one task with its tests, a hostile reviewer that only reads and hunts for mistakes and overclaims, and a showrunner that checks the 3D talks. Builders can run side by side when their files do not overlap. We also asked Codex, from OpenAI, for outside critiques of our plans, our talk screenshots and these slides, in a read-only sandbox. The roles are prompts, not people. No agent decides what is true: the tests, the checker, the audit and the checklist do, and our AI log records what we asked for and what we kept, changed or rejected (${V3.ai.length} rows).`);

}

{
// ---------- 6. How we prompted it ----------
s = backupSlide('the agentic system', 'How we prompted it: written roles, hard rules, evidence');
// Quoted from the role files in .claude/agents/ (backticks around file names dropped).
const quote = [
  ['.claude/agents/builder.md', [
    'Touch only the files your task names.',
    'Never weaken a test to make it pass.',
    'Verify every QuNetSim, PuLP or networkx API in the installed source ... Never guess a function name.',
    'If you need a choice that has no A-number, stop and report it.',
    'Numbers come from code in results/.',
  ]],
  ['.claude/agents/hostile-reviewer.md', [
    'Do not praise. Never edit, create, or delete files; ...',
    'Every finding must cite path:line, or quote a handout line.',
  ]],
  ['.claude/agents/showrunner.md', [
    'The talk may not claim more than the report.',
  ]],
];
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.6, w: 6.0, h: 5.1, rectRadius: 0.06, fill: { color: HEX.dk1 }, line: { color: '2B3550', width: 0.75 }, objectName: 'prompt file card' });
const qRuns = [];
quote.forEach(([file, lines], qi) => {
  qRuns.push({ text: file, options: { color: HEX.accent6, fontSize: 11, breakLine: true } });
  lines.forEach((l, li) => qRuns.push({ text: `"${l}"`, options: { color: HEX.lt1, breakLine: !(qi === quote.length - 1 && li === lines.length - 1) } }));
  if (qi < quote.length - 1) qRuns.push({ text: ' ', options: { breakLine: true } });
});
text(s, qRuns, { x: 0.85, y: 1.8, w: 5.55, h: 4.2, fontFace: MONO, fontSize: 12.5, paraSpaceAfter: 5 });
text(s, F('A-number: one of our {{assumptionCount}} written assumptions. API: a function a library offers.'), { x: 0.85, y: 6.2, w: 5.55, h: 0.4, fontSize: 11.5, color: C.background2 });
const tricks = [
  ['One role, one job, least access', 'Reviewers cannot edit; a builder works on one task at a time.'],
  ['Evidence, not trust', 'Every finding cites a file and line; library calls are checked in the installed code.'],
  ['Stop instead of guessing', 'A modelling choice not in our assumption list stops the work until we decide.'],
  ['Numbers only from data', 'No number is typed into a talk; a test fails if one is.'],
  ['Plan, critique, then build', F('Plans are critiqued before any code; our prediction was written {{hypothesisWhen}}, before the first result.')],
];
tricks.forEach(([h, b], i) => {
  const y = 1.62 + i * 1.02;
  iconBadge(s, ['lock', 'file-search', 'hand', 'database', 'list-checks'][i], 7.0, y + 0.03, C.accent1, 0.44);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 7.6, y, w: 5.1, h: 0.95, fontSize: 13.5 });
});
s.addNotes(F(`Each role is a short written prompt with hard rules, quoted on the left from our repository. Five habits made it work. One role, one job, least access: the reviewers can only read. Evidence, not trust: every finding must point to a file and line, and every library call is checked in the installed source instead of guessed. Stop instead of guessing: if a builder needs a modelling choice that is not in our assumption list, it stops and asks us. Numbers only from data: no number is typed into the talks; a test fails if one is. Plan, critique, then build: plans were reviewed before any code was written (that is how our first extension idea was rejected), Codex read the plan for the second talk, and our prediction for the extension was committed on {{hypothesisWhen}}, before the first result on {{firstResultWhen}}.`));

}

{
// ---------- 7. What the agents did, and what we caught ----------
s = backupSlide('the agentic system', 'What the agents did, and the mistakes we caught');
const statsAI = [
  [String(nDays), 'working days, logged'],
  [String(AI.length), 'rows in our AI log'],
  [String(nTests), 'automatic tests, all passing'],
  [String(N.assumptionCount), 'assumptions written down'],
  [String(nRejectedAll), 'times we rejected AI work'],
  [String(nCodexAll), 'outside critiques by Codex'],
];
statsAI.forEach(([v, l], i) => {
  const x = 0.6 + (i % 2) * 2.55; const y = 1.55 + Math.floor(i / 2) * 1.75;
  card(s, x, y, 2.4, 1.6, `stat ${i + 1}`);
  if (i === 5) logoChip(s, 'openai', x + 1.86, y + 0.16, 0.36, 'OpenAI logo');
  else lineIcon(s, ['calendar-days', 'scroll-text', 'flask-conical', 'list', 'circle-x'][i], x + 1.86, y + 0.16, 0.36);
  text(s, v, { x: x + 0.2, y: y + 0.12, w: 1.6, h: 0.8, fontFace: 'Cambria', fontSize: 40, color: C.accent1 });
  text(s, l, { x: x + 0.2, y: y + 0.95, w: 2.05, h: 0.6, fontSize: 12.5, color: C.background2 });
});
const rCrit = aiRow(/critical review of Part A/i);
const rPartB = aiRow(/never wrote its results/i);
const rGo = aiRow(/rejected our earlier "GO"/i);
const rPlan = aiRow(/physically false/i, 'changed');
const rAxis = aiRow(/log axis/i, 'changed');
const caught = [
  [rCrit.date, `The report said "solved to optimality", but one planner hit its ${pull(/(\d+) s limit/, rCrit.outcome)} s time limit in ${pull(/limit in (\d+) windows/, rCrit.outcome)} windows.`, 'An equivalent model now proves every window optimal.'],
  [rPartB.date, `Part B ran all ${pull(/all (\d+) runs/, rPartB.task)} runs but saved nothing.`, 'Cause found (workers that never exit), fixed, everything rerun.'],
  [rGo.date, 'An early "go" for the quantum simulator was untested.', 'Two more probes ran before we relied on it.'],
  [rPlan.date, 'Two teaching analogies taught something physically false.', 'Rewritten.'],
  [rAxis.date, 'A chart on a log axis made steady growth look like it was speeding up.', 'Redrawn on a plain axis.'],
];
text(s, 'Mistakes we caught before they reached you', { x: 5.9, y: 1.55, w: 6.8, h: 0.38, fontSize: 15, bold: true, color: C.accent3 });
caught.forEach(([d, what, fix], i) => {
  const y = 2.02 + i * 0.97;
  iconBadge(s, 'bug', 5.9, y, C.accent3, 0.3);
  text(s, day(d), { x: 6.25, y: y + 0.03, w: 0.6, h: 0.3, fontSize: 11, color: C.accent6 });
  text(s, [{ text: what, options: { breakLine: true } }, { text: fix, options: { color: C.accent4 } }], { x: 6.9, y, w: 5.8, h: 0.9, fontSize: 12.5 });
});
s.addNotes(`The agents did a great deal of work, and they made mistakes. The point of our setup is that the mistakes were caught. ${AI.length} log rows over ${nDays} working days, ${nTests} automatic tests, ${N.assumptionCount} written assumptions, ${nRejectedAll} rejections, ${nCodexAll} outside critiques. Pick two examples and tell them: the report claimed every window was solved to optimality, but a critical review found time-limited windows, so the agents built an equivalent model that proves every window optimal and reran Part A. And Part B once ran every run and saved nothing; we found the cause, fixed it and reran everything. The dates come from our AI log.`);

}

{
// ---------- 10. The extension, start to finish, with AI ----------
s = backupSlide('our extension', 'How the extension was made with AI, step by step');
const rExt = aiRow(/first extension idea/i, 'rejected');
const rGreedy = aiRow(/greedy search alone/i, 'changed');
const WHO_COL = { We: HEX.accent4, Agents: HEX.accent1, Programs: HEX.accent2, Review: HEX.accent3 };
const steps = [
  ['Agents', day(rExt.date), 'The agents researched extension ideas. A critical review rejected the first one (fidelity-aware paths): it was true by construction.'],
  ['We', F('{{hypothesisWhen}}'), F("From the agents' proposals we chose the last-chance rule and the bar it had to pass: at least {{pct:extThreshold}} fewer turned away. The prediction was committed first.")],
  ['Agents', '', 'Our agents wrote delta_for and its tests, including a planted bug where the planner ignores the limit: the tests must catch it.'],
  ['Programs', F('{{firstResultWhen}}'), F('The experiment ran {{seedsA}} paired runs per setting, with the same requests and dice for every method.')],
  ['Programs', '', F('Result: {{pct:brMPHeuqFive}} to {{pct:brMPHeuDeadqFive}} turned away, so the prediction was {{extVerdict}}. Surprise: no limit at all gave {{pct:brMPHeuDoneqFive}}.')],
  ['We', day(rGreedy.date), 'We corrected a draft claim that blamed the gap on greedy search alone, and report the surprise plainly: the limit itself was the cost.'],
];
steps.forEach(([who, when, what], i) => {
  const x = 0.6 + (i % 3) * 4.1; const y = 1.55 + Math.floor(i / 3) * 2.3;
  const col = WHO_COL[who];
  card(s, x, y, 3.85, 2.12, `step ${i + 1}`, col);
  badge(s, i + 1, x + 0.22, y + 0.18, col, 0.4);
  if (who === 'Agents') logoChip(s, 'claude', x + 0.74, y + 0.2, 0.32, 'Claude logo');
  else lineIcon(s, who === 'We' ? 'users' : 'cpu', x + 0.76, y + 0.22, 0.28);
  text(s, who === 'We' ? 'Us' : who, { x: x + 1.14, y: y + 0.2, w: 1.3, h: 0.35, fontSize: 13, bold: true, color: col });
  if (when) text(s, when, { x: x + 2.0, y: y + 0.22, w: 1.7, h: 0.3, fontSize: 11, color: C.accent6, align: 'right' });
  text(s, what, { x: x + 0.25, y: y + 0.68, w: 3.4, h: 1.38, fontSize: 12.5 });
  if (i % 3 < 2) arrow(s, x + 3.88, y + 1.06, x + 4.07, y + 1.06, HEX.accent6);
});
card(s, 0.6, 6.2, 12.1, 0.62, 'pattern', HEX.accent1);
text(s, [{ text: 'The pattern every time:  ', options: { bold: true, color: C.accent1 } }, { text: 'agents propose and build;  ', options: { color: C.accent1 } }, { text: 'we choose, set the bar and correct;  ', options: { color: C.accent4 } }, { text: 'programs judge.', options: { color: C.accent2 } }], { x: 0.85, y: 6.33, w: 11.7, h: 0.4, fontSize: 14 });
s.addNotes(F(`One idea from start to finish shows how the team worked. The agents researched ideas, and a critical review threw out the first one. We chose the last-chance rule from their proposals and set the bar before any result: the prediction was committed on {{hypothesisWhen}}. The agents wrote the change and its tests, including a planted bug the tests must catch. The programs ran {{seedsA}} paired runs per setting; the first result came on {{firstResultWhen}}. The prediction held, {{pct:brMPHeuqFive}} down to {{pct:brMPHeuDeadqFive}}, and the surprise, no limit at all, did even better at {{pct:brMPHeuDoneqFive}}. When a draft blamed the gap on greedy search alone, we corrected it.`));

}

{
// ---------- 12. The 3D showcase ----------
s = backupSlide('the 3D talks', 'Our agents also built the talks in 3D, from the same data');
const shots = [
  ['img/s1.2.jpg', `${talks[0].title}: request ${N.heroId} rises as a gold column from town ${N.heroFrom} over the basin at dusk`],
  ['s6.2', `${talks[1].title}: the swap rig, a middle station measuring its two qubits`],
  ['img/s6.3.jpg', `${talks[0].title}: the grid hologram, a short route and a longer route where messages get lost`],
  ['s3.3', `${talks[1].title}: the time strip, ${N.windowCount} windows of ${N.windowSlots} slots, with request ${N.heroId} waiting`],
];
const CAPS = [`First talk: request ${N.heroId} over the basin`, 'Second talk: the swap rig', 'First talk: the grid hologram', 'Second talk: the time strip'];
shots.forEach(([f, alt], i) => {
  const x = 0.6 + (i % 2) * 3.95; const y = 1.55 + Math.floor(i / 2) * 2.5;
  pic(s, f, x, y, 3.8, 2.0, alt, i === 1 ? '!!frame' : `frame ${i + 1}`);
  text(s, CAPS[i], { x, y: y + 2.04, w: 3.8, h: 0.28, fontSize: 11, color: C.background2 });
});
const facts = [
  ['Two live talks in the browser', `"${talks[0].title}" (${talks[0].scenes.length} scenes) and "${talks[1].title}" (${talks[1].scenes.length} scenes): 3D drawn live in a web browser, with three.js.`],
  ['One data file', 'Every number on screen is read from story.json, which our exporter writes from results/.'],
  ['Checked by machine', `A program walks every step and checks that labels stay on screen and nothing clips (${audits.reduce((a, r) => a + Number(r.failures), 0)} problems); a test run plays every step on two kinds of graphics.`],
  ['Checked by eye', 'We read every frame; Codex critiqued the screenshots; the showrunner role checked each scene.'],
];
facts.forEach(([h, b], i) => {
  const y = 1.6 + i * 1.18;
  if (i === 0) logoChip(s, 'threejs', 8.6, y + 0.03, 0.44, 'three.js logo');
  else if (i === 2) logoChip(s, 'playwright', 8.6, y + 0.03, 0.44, 'Playwright logo');
  else iconBadge(s, i === 1 ? 'database' : 'eye', 8.6, y + 0.03, C.accent2, 0.44);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 9.2, y, w: 3.55, h: 1.12, fontSize: 12.5 });
});
s.addNotes(`The talks themselves are part of the work. Our agents built two live 3D talks, to our directions, that run in the browser with three.js: "${talks[0].title}", which follows one real request, and "${talks[1].title}", which shows what we did step by step. Every number on screen comes from one data file that our exporter writes from the results, so the talk cannot drift from the experiments. A program walks every step and checks that labels stay on screen and nothing clips, and a smoke run plays the talk on both graphics back ends. We also read every frame ourselves and asked Codex to critique screenshots. To open the second talk, add ?v3 to the address.`);

}

/** A backup slide: same frame as the talk slides, no progress dots. */
function backup(title) {
  const b = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Backup' });
  kicker(b, 'Backup');
  b.addText(title, { placeholder: 'title' });
  return b;
}
/** A numbered note in the right column of a backup slide. */
function notesColumn(b, items, x = 10.45, w = 2.3, y0 = 1.6, gap = 1.25) {
  items.forEach(([h, t], i) => text(b, [{ text: h, options: { bold: true, color: C.accent1, breakLine: true } }, { text: t, options: { color: C.background2 } }], { x, y: y0 + i * gap, w, h: gap - 0.08, fontSize: 12.5 }));
}

// B1. The second talk with its real interface: caption, live code panel, progress.
s = backup(`The second talk on screen: "${talks[1].title}"`);
pic(s, 'img_v3/ui/v3_ui_s4.3', 0.6, 1.55, 9.6, 5.4, 'The real screen of the second talk at step s4.3: the model tray, the caption at the bottom, and our window loop code in the side panel with file and line numbers', 'ui frame 1');
notesColumn(s, [
  ['Caption', 'one plain line per click, read from the script'],
  ['Side panel', 'real lines of the code our agents wrote, read from the source, with file and line numbers'],
  ['3D labels', 'every label sits on a dark plate so it reads on a projector'],
  ['Open it', 'index.html?v3; press P for the presenter window'],
]);
s.addNotes('This is the real screen of the second talk, not a mock-up: the caption, the code panel and the progress bar are what the audience sees. The code in the panel is read from our source files when the data file is built, and a test fails if it no longer matches.');

// B2. Two more real screens: the swap, and our one-rule change.
s = backup('More of the second talk on screen: the swap, and our change');
pic(s, 'img_v3/ui/v3_ui_s6.2', 0.6, 1.55, 5.95, 3.35, 'The second talk at step s6.2: the swap rig and the bell_measure code in the side panel', 'ui frame 2');
pic(s, 'img_v3/ui/v3_ui_s8.2', 6.75, 1.55, 5.95, 3.35, 'The second talk at step s8.2: the change tray with the limit lifted and the delta_for code in the side panel', 'ui frame 3');
text(s, 'The swap: the middle station measures its two qubits; the side panel shows bell_measure from partB_qunetsim/delivery.py.', { x: 0.6, y: 5.0, w: 5.95, h: 0.8, fontSize: 12.5, color: C.background2 });
text(s, "Our change: on a request's last chance the limit is lifted; the side panel shows delta_for from src/qmp/heuristic.py.", { x: 6.75, y: 5.0, w: 5.95, h: 0.8, fontSize: 12.5, color: C.background2 });
s.addNotes('Two more real screens from the second talk. Left, the swap in the simulator with the measurement code. Right, our one-rule change with the code that makes it.');

// B3. The first talk with its real interface.
s = backup(`The first talk on screen: "${talks[0].title}"`);
pic(s, 'img_v3/ui/v2_ui_s1.2', 0.6, 1.55, 9.6, 5.4, `The real screen of the first talk at step s1.2: request ${N.heroId} rising over the basin, with the caption and the chapter progress`, 'ui frame 4');
notesColumn(s, [
  ['The story', `follows one real request, number ${N.heroId}, from station ${N.heroFrom} to station ${N.heroTo}`],
  ['Caption', 'a plain line; press E for the detail layer'],
  ['Music', 'played live from our real traces'],
  ['Open it', 'index.html; press P for the presenter window'],
]);
s.addNotes(`The first talk tells the story of one real request, number ${N.heroId}, picked from our results by a fixed rule. Same data file, same checks as the second talk.`);

// B4. The presenter window.
s = backup('The presenter window: what to say, and answers if asked');
pic(s, 'img_v3/ui/v3_presenter_s10.1', 0.6, 1.55, 9.6, 5.4, 'The presenter window at step s10.1: what to say, the line on screen, short answers to likely questions, the line to remember, the next caption, a clock and the pace against the 10-minute plan', 'ui frame 5');
notesColumn(s, [
  ['Say', 'two to four short sentences for this click'],
  ['If asked', 'short answers to likely questions'],
  ['Remember', "the scene's one line to remember"],
  ['Pace', 'a clock against each scene\'s time budget; the next caption'],
]);
s.addNotes('Press P in the talk to open this window on the laptop screen. It follows the talk and can also drive it. This is the step about AI, with its three likely questions and answers.');

// B5 to B7. The rest of the code our agents wrote (the talk shows the same lines; every excerpt is read from the source).
const PLAIN = {
  capacity: F('Every link rolls its tries for the window ({{attemptsM}} tries, each working with chance q). The number that worked is how many short pairs the link has.'),
  priority: "A request's priority in each window it fits climbs step by step up to 1 on its last chance. The last chance goes first.",
  checker: 'For every link, a plan may not use more short pairs than the link made. If it does, the plan is illegal.',
  share: 'The sharing limit: each route gives at most its weakest link divided by delta, rounded down, until the request has its pairs.',
  goal: "The best-possible planner's goal: serve as many requests as it can, weighted by priority, plus a tiny tie-breaker.",
  try: 'One try on a link in the simulator: if a try is left, use it up; it works with chance q.',
  swap: "The middle station's measurement: CNOT, then Hadamard, then read both qubits. The two bits go to the far end.",
  split: 'Spread a request\'s pairs evenly over its routes; a leftover pair goes to the first routes.',
};
/** One backup slide of code excerpts, each with a plain explanation beside it. */
function codeSlide(title, keys, note) {
  const b = backup(title);
  let y = 1.55;
  for (const k of keys) {
    const end = codeCard(b, k, 0.6, y, 8.4, null, 11);
    text(b, PLAIN[k], { x: 9.25, y: y + 0.12, w: 3.45, h: end - y - 0.1, fontSize: 12.5, color: C.background2 });
    y = end + 0.18;
  }
  b.addNotes(note);
  return b;
}
codeSlide('Code our agents wrote: one window of the model', ['capacity', 'priority', 'checker'], 'Three short pieces of the model, written by our agents and read straight from the source: the links roll their tries, each waiting request gets its priority, and the checker refuses any plan that uses more short pairs than a link made.');
codeSlide('Code our agents wrote: the two planners', ['share', 'goal'], 'The quick planner\'s sharing limit, the rule our extension changes, and the goal the best-possible planner maximizes.');
codeSlide('Code our agents wrote: the quantum simulator', ['try', 'swap', 'split'], 'Part B in QuNetSim: one try on a link, the middle station\'s measurement in a swap, and how a request\'s pairs are split over its routes.');

// B8. Real terminal output from our checks (captured text, committed in slides/deck/terminal/).
s = backup('Real output from our checks');
const term = (f) => fs.readFileSync(path.join(__dirname, 'terminal', f), 'utf8').replace(/\r/g, '').trimEnd().split('\n');
logoChip(s, 'pytest', 0.6, 1.47, 0.3, 'pytest logo');
text(s, 'The tests', { x: 1.0, y: 1.5, w: 11.7, h: 0.32, fontSize: 14, bold: true, color: C.accent4 });
terminal(s, term('tests.txt'), 0.6, 1.85, 12.1, 10.5);
iconBadge(s, 'clipboard-check', 0.6, 3.39, C.accent4, 0.3);
text(s, 'The checklist', { x: 1.0, y: 3.42, w: 11.7, h: 0.32, fontSize: 14, bold: true, color: C.accent4 });
terminal(s, term('checklist.txt'), 0.6, 3.77, 12.1, 10.5);
s.addNotes(F('Real output, copied from the terminal, not retyped. Left: the whole test suite passes. Right: the checklist program; {{checklistPass}} of {{checklistTotal}} items pass, and the {{checklistOpen}} manual ones need people: a classmate rerun and a new backup video.'));

/** Morph between slides (PowerPoint 2019 and later), with a fade where Morph is not available. */
async function addMorph(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const morph = '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
    + '<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">'
    + '<p:transition spd="slow"><p159:morph option="byObject"/></p:transition></mc:Choice>'
    + '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>';
  const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  for (const n of names) {
    let xml = await zip.file(n).async('string');
    if (!xml.includes('</p:clrMapOvr>')) throw new Error(`no clrMapOvr in ${n}`);
    xml = xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${morph}`);
    zip.file(n, xml);
  }
  // Folder entries in the zip upset some cloud services; keep only real parts.
  for (const [name, f] of Object.entries(zip.files)) if (f.dir) delete zip.files[name];
  fs.writeFileSync(file, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  await addMorph(OUT);
  console.log('wrote', OUT);
})();
