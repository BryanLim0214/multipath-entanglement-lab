// Builds the deck "What we built, and how we checked it": our work, our AI agent team and how we prompted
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
pres.title = 'What we built, and how we checked it';
const AUTHORS = [].concat(talks[1].authors).join(' and ');
pres.author = AUTHORS;
pres.company = 'University of Texas of the Permian Basin';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const TOTAL = 10;

const FOOT = 'What we built, and how we checked it  ·  Lim and Akinmade  ·  UTPB';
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
function text(s, t, o) { s.addText(t, { isTextBox: true, margin: 0, color: C.background1, fontSize: 15, valign: 'top', ...o }); }
/** The small gold label above a title. */
function kicker(s, t, x = 0.6, y = 0.3) { text(s, t.toUpperCase(), { x, y, w: 8, h: 0.3, fontSize: 11, bold: true, charSpacing: 2, color: C.accent1, objectName: '!!kicker' }); }
/** Where we are: ten dots in the footer; the gold one slides along (Morph). */
function progress(s, i) {
  const x0 = 9.0; const step = 0.26;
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
/** Real lines of our code (read from the source by the exporter), with line numbers and one gold line. */
function codeCard(s, key, x, y, w, caption, fontSize = 13) {
  const sn = V3.snippets[key];
  const lineH = fontSize * 1.32 / 72;
  const h = 0.5 + sn.code.length * lineH + 0.18;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.06, fill: { color: HEX.dk1 }, line: { color: '2B3550', width: 0.75 }, objectName: `code ${key}` });
  text(s, `${sn.file}  ·  ${sn.func}()  ·  lines ${sn.start} to ${sn.end}`, { x: x + 0.2, y: y + 0.14, w: w - 0.4, h: 0.28, fontFace: MONO, fontSize: 10.5, color: C.accent6 });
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

const sayOf = (id) => {
  for (const sc of talks[1].scenes) for (const st of sc.steps) if (st.id === id) return F(st.say);
  throw new Error(`no step ${id}`);
};

// ---------- 1. Title ----------
pres.addSection({ title: 'Opening' });
let s = pres.addSlide({ masterName: 'FULL', sectionTitle: 'Opening' });
pic(s, 'title', 0, 0, 13.333, 7.5, 'The 3D workbench studio of our second talk at night: the long bench with its three trays, our model, the simulator and our change');
kicker(s, 'Quantum networks final project', 0.7, 0.6);
text(s, 'What we built,\nand how we checked it', { x: 0.7, y: 0.95, w: 8.5, h: 1.55, fontFace: 'Cambria', fontSize: 42, objectName: '!!headline' });
text(s, 'Rebuilding a published quantum network study with an AI agent team', { x: 0.7, y: 2.6, w: 8.5, h: 0.45, fontSize: 20, color: C.accent1 });
text(s, 'Study rebuilt: J. Halder, E. Matus and G. Fettweis, "On the concurrent multipath entanglement distribution in quantum networks", IEEE GLOBECOM 2024', { x: 0.7, y: 3.12, w: 8.8, h: 0.7, fontSize: 14, color: C.background2 });
text(s, `${AUTHORS}  ·  ${talks[1].school}  ·  November 2026`, { x: 0.7, y: 6.75, w: 11.9, h: 0.4, fontSize: 14 });
s.addNotes('Introduce yourselves. One sentence: we rebuilt a 2024 quantum network study from the paper alone, with an AI agent team that we set up, prompted and checked. One slide of background, then everything is our work: what we built, the agent team, what we found, our extension, how we checked it, and the 3D talks.');

