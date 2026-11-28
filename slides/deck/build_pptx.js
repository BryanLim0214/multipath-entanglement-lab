// Builds the turn-in deck "Many roads or one?" from the project's own data (story.json) and frames
// rendered from the live 3D talk. Usage: node build.js <repoRoot> <out.pptx>
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.APPLY_THEME);

const ROOT = process.argv[2];
const OUT = process.argv[3];
const story = JSON.parse(fs.readFileSync(path.join(ROOT, 'presentation/data/story.json'), 'utf8'));
const N = story.num;
const pct = (k) => `${Math.round(Number(N[k]) * 100)}%`;
const IMG = (id) => path.join(__dirname, 'img', `${id}.jpg`);

const THEME = {
  name: 'Night basin',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '070B16', lt1: 'F3EDE4', dk2: '0B1020', lt2: 'B9AE9F',
    accent1: 'FFB347', accent2: '56B4E9', accent3: 'FF6B3D', accent4: '2FD3A0', accent5: '18223B', accent6: '8A7F72',
    hlink: '56B4E9', folHlink: 'B9AE9F',
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pres.title = 'Many roads or one? Rechecking a quantum network study';
pres.author = 'Panhapiseth Lim and Victor Akinmade';
pres.company = 'University of Texas of the Permian Basin';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

const FOOT = 'Many roads or one?  ·  Lim and Akinmade  ·  UTPB';
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.42, w: 12.1, h: 0.9, fontSize: 34, bold: false, color: C.background1, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 7, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: HEX.accent6, align: 'right' },
});
pres.defineSlideMaster({ title: 'FULL', background: { color: HEX.dk1 }, objects: [] });

/** A slide on the content layout. */
function content(title, section) {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: section });
  s.addText(title, { placeholder: 'title' });
  return s;
}
/** Plain text box. */
function text(s, t, o) { s.addText(t, { isTextBox: true, margin: 0, color: C.background1, fontSize: 15, valign: 'top', ...o }); }
/** A numbered gold circle (the deck's motif). */
function badge(s, n, x, y, hex = C.accent1) {
  s.addShape(pres.shapes.OVAL, { x, y, w: 0.46, h: 0.46, fill: { color: hex }, line: { color: hex }, objectName: `badge ${n}` });
  s.addText(String(n), { isTextBox: true, x, y, w: 0.46, h: 0.46, margin: 0, align: 'center', valign: 'middle', fontSize: 15, bold: true, color: C.text1 });
}
/** A soft card. */
function card(s, x, y, w, h, name) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: HEX.accent5 }, line: { color: HEX.accent5 }, objectName: name });
}
/** A big number with a label under it. */
function stat(s, x, y, w, value, label, color) {
  text(s, value, { x, y, w, h: 0.95, fontFace: 'Cambria', fontSize: 50, color });
  text(s, label, { x, y: y + 0.95, w, h: 0.7, fontSize: 13, color: C.background2 });
}
/** A picture that fills a box (frames are 16:9). */
function pic(s, id, x, y, w, h, alt) {
  s.addImage({ path: IMG(id), x, y, w, h, sizing: { type: 'cover', w, h }, altText: alt });
}

// ---------- 1. Title ----------
pres.addSection({ title: 'Opening' });
let s = pres.addSlide({ masterName: 'FULL', sectionTitle: 'Opening' });
pic(s, 's0.1', 6.2, 0, 7.133, 7.5, 'Night over the basin: nine lit towns, and one pair of light born above them that splits between two towers');
text(s, 'Many roads\nor one?', { x: 0.7, y: 1.2, w: 5.2, h: 2.0, fontFace: 'Cambria', fontSize: 50 });
text(s, 'Rechecking a quantum network study', { x: 0.7, y: 3.3, w: 5.2, h: 0.5, fontSize: 22, color: C.accent1 });
text(s, 'Halder, Matus and Fettweis, "On the concurrent multipath entanglement distribution in quantum networks", IEEE GLOBECOM 2024', { x: 0.7, y: 3.9, w: 5.1, h: 1.0, fontSize: 14, color: C.background2 });
text(s, 'Panhapiseth Lim and Victor Akinmade\nUniversity of Texas of the Permian Basin\nNovember 2026', { x: 0.7, y: 5.4, w: 5.2, h: 1.2, fontSize: 15 });
s.addNotes('Introduce yourselves. One sentence: we rebuilt a 2024 study that asks whether splitting a request for entangled pairs over several routes serves more requests, and we followed one real request through it.');

