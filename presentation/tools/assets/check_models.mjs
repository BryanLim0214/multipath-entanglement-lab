// Read every shipped model back and check it against its budget.
//
// Usage: node check_models.mjs <assets_dir> <node_modules_dir>
//
// Loads each presentation/assets/models/*.glb with @gltf-transform/core (meshopt decoder
// included), prints its size, triangle count, node names, animation clips and materials,
// and exits non-zero if a model is over its triangle budget, a required node or clip is
// missing, a named node lost its pivot or unit scale, or the folder totals go over 15 MB
// (models) or 6 MB (textures). Ends with the sha256 of every shipped file, in the form
// ATTRIBUTION.md lists them.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [assetsDir, nodeModules] = process.argv.slice(2);
if (!nodeModules) {
  console.error('usage: node check_models.mjs <assets_dir> <node_modules_dir>');
  process.exit(2);
}
const req = createRequire(path.join(path.resolve(nodeModules), '..', 'noop.js'));
const load = async (name) => import(pathToFileURL(req.resolve(name)).href);
const { NodeIO } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { MeshoptDecoder } = await load('meshoptimizer');
await MeshoptDecoder.ready;

const BUDGET = {
  'tower.glb': { tris: 3000, nodes: ['tower', 'beacon'] },
  'pumpjack.glb': { tris: 4000, nodes: ['base', 'samson_post', 'beam', 'horse_head', 'counterweight', 'pitman', 'rod'] },
  'wind_turbine.glb': { tris: 3000, nodes: ['tower', 'rotor', 'beacon'] },
  'water_tower.glb': { tris: 2000, nodes: ['water_tower'] },
  'buildings.glb': { tris: 12000, nodes: ['b0', 'b1', 'b2', 'b3', 'b4', 'b5'] },
  'person_a.glb': { tris: 5000, nodes: ['person_a'], clips: ['idle', 'wave'] },
  'person_b.glb': { tris: 5000, nodes: ['person_b'], clips: ['idle', 'wave'] },
  'satellite.glb': { tris: 8000, nodes: ['satellite'] },
  'paper_plane.glb': { tris: 200, nodes: ['paper_plane'] },
  'optical_table.glb': { tris: 4000, nodes: ['table', 'laser', 'crystal', 'mirror_a', 'mirror_b', 'detector_a', 'detector_b'] },
  'desk_objects.glb': { tris: 4000, nodes: ['paper', 'chalkboard', 'medal'] },
};

// pivots the app animates or places by, in glTF space (Y up, metres-ish), parent-relative
const PIVOTS = {
  'tower.glb': { beacon: [0, 5.95, 0] },
  'wind_turbine.glb': { rotor: [0, 8.0, 0.34], beacon: [0, 8.26, -0.67] },
  'pumpjack.glb': {
    beam: [0, 1.04, 0], horse_head: [0.7, 0.08, 0], counterweight: [-0.63, 0.42, 0],
    pitman: [-0.85, 1.01, 0], rod: [1.05, 1.04, 0],
  },
  'buildings.glb': Object.fromEntries(['b0', 'b1', 'b2', 'b3', 'b4', 'b5'].map((b) => [b, [0, 0, 0]])),
  'water_tower.glb': { water_tower: [0, 0, 0] },
  'satellite.glb': { satellite: [0, 0, 0] },
  'desk_objects.glb': { paper: [0, 0, 0], chalkboard: [0, 0, 0], medal: [0, 0, 0] },
};

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const modelsDir = path.join(assetsDir, 'models');
let failures = 0;
let total = 0;
const fail = (msg) => { failures++; console.log('  FAIL', msg); };

for (const file of fs.readdirSync(modelsDir).filter((f) => f.endsWith('.glb')).sort()) {
  const full = path.join(modelsDir, file);
  const size = fs.statSync(full).size;
  total += size;
  const doc = await io.read(full);
  const root = doc.getRoot();
  let tris = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      const count = idx ? idx.getCount() : prim.getAttribute('POSITION').getCount();
      if (prim.getMode() === 4) tris += count / 3;
    }
  }
  const nodes = root.listNodes().map((n) => n.getName());
  const clips = root.listAnimations().map((a) => a.getName());
  const mats = root.listMaterials().map((m) => m.getName());
  const exts = root.listExtensionsUsed().map((e) => e.extensionName);
  console.log(`${file}: ${(size / 1024).toFixed(1)} KB, ${tris} tris`);
  console.log(`  nodes: ${nodes.filter((n) => !n.endsWith('_mesh')).join(', ')}`);
  if (clips.length) console.log(`  clips: ${clips.join(', ')}`);
  console.log(`  materials: ${mats.join(', ')}; extensions: ${exts.join(', ')}`);
  const want = BUDGET[file];
  if (!want) { fail(`${file} has no budget entry`); continue; }
  if (tris > want.tris) fail(`${file} has ${tris} tris, budget ${want.tris}`);
  for (const n of want.nodes) if (!nodes.includes(n)) fail(`${file} is missing node ${n}`);
  for (const c of want.clips || []) if (!clips.includes(c)) fail(`${file} is missing clip ${c}`);
  // named nodes must keep unit scale and their pivot; only *_mesh children and skin joints
  // may carry the transforms that quantization adds
  const joints = new Set(root.listSkins().flatMap((sk) => sk.listJoints()));
  for (const node of root.listNodes()) {
    const name = node.getName();
    if (name.endsWith('_mesh') || joints.has(node) || node.getSkin()) continue;
    if (!name) { fail(`${file} has an unnamed node`); continue; }
    if (node.getScale().some((v) => Math.abs(v - 1) > 1e-6)) fail(`${file}: ${name} is scaled ${node.getScale()}`);
    const pivot = (PIVOTS[file] || {})[name];
    if (pivot && node.getTranslation().some((v, i) => Math.abs(v - pivot[i]) > 1e-4)) {
      fail(`${file}: ${name} pivot ${node.getTranslation()} expected ${pivot}`);
    }
  }
}
for (const f of Object.keys(BUDGET)) if (!fs.existsSync(path.join(modelsDir, f))) fail(`missing ${f}`);

let tex = 0;
const shipped = fs.readdirSync(modelsDir).filter((f) => f.endsWith('.glb')).sort().map((f) => `models/${f}`);
const texDir = path.join(assetsDir, 'textures');
if (fs.existsSync(texDir)) {
  for (const set of fs.readdirSync(texDir).sort()) {
    for (const f of fs.readdirSync(path.join(texDir, set)).sort()) {
      tex += fs.statSync(path.join(texDir, set, f)).size;
      shipped.push(`textures/${set}/${f}`);
    }
  }
}
console.log(`models total ${(total / 1048576).toFixed(2)} MB, textures total ${(tex / 1048576).toFixed(2)} MB`);
if (total > 15 * 1048576) fail('models over 15 MB');
if (tex > 6 * 1048576) fail('textures over 6 MB');
console.log('sha256:');
for (const rel of shipped) {
  console.log(`  ${createHash('sha256').update(fs.readFileSync(path.join(assetsDir, rel))).digest('hex')}  ${rel}`);
}
process.exit(failures ? 1 : 0);