// ---------- 2. Background (the only basics slide) ----------
pres.addSection({ title: 'Background' });
s = content(1, 'Background, in one slide', 'The study we rebuilt', 'Background');
pic(s, 's1.3', 0.6, 1.55, 6.4, 3.6, 'Our table model of the network: one request split over two routes that share no link, drawn as two gold arcs');
const vocab = [
  ['Request', F('two stations need a number of entangled pairs before a deadline (ours: {{pairsPer}})')],
  ['Short pair', F('made across one link; each window a link gets {{attemptsM}} tries; each works with chance q, which we set')],
  ['Swap', 'a middle station joins two short pairs into one longer pair; the two short pairs are used up'],
  ['Window', F('{{windowSlots}} time slots; unused short pairs expire, waiting requests try again')],
];
vocab.forEach(([h, b], i) => {
  const x = 0.6 + (i % 2) * 3.25; const y = 5.32 + Math.floor(i / 2) * 0.78;
  text(s, [{ text: `${h}: `, options: { bold: true, color: C.accent1 } }, { text: b, options: { color: C.background2 } }], { x, y, w: 3.1, h: 0.74, fontSize: 12 });
});
text(s, 'The question', { x: 7.5, y: 1.55, w: 5.2, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
text(s, 'One route is often not enough for a request. Does splitting its pairs over routes that share no link serve more requests?', { x: 7.5, y: 1.98, w: 5.2, h: 1.0, fontSize: 15 });
card(s, 7.5, 3.15, 5.2, 1.8, 'paper claim card', HEX.accent1);
text(s, "The paper's claim (its best-possible planners, q = 0.9)", { x: 7.75, y: 3.27, w: 4.8, h: 0.35, fontSize: 12.5, color: C.background2 });
stat(s, 7.75, 3.62, 2.3, pct('paperBRMPILPqNine'), 'turned away when split', C.accent2);
stat(s, 10.2, 3.62, 2.3, pct('paperBRSPILPqNine'), 'turned away on one route', C.accent3);
text(s, [{ text: 'Our job: ', options: { bold: true, color: C.accent4 } }, { text: 'rebuild it from the paper alone, test it in a quantum simulator, and try to improve it. Everything after this slide is our work.' }], { x: 7.5, y: 5.2, w: 5.2, h: 1.1, fontSize: 14 });
s.addNotes(F(`A request asks for entangled pairs between two stations; ours each need {{pairsPer}}. Links between neighbours make short pairs: every window, each link gets {{attemptsM}} tries, and each try works with chance q. A middle station joins two short pairs into a longer one: that is a swap. A window is {{windowSlots}} slots; short pairs that are not used expire, but a request can wait for a later window. The paper asks whether splitting a request over routes that share no link serves more requests. It reports {{pct:paperBRMPILPqNine}} turned away when split against {{pct:paperBRSPILPqNine}} on one route, with its best-possible planners at q = 0.9. Everything after this slide is our work.`));

// ---------- 3. What we built ----------
pres.addSection({ title: 'Our work' });
s = content(2, 'Our work', 'What we built: existing tools, joined and checked by our code', 'Our work');
pic(s, 's2.2', 0.6, 1.55, 5.3, 2.98, 'Tool cards floating over the three trays of the studio: NetworkX, NumPy, PuLP with HiGHS, QuNetSim and our code');
const ver = V3.versions;
const SETUP = [`git clone ${V3.setup.repo}`, `cd ${path.basename(V3.setup.repo, '.git')}`, V3.setup.commands[0], V3.setup.commands[1], V3.setup.commands[4]];
const tools = [
  ['Python', ver.python, `the language (QuNetSim needs ${ver.python})`],
  ['NetworkX', ver.networkx, 'the map: stations, links, routes'],
  ['NumPy', ver.numpy, 'the dice: which tries work'],
  ['PuLP + HiGHS', `${ver.pulp} + ${ver.highspy}`, 'best-possible plans: write, solve'],
  ['QuNetSim', ver.qunetsim, 'quantum steps: qubits, swaps'],
  ['matplotlib, pytest', `${ver.matplotlib}, ${ver.pytest}`, 'our figures; our tests'],
];
tools.forEach(([n, v, job], i) => {
  const y = 4.68 + i * 0.37;
  text(s, [{ text: `${n} `, options: { bold: true } }, { text: v, options: { color: C.accent6, fontFace: MONO, fontSize: 11 } }], { x: 0.6, y, w: 2.6, h: 0.34, fontSize: 13 });
  text(s, job, { x: 3.25, y, w: 2.75, h: 0.34, fontSize: 12, color: C.background2 });
});
// pipeline: inputs -> our code -> outputs
const colY = 1.55;
text(s, 'In', { x: 6.4, y: colY, w: 1.8, h: 0.3, fontSize: 12, bold: true, color: C.accent6 });
[['The paper', 'downloaded from IEEE Xplore through the UTPB library'], ['The lab handout', F('turned into a {{checklistTotal}}-item checklist a program checks')], ['Our assumptions', F('{{assumptionCount}} written down where the paper is silent')]].forEach(([h, b], i) => {
  const y = colY + 0.38 + i * 1.12;
  card(s, 6.4, y, 1.95, 0.98, `input ${i + 1}`);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2, fontSize: 11 } }], { x: 6.52, y: y + 0.08, w: 1.75, h: 0.86, fontSize: 12.5 });
  arrow(s, 8.4, y + 0.49, 8.75, y + 0.49);
});
text(s, 'Our code', { x: 8.8, y: colY, w: 2.0, h: 0.3, fontSize: 12, bold: true, color: C.accent1 });
card(s, 8.8, colY + 0.38, 2.1, 3.22, 'our code', HEX.accent1);
[['Model', 'src/qmp/model.py'], ['Window loop', 'sim.py'], ['Five planners', 'heuristic.py, ilp.py'], ['Checker', 'core.py'], ['Quantum runs', 'partB_qunetsim/']].forEach(([h, f], i) => {
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: f, options: { fontFace: MONO, fontSize: 10, color: C.accent6 } }], { x: 9.0, y: colY + 0.5 + i * 0.6, w: 1.85, h: 0.56, fontSize: 12.5 });
});
arrow(s, 10.95, colY + 2.0, 11.25, colY + 2.0);
text(s, 'Out', { x: 11.3, y: colY, w: 1.4, h: 0.3, fontSize: 12, bold: true, color: C.accent6 });
[['Results', 'every run, saved as tables'], ['Report', 'figures, 5 pages'], ['Talks, deck', 'numbers read from one data file']].forEach(([h, b], i) => {
  const y = colY + 0.38 + i * 1.12;
  card(s, 11.3, y, 1.45, 0.98, `output ${i + 1}`);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2, fontSize: 11 } }], { x: 11.4, y: y + 0.08, w: 1.3, h: 0.86, fontSize: 12.5 });
});
text(s, 'Everything lives in one GitHub repository. To set it up on Windows:', { x: 6.4, y: 5.27, w: 6.3, h: 0.3, fontSize: 13, color: C.background2 });
terminal(s, SETUP.slice(0, 4), 6.4, 5.62, 6.3, 10.5);
s.addNotes(F(`We downloaded the paper through the UTPB library and turned the lab handout into a checklist that a program checks. We use Python {{pythonVersion}}, because QuNetSim does not run on newer versions. NetworkX holds the map. NumPy rolls the dice, with a fixed seed so every run can be repeated. PuLP writes the best-possible plan as equations and HiGHS solves them. QuNetSim simulates the quantum steps. Our own code is the model, the window loop, the five planners, the checker and the quantum experiments, and it connects these tools. Where the paper is silent we wrote the choice down: {{assumptionCount}} assumptions. Everything is on GitHub, with the install commands in the README.`));