// ---------- 2. The question ----------
pres.addSection({ title: 'The question' });
s = content('One route, or split over several?', 'The question');
pic(s, 's1.2', 0.6, 1.55, 6.0, 3.375, 'Request 9: a gold column rises from town 6 in the night basin');
text(s, 'A request needs entangled pairs shared between two towns before a deadline. Pairs can only be made on roads between neighbouring towns.', { x: 0.6, y: 5.1, w: 6.0, h: 1.2, fontSize: 15, color: C.background2 });
card(s, 7.1, 1.55, 5.6, 1.45, 'card single path');
text(s, [{ text: 'One route (single path)', options: { bold: true, color: C.accent3, breakLine: true } }, { text: "All of a request's pairs travel along one chain of roads." }], { x: 7.35, y: 1.72, w: 5.1, h: 1.15 });
card(s, 7.1, 3.2, 5.6, 1.45, 'card multipath');
text(s, [{ text: 'Split (multipath)', options: { bold: true, color: C.accent2, breakLine: true } }, { text: 'The pairs are spread over routes that share no road.' }], { x: 7.35, y: 3.37, w: 5.1, h: 1.15 });
text(s, "The study's claim, best link quality (q = 0.9)", { x: 7.1, y: 4.95, w: 5.6, h: 0.35, fontSize: 13, color: C.background2 });
stat(s, 7.1, 5.25, 2.6, pct('paperBRMPILPqNine'), 'turned away when split', C.accent2);
stat(s, 9.9, 5.25, 2.8, pct('paperBRSPILPqNine'), 'turned away on one route', C.accent3);
s.addNotes(`The score is the blocking ratio: the share of requests turned away. Lower is better. The paper reports ${N.paperBRMPILPqNine} with multipath against ${N.paperBRSPILPqNine} with one path, best-possible planner, small network.`);

// ---------- 3. The model ----------
pres.addSection({ title: 'Our model' });
s = content('Our model of a quantum network', 'Our model');
pic(s, 's1.3', 6.9, 1.55, 5.8, 3.26, 'Close view of a town: lit buildings, a highway of light with seats for pairs, a repeater tower');
const rows = [
  [`${N.gridCities} towns in a 3 by 3 grid`, 'Pairs are made only on a road between neighbouring towns.'],
  [`${N.attemptsM} tries per road, every round`, 'Each try works with chance q, from 0.5 (bad luck) to 0.9. Unused pairs expire when the round ends.'],
  ['Towers join pairs', 'A middle tower turns two short pairs into one long pair (entanglement swapping) and phones both ends.'],
  ['Every join blurs the pair', `At most ${N.maxMiddle} middle towns keeps the quality at or above ${N.minFidelityf} (Werner model, link fidelity ${N.linkFidelityF}).`],
];
rows.forEach(([h, b], i) => {
  const y = 1.6 + i * 1.28;
  badge(s, i + 1, 0.6, y + 0.04);
  text(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.background2 } }], { x: 1.3, y, w: 5.2, h: 1.15 });
});
text(s, `Planners: a best-possible one (integer linear program) and a quick one (a rule of thumb), each with one route or with splitting. ${N.requestsR} requests per night, ${N.seedsPartA} nights per setting.`, { x: 6.9, y: 5.05, w: 5.8, h: 1.2, fontSize: 14, color: C.background2 });
s.addNotes('q is the luck: the chance that one try on a road works. Seats are the pairs a road managed to make this round. The fidelity limit comes from the formula and matches the limits in the paper.');