// ---------- 4. Our agent team ----------
s = content(3, 'Our work: the agentic system', 'Our AI agent team: one lead agent, three roles, one outside critic', 'Our work');
card(s, 0.6, 1.6, 3.6, 1.15, 'us', HEX.accent4);
text(s, [{ text: 'Us, two students', options: { bold: true, color: C.accent4, breakLine: true } }, { text: 'set the goal, approve each plan, decide what we keep', options: { color: C.background2 } }], { x: 0.85, y: 1.7, w: 3.25, h: 1.0, fontSize: 13.5 });
arrow(s, 4.25, 2.17, 4.75, 2.17, HEX.accent4);
card(s, 4.8, 1.6, 7.9, 1.15, 'lead agent', HEX.accent1);
text(s, [{ text: 'Claude Code (Claude, by Anthropic): the lead agent', options: { bold: true, color: C.accent1, breakLine: true } }, { text: 'writes a plan first, splits the work into small tasks, hands them to the roles below, runs every check', options: { color: C.background2 } }], { x: 5.05, y: 1.7, w: 7.5, h: 1.0, fontSize: 13.5 });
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
  text(s, [{ text: n, options: { bold: true, color: col, breakLine: true } }, { text: job, options: { breakLine: true } }, { text: access, options: { color: C.accent6, fontSize: 11 } }], { x: x + 0.22, y: 3.35, w: 2.55, h: 1.3, fontSize: 13 });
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
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2, fontSize: 11.5 } }], { x: x + 0.15, y: 6.04, w: 2.05, h: 0.72, fontSize: 13 });
});
s.addNotes(`We used Claude in Claude Code as the lead agent. It writes a plan first; we approve it. It then splits the work into small tasks for three roles, each set up as a written prompt file in .claude/agents: a builder that writes one task with its tests, a hostile reviewer that only reads and hunts for mistakes and overclaims, and a showrunner that checks the 3D talks. Builders can run side by side when their files do not overlap. We also asked Codex, from OpenAI, for outside critiques of our plans, our talk screenshots and these slides, in a read-only sandbox. The roles are prompts, not people. No agent decides what is true: the tests, the checker, the audit and the checklist do, and our AI log records what we asked for and what we kept, changed or rejected (${V3.ai.length} rows).`);