// ---------- 4. The hero ----------
const H = story.hero;
s = content(`Following one real request: request ${H.id}`, 'Our model');
pic(s, 's7.3', 6.9, 1.55, 5.8, 3.26, `Request ${H.id} gets through on one route in the replay with the spare-seat rule off`);
text(s, `Town ${H.from} to town ${H.to}, ${H.pairs} pairs, one of ${H.requests_in_run} requests in one simulated night at q = 0.5. Picked by a fixed rule in our exporter, not by hand.`, { x: 0.6, y: 1.55, w: 6.0, h: 0.95, fontSize: 15, color: C.background2 });
const fates = [
  ['One route, quick planner', `Turned away after waiting rounds ${H.fate['SP-Heu'].first_round} to ${H.fate['SP-Heu'].last_round}.`, C.accent3],
  ['Split, quick planner', `Served in round ${H.fate['MP-Heu'].served_round}, its last chance, over ${H.fate['MP-Heu'].paths.map((p) => p.nodes.join('-')).join(' and ')}.`, C.accent2],
  ['Spare-seat rule off (replay, split planner)', `Served in round ${H.fate['MP-Heu-d1'].served_round} on one route, ${H.fate['MP-Heu-d1'].paths[0].nodes.join('-')}.`, C.accent4],
];
fates.forEach(([h, b, col], i) => {
  const y = 2.65 + i * 1.22;
  card(s, 0.6, y, 6.0, 1.05, `fate ${i + 1}`);
  text(s, [{ text: h, options: { bold: true, color: col, breakLine: true } }, { text: b }], { x: 0.85, y: y + 0.13, w: 5.6, h: 0.85, fontSize: 14 });
});
text(s, `That night: ${H.turned_away_in_run['SP-Heu']} of ${H.requests_in_run} turned away on one route, ${H.turned_away_in_run['MP-Heu']} when split. The general results rest on all ${N.seedsPartA} nights, not on this one.`, { x: 6.9, y: 5.05, w: 5.8, h: 1.2, fontSize: 14, color: C.background2 });
s.addNotes('Other traces are separate replays: say "in the replay with the rule off", never "because". The best-possible one-route planner also serves this request in round 3, which is why the quick planner\'s gap matters.');

// ---------- 5. Method ----------
pres.addSection({ title: 'Method' });
s = content('How we checked it: every step in the open', 'Method');
const work = story.timeline.filter((t) => t.kind === 'work');
const pick = ['J1', 'J2', 'J4', 'J6', 'J8', 'J9'].map((id) => work.find((w) => w.id === id));
pick.forEach((w, i) => {
  const x = 0.6 + i * 2.05;
  card(s, x, 1.6, 1.85, 2.55, `step ${w.id}`);
  badge(s, i + 1, x + 0.2, 1.8);
  text(s, w.title, { x: x + 0.2, y: 2.4, w: 1.5, h: 0.9, fontSize: 14, bold: true });
  text(s, `${w.label}\n${w.hash}`, { x: x + 0.2, y: 3.35, w: 1.5, h: 0.65, fontSize: 11, color: C.accent1, fontFace: 'Courier New' });
});
stat(s, 0.6, 4.55, 3.6, `${N.checklistPass} of ${N.checklistTotal}`, 'lab requirements with a passing machine check (the open one: a classmate reruns our code)', C.accent4);
stat(s, 4.6, 4.55, 3.6, N.auditWindows, 'rounds audited: the quick planner never beat the best-possible one', C.accent1);
stat(s, 8.6, 4.55, 4.1, N.assumptionCount, 'details the paper leaves open, each written down as an assumption', C.accent2);
s.addNotes('Times and short hashes come from git. The hand-solved toys were committed before the solver, and the prediction for our extension before its first result. tracker.yaml pairs each lab requirement with a machine check.');