// ---------- 5. How we prompted it ----------
s = content(4, 'Our work: the agentic system', 'How we prompted it: written roles, hard rules, evidence', 'Our work');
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
  badge(s, i + 1, 7.0, y + 0.03);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 7.6, y, w: 5.1, h: 0.95, fontSize: 13.5 });
});
s.addNotes(F(`Each role is a short written prompt with hard rules, quoted on the left from our repository. Five habits made it work. One role, one job, least access: the reviewers can only read. Evidence, not trust: every finding must point to a file and line, and every library call is checked in the installed source instead of guessed. Stop instead of guessing: if a builder needs a modelling choice that is not in our assumption list, it stops and asks us. Numbers only from data: no number is typed into the talks; a test fails if one is. Plan, critique, then build: plans were reviewed before any code was written (that is how our first extension idea was rejected), Codex read the plan for the second talk, and we wrote our prediction for the extension on {{hypothesisWhen}}, before the first result on {{firstResultWhen}}.`));

// ---------- 6. What we reproduced ----------
pres.addSection({ title: 'Findings' });
s = content(5, 'Our work: what we found', 'What held up, and what did not repeat', 'Findings');
barChart(s, [
  ['Fewest stops', num('brSPSPFqFive'), HEX.accent6],
  ['Quick, one route', num('brSPHeuqFive'), 'FFA07A'],
  ['Quick, split', num('brMPHeuqFive'), '9AD3F5'],
  ['Best-possible, one route', num('brSPILPqFive'), HEX.accent3],
  ['Best-possible, split', num('brMPILPqFive'), HEX.accent2],
], { x: 0.5, y: 1.55, w: 6.9, h: 4.6, max: 0.8, name: 'five planners chart', series: 'Turned away', title: F('Our model: share of requests turned away, q = {{qLow}}, {{seedsA}} runs each (lower is better)') });
const ciMax = Math.max(...['SPSPF', 'SPHeu', 'MPHeu', 'SPILP', 'MPILP'].map((m) => num(`ci${m}qFive`)));
text(s, F(`Same requests and same dice for every planner ({{seedsA}} seeds); 95% intervals within ±${Math.round(ciMax * 100)} points. Best-possible: the exact planner (an ILP), best for each window within our model.`), { x: 0.6, y: 6.18, w: 6.8, h: 0.62, fontSize: 12, color: C.background2 });
card(s, 7.7, 1.6, 5.0, 2.45, 'held up card', HEX.accent4);
text(s, [
  { text: 'Held up', options: { bold: true, color: C.accent4, breakLine: true } },
  { text: F('Our model: splitting turned fewer requests away, for both kinds of planner: {{pct:brMPHeuqFive}} against {{pct:brSPHeuqFive}} (quick), {{pct:brMPILPqFive}} against {{pct:brSPILPqFive}} (best-possible).'), options: { breakLine: true } },
  { text: F('The simulator, a separate test: with tries scarce ({{pbTwoM}} per link, q = {{pbTwoQ}}, {{pbSeeds}} runs), split served {{pct:pbTwoBranchMPnFourqNine}} of requests, one route {{pct:pbTwoBranchSPnFourqNine}}.') },
], { x: 7.95, y: 1.72, w: 4.6, h: 2.25, fontSize: 13, paraSpaceAfter: 5 });
card(s, 7.7, 4.2, 5.0, 2.55, 'did not repeat card', HEX.accent3);
text(s, [
  { text: 'Did not repeat', options: { bold: true, color: C.accent3, breakLine: true } },
  { text: F("The paper's levels. At its own setting (best-possible planners, q = {{qHigh}}) it reports {{pct:paperBRSPILPqNine}} and {{pct:paperBRMPILPqNine}} turned away; our model turns away almost none ({{pct:brSPILPqNine}} and {{pct:brMPILPqNine}}, rounded)."), options: { breakLine: true } },
  { text: F('The simulator: when {{pct:pbDrop}} of messages were lost on the grid, split served {{pct:pbFourGridMPnVardOne}}, one route {{pct:pbFourGridSPnVardOne}}.') },
], { x: 7.95, y: 4.32, w: 4.6, h: 2.35, fontSize: 13, paraSpaceAfter: 5 });
s.addNotes(F(`Part A, our model: five planners, the same requests and the same dice for each. Splitting turned fewer requests away for both kinds of planner: {{pct:brMPHeuqFive}} against {{pct:brSPHeuqFive}} for the quick planner, {{pct:brMPILPqFive}} against {{pct:brSPILPqFive}} for the best-possible one, at q = {{qLow}}. Part B, the quantum simulator QuNetSim, is a separate experiment: with only {{pbTwoM}} tries per link, splitting served {{pct:pbTwoBranchMPnFourqNine}} of requests against {{pct:pbTwoBranchSPnFourqNine}}. What did not repeat: the paper's levels. At its own setting it reports {{pct:paperBRSPILPqNine}} and {{pct:paperBRMPILPqNine}} turned away; our model turns away almost none. And when messages could get lost on the grid, splitting did worse. Say both plainly.`));