// ---------- 6. Part A ----------
pres.addSection({ title: 'Results' });
s = content('Part A: splitting turns away fewer requests', 'Results');
const L = story.landscape;
const NAMES = { 'SP-SPF': 'Fewest stops', 'SP-Heu': 'Quick, one route', 'MP-Heu': 'Quick, split', 'SP-ILP': 'Best-possible, one route', 'MP-ILP': 'Best-possible, split' };
const COLORS = { 'SP-SPF': HEX.accent6, 'SP-Heu': 'FFA07A', 'MP-Heu': '9AD3F5', 'SP-ILP': HEX.accent3, 'MP-ILP': HEX.accent2 };
s.addChart(pres.charts.LINE, L.methods.map((m, i) => ({ name: NAMES[m], labels: L.q.map((q) => `q ${q}`), values: L.mean[i] })), {
  x: 0.6, y: 1.5, w: 7.6, h: 5.2, objectName: 'blocking ratio chart',
  chartColors: L.methods.map((m) => COLORS[m]), lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 7,
  showTitle: true, title: `Share of requests turned away (mean of ${N.seedsPartA} paired runs)`, titleColor: HEX.lt1, titleFontSize: 14, titleFontFace: '+mn-lt',
  showLegend: true, legendPos: 'b', legendColor: HEX.lt2, legendFontSize: 12, legendFontFace: '+mn-lt',
  catAxisLabelColor: HEX.lt2, valAxisLabelColor: HEX.lt2, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: 12, valAxisLabelFontSize: 12,
  valAxisLabelFormatCode: '0%', valAxisMaxVal: 0.8, valAxisMinVal: 0,
  valGridLine: { color: '2B3550', size: 0.75 }, catGridLine: { style: 'none' },
});
text(s, 'Bad luck, q = 0.5', { x: 8.7, y: 1.6, w: 4, h: 0.35, fontSize: 13, color: C.background2 });
stat(s, 8.7, 1.95, 2.0, pct('brSPHeuqFive'), 'quick, one route', C.accent3);
stat(s, 10.8, 1.95, 2.0, pct('brMPHeuqFive'), 'quick, split', C.accent2);
stat(s, 8.7, 3.75, 2.0, pct('brSPILPqFive'), 'best-possible, one route', C.accent3);
stat(s, 10.8, 3.75, 2.0, pct('brMPILPqFive'), 'best-possible, split', C.accent2);
text(s, `For the same planner, splitting is below one route at every q. 95% interval for the quick split planner: ±${N.ciMPHeuqFive}.`, { x: 8.7, y: 5.55, w: 4.0, h: 1.1, fontSize: 13, color: C.background2 });
s.addNotes('Every planner sees identical requests and identical link luck (paired comparison), so luck cancels out in the differences. This matches the study\'s main claim.');

// ---------- 7. Levels ----------
s = content("The paper's numbers did not repeat", 'Results');
pic(s, 's5.2', 7.3, 1.55, 5.4, 3.04, "The ribbons of our results with the paper's two values floating far above them as gold rings");
const cols = [
  ['The paper', pct('paperBRSPILPqNine'), pct('paperBRMPILPqNine'), C.accent1],
  ['Our main reading', pct('brSPILPqNine'), pct('brMPILPqNine'), C.background1],
  ['Pairs needed at every moment', pct('sensBRPerSlotSPILPqNine'), pct('sensBRPerSlotMPILPqNine'), C.accent4],
];
text(s, 'Best-possible planner, best luck (q = 0.9): share turned away', { x: 0.6, y: 1.55, w: 6.4, h: 0.4, fontSize: 14, color: C.background2 });
cols.forEach(([h, sp, mp, col], i) => {
  const x = 0.6 + i * 2.2;
  card(s, x, 2.05, 2.0, 2.55, `reading ${i + 1}`);
  text(s, h, { x: x + 0.18, y: 2.2, w: 1.7, h: 0.7, fontSize: 13, bold: true, color: col });
  text(s, [{ text: sp, options: { color: C.accent3, breakLine: true } }, { text: mp, options: { color: C.accent2 } }], { x: x + 0.18, y: 2.95, w: 1.7, h: 1.5, fontFace: 'Cambria', fontSize: 34 });
});
text(s, [{ text: 'one route', options: { color: C.accent3 } }, { text: '  /  ' }, { text: 'split', options: { color: C.accent2 } }], { x: 0.6, y: 4.75, w: 6.4, h: 0.35, fontSize: 13 });
text(s, `Reproduced: fewer requests turned away as luck improves, and splitting never worse than one route. Not reproduced: the paper's levels. Reading the model as "a request needs its pairs at every moment of the round" lands close to the paper (tested after Part A was frozen, ${N.sensSeeds} seeds); only the authors' code could confirm it.`, { x: 0.6, y: 5.2, w: 12.1, h: 1.4, fontSize: 14, color: C.background2 });
s.addNotes("Say it plainly: this part did not match. The second reading is a likely explanation, not a proof.");