// ---------- 7. Our extension ----------
s = content(6, 'Our work: our extension', 'How we extended it: one rule changed, prediction written first', 'Findings');
text(s, [{ text: 'The sharing limit: ', options: { bold: true, color: C.accent1 } }, { text: 'a route gives a request at most its weakest link divided by delta (2), rounded down. ' }, { text: 'Our change: ', options: { bold: true, color: C.accent4 } }, { text: "on a request's last chance, delta is 1." }], { x: 0.6, y: 1.55, w: 6.0, h: 0.62, fontSize: 13.5 });
pic(s, 's8.1', 0.6, 2.3, 6.0, 2.55, 'The change tray: a route whose weakest link holds 3 short pairs; half, rounded down, is 1, but the request needs 2');
const yb = codeCard(s, 'delta', 0.6, 5.0, 6.0, null, 13);
text(s, 'rho == 1.0 means this window is the request\'s last chance.', { x: 0.6, y: yb + 0.08, w: 6.0, h: 0.32, fontSize: 12, color: C.background2 });
barChart(s, [
  ['Old rule', num('brMPHeuqFive'), HEX.accent2],
  ['Our change', num('brMPHeuDeadqFive'), HEX.accent4],
  ['No sharing limit', num('brMPHeuDoneqFive'), '7BE3C2'],
  ['Best-possible', num('brMPILPqFive'), HEX.accent6],
], { x: 6.9, y: 1.55, w: 5.9, h: 3.55, max: 0.6, name: 'extension chart', series: 'Turned away', title: F('Quick splitting planner: share turned away, q = {{qLow}}') });
card(s, 7.0, 5.25, 2.75, 1.5, 'prediction card', HEX.accent1);
text(s, [{ text: 'Prediction first', options: { bold: true, color: C.accent1, breakLine: true } }, { text: F('written {{hypothesisWhen}}; first result {{firstResultWhen}}') }], { x: 7.2, y: 5.35, w: 2.45, h: 1.35, fontSize: 12.5 });
card(s, 9.95, 5.25, 2.75, 1.5, 'verdict card', HEX.accent4);
text(s, [{ text: F('From {{pct:brMPHeuqFive}} to {{pct:brMPHeuDeadqFive}}'), options: { bold: true, color: C.accent4, breakLine: true } }, { text: `a cut of ${pts('extDiffqFive')} (95% interval ${Math.round(num('extCIloqFive') * 100)} to ${Math.round(num('extCIhiqFive') * 100)}); we needed ${Math.round(num('extThreshold') * 100)}: ${N.extVerdict}` }], { x: 10.15, y: 5.35, w: 2.45, h: 1.35, fontSize: 12.5 });
s.addNotes(F(`Our extension changes one rule in the quick splitting planner. The sharing limit lets a request take at most its weakest link divided by delta, which is 2, rounded down; the picture shows a weakest link of 3 short pairs, so half, rounded down, is 1, but the request needs 2. Our change, in the code on the left, read straight from our source: on a request's last chance, delta becomes 1, so it may use the whole link. We wrote the prediction down on {{hypothesisWhen}}, before the first result on {{firstResultWhen}}, with a threshold of at least ${pts('extThreshold')}. It cut the share turned away from {{pct:brMPHeuqFive}} to {{pct:brMPHeuDeadqFive}}: ${pts('extDiffqFive')}, 95% interval ${Math.round(num('extCIloqFive') * 100)} to ${Math.round(num('extCIhiqFive') * 100)}. Say percentage points, not percent. The surprise: removing the limit for everyone did even better, {{pct:brMPHeuDoneqFive}}, close to the best-possible planner at {{pct:brMPILPqFive}}. So the limit itself was the cost.`));

// ---------- 8. How we checked it ----------
pres.addSection({ title: 'Checks' });
s = content(7, 'Our work: how we checked it', 'How we checked it: programs check the work, not the agents\' word', 'Checks');
pic(s, 's9.1', 0.6, 1.55, 6.2, 3.2, 'Three check cards over the studio bench: brute force, planted bugs, and the audit counter');
const checks = [
  ['Brute force', 'A second program tries every possible answer on small cases; the solver must agree.'],
  ['Planted bugs', 'We break the code on purpose; the tests must fail. Tests that never fail prove nothing.'],
  ['Audit', F('In {{auditWindows}} windows, the quick planner never scored above the best-possible one: {{auditViolations}} violations.')],
];
checks.forEach(([h, b], i) => {
  const y = 1.6 + i * 1.12;
  badge(s, i + 1, 7.2, y + 0.03, C.accent4);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 7.8, y, w: 4.9, h: 1.05, fontSize: 13.5 });
});
const yc = codeCard(s, 'window', 0.6, 4.9, 6.2, null, 12);
text(s, 'Every plan passes through check_legal; one illegal plan stops the whole run.', { x: 0.6, y: yc + 0.07, w: 6.2, h: 0.3, fontSize: 12, color: C.background2 });
text(s, 'What these checks cannot show: that our rules match real quantum hardware.', { x: 7.2, y: 4.55, w: 5.5, h: 0.5, fontSize: 12.5, italic: true, color: C.background2 });
card(s, 7.2, 5.15, 5.5, 1.45, 'checklist card', HEX.accent1);
text(s, [
  { text: F('Checklist: {{checklistPass}} of {{checklistTotal}} items pass a machine check'), options: { bold: true, color: C.accent1, breakLine: true } },
  { text: 'Still open, because they need people: a classmate reruns our code from the README; a new backup video of the first talk.', options: { color: C.background2 } },
], { x: 7.45, y: 5.27, w: 5.1, h: 1.25, fontSize: 13 });
s.addNotes(F(`No agent decides whether a result is right; programs do. A second program tries every possible answer on small cases, and the solver must agree with it. We plant bugs on purpose to prove that our tests catch them. Every plan passes through the checker, shown in code; one illegal plan, such as using more short pairs than a link made, stops the whole run. And in every one of {{auditWindows}} windows we checked, the quick planner scored no higher than the best-possible planner: {{auditViolations}} violations. We turned the lab handout into a checklist that a program checks: {{checklistPass}} of {{checklistTotal}} items pass. The {{checklistOpen}} open ones need people: a classmate rerunning our code, and a new backup video. Do not claim a classmate has rerun it. If asked whether this proves the model is right: no. It shows the code follows our rules; whether the rules match real hardware is a separate question.`));

// ---------- 9. The 3D showcase ----------
pres.addSection({ title: 'Showcase' });
s = content(8, 'Our work: the 3D talks', 'We also built the talk itself in 3D, from the same data', 'Showcase');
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
  badge(s, i + 1, 8.6, y + 0.03, C.accent2);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 9.2, y, w: 3.55, h: 1.12, fontSize: 12.5 });
});
s.addNotes(`The talks themselves are part of the work. We built two live 3D talks that run in the browser with three.js: "${talks[0].title}", which follows one real request, and "${talks[1].title}", which shows what we did step by step. Every number on screen comes from one data file that our exporter writes from the results, so the talk cannot drift from the experiments. A program walks every step and checks that labels stay on screen and nothing clips, and a smoke run plays the talk on both graphics back ends. We also read every frame ourselves and asked Codex to critique screenshots. To open the second talk, add ?v3 to the address.`);