// ---------- 8. Part B ----------
s = content('Part B: inside the QuNetSim simulator', 'Results');
pic(s, 's6.1', 0.6, 1.55, 6.0, 3.375, 'The two-route map on the hologram table: a start node, an end node and two routes of three hops');
text(s, 'Each long pair is built hop by hop: a pair on each road, a measurement at each middle node, a classical message, a correction at the end. Part B has its own maps and requests and counts requests served.', { x: 0.6, y: 5.1, w: 6.0, h: 1.4, fontSize: 14, color: C.background2 });
stat(s, 7.1, 1.6, 5.6, `${Number(N.pbCorrelated).toLocaleString('en-US')} of ${Number(N.pbDelivered).toLocaleString('en-US')}`, 'delivered pairs gave matching answers', C.accent1);
stat(s, 7.1, 3.25, 2.7, `${N.pbAnalyticInside} of ${N.pbAnalyticTotal}`, 'settings with the exact answer inside the 95% band', C.accent1);
stat(s, 10.0, 3.25, 2.7, `${pct('pbTwoBranchMPnFourqNine')}`, `served when split, against ${pct('pbTwoBranchSPnFourqNine')} on one route`, C.accent2);
text(s, `Two-route map, large requests, q = 0.9: splitting did better in ${N.pbBetterTwo} of ${N.pbRunsTwo} paired runs and worse in ${N.pbWorseTwo}.`, { x: 7.1, y: 5.1, w: 5.6, h: 1.0, fontSize: 14, color: C.background2 });
s.addNotes('The simulator is a qualitative check, not real hardware. Splitting costs more tries, but when seats are scarce it gets there.');

// ---------- 9. Twist 1 ----------
s = pres.addSlide({ masterName: 'FULL', sectionTitle: 'Results' });
pic(s, 's6.3', 6.4, 0, 6.933, 7.5, 'The grid hologram: a short route of two roads and a second route of four roads where messages get lost');
text(s, 'First surprise', { x: 0.6, y: 0.6, w: 5.4, h: 0.4, fontSize: 14, color: C.accent3 });
text(s, 'When messages get lost, splitting stops helping', { x: 0.6, y: 1.0, w: 5.4, h: 1.6, fontFace: 'Cambria', fontSize: 34 });
stat(s, 0.6, 2.95, 5.4, `${N.pbWorseFourGrid} of ${N.pbRunsFourGrid}`, `grid runs where splitting did worse (better in ${N.pbBetterFourGrid})`, C.accent3);
text(s, `Every try works, but messages are dropped: one route served ${pct('pbFourGridSPnVardOne')}, splitting ${pct('pbFourGridMPnVardOne')} at the lowest loss level.\n\nA likely reason, not tested separately: the second route is often two roads longer, and every extra road is one more chance to lose a message.`, { x: 0.6, y: 4.75, w: 5.4, h: 2.2, fontSize: 14, color: C.background2 });
s.addNotes('Our first honest twist: multipath is not always better.');