// ---------- 10. What held up, and rerun ----------
pres.addSection({ title: 'Close' });
s = content(9, 'Close', 'What held up, and how to rerun it', 'Close');
pic(s, 's11.1', 7.3, 1.55, 5.4, 3.04, 'The final shot of the studio: the bench and the three trays at rest');
const finds = [
  ['The direction held', F('In our model, splitting never turned more requests away (q from {{qLow}} to {{qHigh}}); in the simulator it served more when tries were scarce.'), HEX.accent4],
  ['The levels did not', F("The paper's numbers did not repeat, and with lost messages on the grid, split did worse in {{pbWorseFourGrid}} of {{pbRunsFourGrid}} runs."), HEX.accent3],
  ['Our change helped', F('Lifting the sharing limit on the last chance cut the share turned away from {{pct:brMPHeuqFive}} to {{pct:brMPHeuDeadqFive}}; lifting it everywhere, to {{pct:brMPHeuDoneqFive}}.'), HEX.accent1],
];
finds.forEach(([h, b, col], i) => {
  const y = 1.6 + i * 1.12;
  card(s, 0.6, y, 6.4, 1.0, `finding ${i + 1}`, col);
  text(s, [{ text: h, options: { bold: true, color: col, breakLine: true } }, { text: b }], { x: 0.85, y: y + 0.1, w: 6.0, h: 0.85, fontSize: 13 });
});
text(s, F('Rerun it on Windows; the last line runs a quick check with {{quickSeeds}} seeds:'), { x: 0.6, y: 4.95, w: 6.4, h: 0.32, fontSize: 13, color: C.background2 });
terminal(s, SETUP, 0.6, 5.32, 6.4, 11);
text(s, 'Thank you', { x: 7.3, y: 4.85, w: 5.4, h: 0.8, fontFace: 'Cambria', fontSize: 36, objectName: '!!headline' });
text(s, `${AUTHORS}  ·  ${talks[1].school}`, { x: 7.3, y: 5.7, w: 5.4, h: 0.7, fontSize: 13, color: C.background2 });
s.addNotes(F(`Three sentences, slowly. The direction held: splitting serves more requests. The paper's levels did not repeat, and when messages got lost on the grid, splitting did worse in {{pbWorseFourGrid}} of {{pbRunsFourGrid}} runs. Our one-rule change helped, and removing the limit helped more. Anyone can rerun it: the repository is public, and one command runs a quick check with {{quickSeeds}} seeds. Then take questions.`));

// ================= Backup slides (after "Thank you"; show them only if asked) =================
pres.addSection({ title: 'Backup' });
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
  ['Side panel', 'real lines of our code, read from the source by the exporter, with file and line numbers'],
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

// B5 to B7. The rest of our code (the talk shows the same lines; every excerpt is read from the source).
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
codeSlide('Our code: one window of the model', ['capacity', 'priority', 'checker'], 'Three short pieces of the model, read straight from our source: the links roll their tries, each waiting request gets its priority, and the checker refuses any plan that uses more short pairs than a link made.');
codeSlide('Our code: the two planners', ['share', 'goal'], 'The quick planner\'s sharing limit, the rule our extension changes, and the goal the best-possible planner maximizes.');
codeSlide('Our code: the quantum simulator', ['try', 'swap', 'split'], 'Part B in QuNetSim: one try on a link, the middle station\'s measurement in a swap, and how a request\'s pairs are split over its routes.');

// B8. Real terminal output from our checks (captured text, committed in slides/deck/terminal/).
s = backup('Real output from our checks');
const term = (f) => fs.readFileSync(path.join(__dirname, 'terminal', f), 'utf8').replace(/\r/g, '').trimEnd().split('\n');
text(s, 'The tests', { x: 0.6, y: 1.5, w: 12.1, h: 0.32, fontSize: 14, bold: true, color: C.accent4 });
terminal(s, term('tests.txt'), 0.6, 1.85, 12.1, 10.5);
text(s, 'The checklist', { x: 0.6, y: 3.42, w: 12.1, h: 0.32, fontSize: 14, bold: true, color: C.accent4 });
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