// ---------- 10. Part C ----------
pres.addSection({ title: 'Our extension' });
s = content('Part C: the spare-seat rule was the cost', 'Our extension');
s.addChart(pres.charts.BAR, [{ name: 'Turned away at q = 0.5', labels: ['Quick split, rule on', 'Rule off on the last chance', 'Rule off for everyone', 'Best-possible split'], values: [Number(N.brMPHeuqFive), Number(N.brMPHeuDeadqFive), Number(N.brMPHeuDoneqFive), Number(N.brMPILPqFive)] }], {
  x: 0.6, y: 1.5, w: 7.2, h: 5.2, barDir: 'col', objectName: 'spare seat chart',
  chartColors: [HEX.accent2, '7BE3C2', HEX.accent4, HEX.accent6],
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0%', dataLabelColor: HEX.lt1, dataLabelFontSize: 14, dataLabelFontFace: '+mn-lt',
  showTitle: true, title: `Share of requests turned away, bad luck (q = 0.5), ${N.seedsPartA} runs`, titleColor: HEX.lt1, titleFontSize: 14, titleFontFace: '+mn-lt',
  showLegend: false, catAxisLabelColor: HEX.lt2, valAxisLabelColor: HEX.lt2, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: 12, valAxisLabelFontSize: 12,
  valAxisLabelFormatCode: '0%', valAxisMaxVal: 0.6, valAxisMinVal: 0, valGridLine: { color: '2B3550', size: 0.75 }, catGridLine: { style: 'none' },
});
text(s, 'The quick planner never takes more than half the free seats on a road (delta = 2). The best-possible planner has no such rule.', { x: 8.3, y: 1.55, w: 4.4, h: 1.1, fontSize: 14, color: C.background2 });
card(s, 8.3, 2.8, 4.4, 1.75, 'prediction card');
text(s, [{ text: 'Prediction written first', options: { bold: true, color: C.accent4, breakLine: true } }, { text: `Committed ${N.predictionWhen} (${N.predictionHash}), before the first result ${N.firstResultWhen} (${N.firstResultHash}). Threshold: at least ${N.extThreshold} fewer turned away.` }], { x: 8.5, y: 2.95, w: 4.0, h: 1.5, fontSize: 13 });
stat(s, 8.3, 4.75, 2.1, N.extDiffqFive, `measured cut (95% interval ${N.extCIloqFive} to ${N.extCIhiqFive}), ${N.extVerdict}`, C.accent4);
stat(s, 10.6, 4.75, 2.1, pct('extGapDoneqFive'), 'of the gap closed with no spare seat for anyone', C.accent4);
s.addNotes('Second surprise: dropping the rule for everyone works even better, so the deadline did not matter; the rule itself was the cost. Our best guess why (not tested separately): the most urgent requests go first and every seat expires at the end of the round, so saved seats mostly go unused.');

// ---------- 11. Verdict ----------
pres.addSection({ title: 'Verdict' });
s = content('What held up', 'Verdict');
const verdict = [
  ['Held up', 'Splitting turns away fewer requests at every q in our model, and in the simulator when seats are scarce.', C.accent4],
  ['Exception', `With lost messages on the grid, splitting did worse in ${N.pbWorseFourGrid} of ${N.pbRunsFourGrid} runs.`, C.accent3],
  ['Did not hold', "The paper's levels, and its quick planner matching the best-possible one.", C.accent3],
  ['New', "The spare-seat rule, not greedy search alone, explains most of the quick planner's gap in our model.", C.accent1],
];
verdict.forEach(([h, b, col], i) => {
  const x = 0.6 + (i % 2) * 3.15; const y = 1.6 + Math.floor(i / 2) * 2.55;
  card(s, x, y, 2.95, 2.35, `verdict ${i + 1}`);
  text(s, [{ text: h, options: { bold: true, color: col, breakLine: true } }, { text: b }], { x: x + 0.2, y: y + 0.2, w: 2.55, h: 2.0, fontSize: 14 });
});
pic(s, 's9.1', 7.1, 1.6, 5.6, 4.9, 'The whole basin at night with the hero served over its two routes and other split pairs across the towns');
s.addNotes('Three sentences, slowly: splitting helps unless messages get lost; the big numbers did not repeat; a polite rule was holding the quick planner back.');

// ---------- 12. Limits and reproducibility ----------
s = content('Limits, and how to check our work', 'Verdict');
text(s, 'Limits', { x: 0.6, y: 1.55, w: 5.8, h: 0.45, fontSize: 20, bold: true, color: C.accent1 });
['Joins always work, and pairs do not fade inside a round.', 'The simulator results are a qualitative check, not real hardware.', `The results depend on the parameters we chose and the ${N.assumptionCount} assumptions we wrote down.`].forEach((t, i) => {
  badge(s, i + 1, 0.6, 2.15 + i * 1.05);
  text(s, t, { x: 1.3, y: 2.17 + i * 1.05, w: 5.1, h: 0.9 });
});
text(s, 'Reproducibility', { x: 7.0, y: 1.55, w: 5.7, h: 0.45, fontSize: 20, bold: true, color: C.accent2 });
['All code, data and assumptions are public in the repository.', 'Every number in the report, the talk and this deck is generated from results/ by scripts.', `${N.checklistPass} of ${N.checklistTotal} lab requirements pass a machine check (tools/check_tracker.py).`].forEach((t, i) => {
  badge(s, i + 1, 7.0, 2.15 + i * 1.05, C.accent2);
  text(s, t, { x: 7.7, y: 2.17 + i * 1.05, w: 5.0, h: 0.9 });
});
text(s, 'AI use: we used Claude (Anthropic) through Claude Code as a coding and writing assistant, and Codex (OpenAI) for an outside critique of the talk. Every result was checked against tests or hand-worked answers; AI_LOG.md lists what we kept, changed or rejected.', { x: 0.6, y: 5.45, w: 12.1, h: 1.1, fontSize: 13, color: C.background2 });
s.addNotes('These are the three limits the lab asks for.');

// ---------- 13. The live talk ----------
pres.addSection({ title: 'The live talk' });
s = content('The live talk: one request\'s night, in 3D', 'The live talk');
[['s2.1', 'The thread of time with the 1935 paper'], ['s2.3', 'One hundred requests per side on the hologram table'], ['s4.2', 'Two worlds replaying the same night'], ['s1.4', 'A tower joining two pairs']].forEach(([id, alt], i) => {
  pic(s, id, 0.6 + (i % 2) * 3.55, 1.55 + Math.floor(i / 2) * 2.15, 3.4, 1.91, alt);
});
const talk = [
  'A 15-minute interactive talk in the browser: three.js (WebGPU), GSAP, and music generated live from our results with Tone.js.',
  `It follows request ${H.id} through Parts A, B and C, in a night basin built from CC0 and public-domain models.`,
  'Run it: serve the repository folder and open presentation/index.html; presenter view in presenter.html.',
  'Chapter cards rendered with HyperFrames; a backup video sits in presentation/backup/.',
];
talk.forEach((t, i) => text(s, t, { x: 7.9, y: 1.6 + i * 1.12, w: 4.8, h: 1.0, fontSize: 14, bullet: true }));
s.addNotes('This deck is the written summary; the live talk is the main presentation.');

// ---------- 14. Thank you ----------
s = pres.addSlide({ masterName: 'FULL', sectionTitle: 'The live talk' });
pic(s, 's10.1', 0, 0, 13.333, 7.5, "The final frame: the hero's two towns joined by a gold arc over the night basin");
s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 4.7, w: 13.333, h: 2.8, fill: { color: HEX.dk1, transparency: 15 }, line: { color: HEX.dk1, transparency: 100 }, objectName: 'closing scrim' });
text(s, 'Thank you', { x: 0.6, y: 0.5, w: 6, h: 1.1, fontFace: 'Cambria', fontSize: 50 });
text(s, [
  { text: 'Repository: github.com/BryanLim0214/multipath-entanglement-lab', options: { breakLine: true } },
  { text: 'Study checked: S. Halder, D. Matus, G. P. Fettweis, IEEE GLOBECOM 2024. Simulator: QuNetSim.', options: { breakLine: true } },
  { text: '3D models and textures: Kenney, NASA 3D Resources and ambientCG (CC0 / public domain), and our own; credits in presentation/assets/ATTRIBUTION.md.' },
], { x: 0.6, y: 4.95, w: 12.1, h: 1.6, fontSize: 14, color: C.background2, paraSpaceAfter: 6 });
text(s, 'Panhapiseth Lim and Victor Akinmade  ·  University of Texas of the Permian Basin', { x: 0.6, y: 6.7, w: 12.1, h: 0.4, fontSize: 14 });
s.addNotes('Take questions.');

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})();
