/**
 * The room of the v3 talk: a polished-concrete floor that curves up into a deep navy backdrop, one
 * long dark wood bench, three shallow trays, the paper on its easel, three warm lamps, one cool key
 * light, and a dark board on legs for the AI log. Everything here is still; scenes add the motion.
 */
import * as THREE from 'three/webgpu';
import { Fn, vec3, float, mix, smoothstep, mx_noise_float, positionWorld, color } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowMRT } from '../world/stage.js';
import { BENCH, TRAY_Y, TRAYS, PAPER, LOG_STAND } from './layout.js';

export const STUDIO_NAVY = 0x0b1020;

/**
 * A node material for the floor and backdrop: dark concrete that goes navy up the wall.
 * @returns {THREE.MeshStandardNodeMaterial} The material.
 */
function shellMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  const n = Fn(() => mx_noise_float(vec3(positionWorld.x.mul(0.31), positionWorld.z.mul(0.31), 0.5)).mul(0.5).add(0.5))();
  const fine = Fn(() => mx_noise_float(vec3(positionWorld.x.mul(2.3), positionWorld.z.mul(2.3), 1.5)).mul(0.5).add(0.5))();
  const wall = smoothstep(float(0.15), float(6), positionWorld.y);
  const top = smoothstep(float(8), float(34), positionWorld.y);
  const concrete = mix(color(0x182032), color(0x232c40), n.mul(0.6).add(fine.mul(0.25)));
  // The wall is a mid navy near the floor and falls to deep navy high up, so the room has an edge.
  const navy = mix(color(0x2a3a66), color(STUDIO_NAVY), top);
  m.colorNode = mix(concrete, navy, wall);
  // Polished concrete: satin, uneven; the wall is matte.
  m.roughnessNode = mix(float(0.52).add(n.mul(0.2)), float(0.95), wall);
  m.metalnessNode = float(0);
  return m;
}

/**
 * The floor and the cyclorama as one surface: flat floor, a curved cove, then a tall wall.
 * @returns {THREE.BufferGeometry} Geometry.
 */
function shellGeometry() {
  const X = 130; const R = 16; const zBack = -28;
  const profile = []; // [z, y, normal y, normal z]
  for (let z = 70; z > zBack; z -= 14) profile.push([z, 0, 1, 0]);
  for (let k = 0; k <= 14; k++) {
    const a = (k / 14) * Math.PI / 2;
    profile.push([zBack - R * Math.sin(a), R - R * Math.cos(a), Math.cos(a), Math.sin(a)]);
  }
  profile.push([zBack - R, 70, 0, 1]);
  const pos = []; const nor = []; const uvs = []; const idx = [];
  profile.forEach(([z, y, ny, nz]) => {
    pos.push(-X, y, z, X, y, z);
    nor.push(0, ny, nz, 0, ny, nz);
    uvs.push(0, 0, 1, 0);
  });
  for (let i = 0; i + 1 < profile.length; i++) {
    const l0 = i * 2; const r0 = l0 + 1; const l1 = l0 + 2; const r1 = l0 + 3;
    idx.push(l0, r0, l1, r0, r1, l1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

/**
 * Dark wood with a long grain, for the bench.
 * @returns {THREE.MeshStandardNodeMaterial} The material.
 */
function woodMaterial() {
  const m = new THREE.MeshStandardNodeMaterial();
  const grain = Fn(() => mx_noise_float(vec3(positionWorld.x.mul(0.22), positionWorld.z.mul(6.0), positionWorld.y.mul(3.0))).mul(0.5).add(0.5))();
  const coarse = Fn(() => mx_noise_float(vec3(positionWorld.x.mul(0.6), positionWorld.z.mul(1.2), 0.3)).mul(0.5).add(0.5))();
  m.colorNode = mix(color(0x2a1c14), color(0x4a3225), grain.mul(0.55).add(coarse.mul(0.3)));
  m.roughnessNode = float(0.42).add(grain.mul(0.18));
  m.metalnessNode = float(0);
  return m;
}

/** @param {number} hex Color. @param {number} rough Roughness. @param {number} metal Metalness. @returns {THREE.Material} A plain lit material. */
function solid(hex, rough = 0.6, metal = 0) {
  return new THREE.MeshStandardNodeMaterial({ color: hex, roughness: rough, metalness: metal });
}

/**
 * A light source that glows: an emissive material that feeds the bloom.
 * @param {number} hex Color. @param {number} k Brightness multiplier. @param {number} glow Bloom amount.
 * @returns {THREE.Material} The material.
 */
function bulbMaterial(hex, k = 2.2, glow = 1.4) {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = color(hex).mul(k);
  return glowMRT(m, glow);
}

/** @param {number} w Width. @param {number} h Height. @param {number} d Depth. @param {number[]} at Centre. @returns {THREE.BufferGeometry} A box moved into place. */
function boxAt(w, h, d, at) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(at[0], at[1], at[2]);
  return g;
}

/**
 * The bench: a thick top and a base of apron and four legs (merged to two draw calls).
 * @returns {THREE.Group} The bench.
 */
function makeBench() {
  const group = new THREE.Group();
  group.name = 'bench';
  const wood = woodMaterial();
  const top = new THREE.Mesh(new THREE.BoxGeometry(BENCH.w, 0.16, BENCH.d), wood);
  top.position.set(0, BENCH.top - 0.08, 0);
  const parts = [boxAt(BENCH.w - 0.7, 0.4, BENCH.d - 0.7, [0, 0.64, 0])];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(boxAt(0.5, 0.86, 0.5, [sx * (BENCH.w / 2 - 0.55), 0.43, sz * (BENCH.d / 2 - 0.55)]));
  const base = new THREE.Mesh(mergeGeometries(parts), wood);
  group.add(top, base);
  return group;
}

/**
 * One shallow tray: a slate slab with a thin brass rim, sitting on the bench.
 * @param {{x:number, z:number, w:number, d:number}} t Tray rectangle.
 * @returns {THREE.Group} The tray, with its centre at the tray position on the bench top.
 */
function makeTray(t) {
  const group = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, TRAY_Y - BENCH.top, t.d), solid(0x1b2438, 0.5, 0.05));
  slab.position.set(t.x, (TRAY_Y + BENCH.top) / 2, t.z);
  const th = 0.1; const rh = 0.12; const ry = TRAY_Y + rh / 2;
  const rim = new THREE.Mesh(mergeGeometries([
    boxAt(t.w, rh, th, [t.x, ry, t.z - t.d / 2 + th / 2]), boxAt(t.w, rh, th, [t.x, ry, t.z + t.d / 2 - th / 2]),
    boxAt(th, rh, t.d - 2 * th, [t.x - t.w / 2 + th / 2, ry, t.z]), boxAt(th, rh, t.d - 2 * th, [t.x + t.w / 2 - th / 2, ry, t.z]),
  ]), solid(0x9c7d4a, 0.38, 0.55));
  group.add(slab, rim);
  return group;
}

/**
 * A tall floor lamp or a small bench lamp: base, pole, open shade, glowing bulb and a point light.
 * @param {{x:number, y:number, z:number, pole:number, shadeR:number, intensity:number}} o Lamp.
 * @returns {{group: THREE.Group, light: THREE.PointLight}} The lamp.
 */
function makeLamp(o) {
  const group = new THREE.Group();
  group.position.set(o.x, o.y, o.z);
  const metal = solid(0x14161f, 0.45, 0.6);
  const stand = new THREE.Mesh(mergeGeometries([
    new THREE.CylinderGeometry(o.shadeR * 0.7, o.shadeR * 0.75, 0.06, 32).translate(0, 0.03, 0),
    new THREE.CylinderGeometry(0.03, 0.03, o.pole, 12).translate(0, o.pole / 2, 0),
  ]), metal);
  const shadeH = o.shadeR * 1.1;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(o.shadeR * 0.45, o.shadeR, shadeH, 40, 1, true), solid(0x1d1f2b, 0.5, 0.5));
  shade.material.side = THREE.DoubleSide;
  shade.position.y = o.pole + shadeH * 0.35;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(o.shadeR * 0.43, o.shadeR * 0.96, shadeH * 0.98, 40, 1, true), bulbMaterial(0xffb066, 0.9, 0.5));
  inner.material.side = THREE.BackSide;
  inner.position.copy(shade.position);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(o.shadeR * 0.28, 20, 14), bulbMaterial(0xfff0d6, 2.4, 1.5));
  bulb.position.y = o.pole + shadeH * 0.15;
  const light = new THREE.PointLight(0xffc27a, o.intensity, 34, 1.7);
  light.position.copy(bulb.position).add(new THREE.Vector3(0, -0.05, 0));
  group.add(stand, shade, inner, bulb, light);
  return { group, light };
}

/**
 * The paper's title page drawn on a canvas (the same facts as the v2 museum page).
 * @returns {THREE.CanvasTexture} Texture, 640 by 828.
 */
function pageTexture() {
  const W = 640; const H = 828;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#f4efe3'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1d1a16';
  g.font = '600 17px Georgia, serif';
  g.fillText('IEEE GLOBECOM 2024', 50, 58);
  const cape = 'CAPE TOWN'; g.fillText(cape, W - 50 - g.measureText(cape).width, 58);
  g.fillRect(50, 68, W - 100, 2);
  g.font = '700 32px Georgia, serif';
  const lines = []; let line = '';
  for (const w of 'On the Concurrent Multipath Entanglement Distribution in Quantum Networks'.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > W - 110) { lines.push(line); line = w; } else line = t;
  }
  lines.push(line);
  let y = 135;
  for (const l of lines) { g.fillText(l, (W - g.measureText(l).width) / 2, y); y += 41; }
  g.font = '600 18px Georgia, serif'; y += 14;
  const who = 'J. HALDER, E. MATUS AND G. FETTWEIS';
  g.fillText(who, (W - g.measureText(who).width) / 2, y); y += 28;
  g.font = 'italic 16px Georgia, serif';
  const where = 'Technische Universität Dresden, Germany';
  g.fillText(where, (W - g.measureText(where).width) / 2, y); y += 44;
  g.fillStyle = 'rgba(40,36,30,0.55)';
  for (const x0 of [50, 50 + (W - 120) / 2 + 20]) {
    for (let yy = y, k = 0; yy < H - 60; yy += 14, k++) {
      if (k % 9 === 8) continue;
      g.fillRect(x0, yy, (W - 120) / 2 * (k % 9 === 7 ? 0.5 : 0.97), 6);
    }
  }
  const tex = new THREE.CanvasTexture(g.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Scale an object so its largest side has a given length. @param {THREE.Object3D} o Object. @param {number} size Length. */
function fitSize(o, size) {
  const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
  o.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z));
}

/** Lower an object until its lowest point rests at a height. @param {THREE.Object3D} o Object. @param {number} y Height. */
function restOn(o, y) {
  o.updateMatrixWorld(true);
  o.position.y += y - new THREE.Box3().setFromObject(o).min.y;
}

/**
 * Lit materials for a loaded model: keep its colours, make it matte, and let laser emitters glow.
 * @param {THREE.Object3D} root Model root.
 */
export function studioMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material;
    const name = (src.name || '').toLowerCase();
    if (name.includes('laser_emit') || name.includes('beacon')) {
      const m = new THREE.MeshBasicNodeMaterial();
      m.colorNode = color(0xff4a30).mul(1.4);
      o.material = glowMRT(m, 0.9);
      return;
    }
    o.material = new THREE.MeshStandardNodeMaterial({
      color: src.color ? src.color.clone() : new THREE.Color(0xffffff), map: src.map || null,
      vertexColors: !!o.geometry.attributes.color, roughness: Math.max(0.5, src.roughness ?? 0.7), metalness: Math.min(0.5, src.metalness ?? 0),
    });
  });
}

/**
 * A mesh's geometry as plain float attributes in the model's own space (the loader keeps meshopt-quantized integers).
 * @param {THREE.Mesh} mesh Mesh. @returns {THREE.BufferGeometry} Non-indexed geometry with the mesh's world matrix applied.
 */
function bakedGeometry(mesh) {
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const a = src.attributes[name];
    if (!a) continue;
    const arr = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      arr[i * a.itemSize] = a.getX(i);
      arr[i * a.itemSize + 1] = a.getY(i);
      if (a.itemSize > 2) arr[i * a.itemSize + 2] = a.getZ(i);
      if (a.itemSize > 3) arr[i * a.itemSize + 3] = a.getW(i);
    }
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  g.applyMatrix4(mesh.matrixWorld);
  return g;
}

/**
 * Replace all meshes of a model by one mesh per material (fewer draw calls). Leaves the model alone if the geometries do not fit together.
 * @param {THREE.Object3D} root Model root (not yet in the scene).
 */
function mergeByMaterial(root) {
  root.updateMatrixWorld(true);
  const meshes = []; root.traverse((m) => { if (m.isMesh) meshes.push(m); });
  const byMaterial = new Map();
  meshes.forEach((m) => { if (!byMaterial.has(m.material)) byMaterial.set(m.material, []); byMaterial.get(m.material).push(bakedGeometry(m)); });
  const merged = [...byMaterial].map(([mat, gs]) => [mat, mergeGeometries(gs)]);
  if (merged.some(([, g]) => !g)) return;
  meshes.forEach((m) => m.removeFromParent());
  merged.forEach(([mat, g]) => root.add(new THREE.Mesh(g, mat)));
}

/**
 * Clone a named object from a model, give it studio materials, centre it and size it.
 * @param {THREE.Object3D} src Model root. @param {string|null} name Child name, or null for the whole model.
 * @param {number} size Largest side after sizing. @returns {THREE.Group} A holder group.
 */
export function prop(src, name, size, merge = false) {
  const o = (name ? src.getObjectByName(name) : src).clone(true);
  o.position.set(0, 0, 0);
  if (merge) mergeByMaterial(o);
  studioMaterials(o);
  const holder = new THREE.Group();
  holder.add(o);
  fitSize(holder, size);
  const box = new THREE.Box3().setFromObject(holder);
  o.position.sub(box.getCenter(new THREE.Vector3()).divideScalar(holder.scale.x));
  return holder;
}
export { restOn };

/**
 * Give the flat page model texture coordinates: u along x, v along z with the top of the page at -z.
 * @param {THREE.Mesh} mesh The page mesh (lying in the xz plane).
 */
function addPageUv(mesh) {
  const g = mesh.geometry.clone();
  const p = g.attributes.position;
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (let i = 0; i < p.count; i++) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); }
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = (p.getX(i) - x0) / (x1 - x0); uv[2 * i + 1] = (z1 - p.getZ(i)) / (z1 - z0); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.geometry = g;
}

/**
 * The paper on a small wooden easel at the left end of the bench.
 * @param {{gltf: object}} assets Loaded models.
 * @returns {{group: THREE.Group}} The paper piece.
 */
function makePaper(assets) {
  const group = new THREE.Group();
  group.name = 'paper';
  const page = prop(assets.gltf.desk_objects.scene, 'paper', 2.6);
  const tex = pageTexture();
  page.traverse((o) => {
    if (!o.isMesh) return;
    addPageUv(o);
    // The model's own page has no UVs and grey vertex colours for its text lines; the printed title page replaces both.
    Object.assign(o.material, { map: tex, vertexColors: false, roughness: 0.85 });
    o.material.color.set(0xffffff);
    o.material.needsUpdate = true;
  });
  page.rotation.x = 1.05; // leans back, its printed side toward the audience
  page.position.set(PAPER.x, 0, PAPER.z);
  restOn(page, BENCH.top + 0.12);
  const wood = solid(0x5a3f2a, 0.5);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, 1.5), wood);
  foot.position.set(PAPER.x, BENCH.top + 0.035, PAPER.z + 0.05);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.1), wood);
  ledge.position.set(PAPER.x, BENCH.top + 0.1, PAPER.z + 0.62);
  group.add(foot, ledge, page);
  return { group };
}

/**
 * The log stand: a dark board on two legs, where the AI log plate is read.
 * @returns {{group: THREE.Group}} The stand.
 */
function makeLogStand() {
  const group = new THREE.Group();
  group.name = 'log';
  const { x, z, w, h, y } = LOG_STAND;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.12), woodMaterial());
  frame.position.set(x, y, z - 0.08);
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), solid(0x151c2e, 0.8));
  board.position.set(x, y, z);
  const legs = new THREE.Mesh(mergeGeometries([boxAt(0.2, y - h / 2, 0.2, [x - w / 2 + 0.4, (y - h / 2) / 2, z - 0.2]), boxAt(0.2, y - h / 2, 0.2, [x + w / 2 - 0.4, (y - h / 2) / 2, z - 0.2])]), woodMaterial());
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.4), woodMaterial());
  shelf.position.set(x, y - h / 2 - 0.06, z + 0.16);
  group.add(frame, board, legs, shelf);
  return { group };
}

/**
 * Set the lights of the room: a dim cool sky fill, one cool key from the front left, a faint rim.
 * @param {object} ctx Talk context.
 */
function setLights(ctx) {
  const L = ctx.stage.lights;
  L.hemi.color.set(0x8fa6dc); L.hemi.groundColor.set(0x2a2018); L.hemi.intensity = 0.55;
  L.key.color.set(0xd8e6ff); L.key.intensity = 2.1; L.key.position.set(-7, 17, 13);
  L.rim.color.set(0x7c9aff); L.rim.intensity = 0.55; L.rim.position.set(14, 9, -16);
  // One soft shadow map over the bench, on the tiers that have shadows.
  const size = ctx.tier && ctx.tier.shadows;
  if (size) {
    L.key.castShadow = true;
    L.key.shadow.mapSize.set(size, size);
    const c = L.key.shadow.camera;
    c.left = -20; c.right = 20; c.top = 11; c.bottom = -11; c.near = 2; c.far = 60;
    L.key.shadow.bias = -0.0004; L.key.shadow.normalBias = 0.03; L.key.shadow.radius = 3;
  }
}

/**
 * Build the room, bench, trays, paper, lamps and log stand.
 * @param {object} ctx Talk context (scene, stage, tier).
 * @param {{gltf: object}} assets Loaded models.
 * @returns {{trays: Record<string, THREE.Group>, paper: object, log: object, lamps: object[], optical: THREE.Group}} The pieces.
 */
export function buildRoom(ctx, assets) {
  const scene = ctx.scene;
  ctx.stage.ground.visible = false;
  scene.background = new THREE.Color(STUDIO_NAVY);
  scene.fog.color.set(STUDIO_NAVY);
  setLights(ctx);
  const shell = new THREE.Mesh(shellGeometry(), shellMaterial());
  shell.name = 'shell';
  scene.add(shell, makeBench());
  const trays = Object.fromEntries(Object.entries(TRAYS).map(([k, t]) => [k, makeTray(t)]));
  const lamps = [
    makeLamp({ x: -15.5, y: 0, z: -2.2, pole: 3.7, shadeR: 0.62, intensity: 58 }),
    makeLamp({ x: -10.8, y: BENCH.top, z: -3.0, pole: 1.0, shadeR: 0.3, intensity: 7 }),
    makeLamp({ x: 15.2, y: 0, z: -2.6, pole: 3.5, shadeR: 0.6, intensity: 50 }),
  ];
  lamps.forEach((l) => scene.add(l.group));
  // A cool wash behind the bench lights the backdrop, so the bench stands out against it.
  const wash = new THREE.PointLight(0x6f8cff, 90, 50, 1.6);
  wash.position.set(0, 11, -24);
  scene.add(wash);
  // A low warm fill from the audience side, so the bench front never reads as a black band.
  const fill = new THREE.PointLight(0xffd6a8, 26, 34, 1.4);
  fill.position.set(0, 2.0, 12);
  scene.add(fill);
  // The models are optional: without them the studio still runs, just without the paper and the optical table.
  const paper = assets.gltf.desk_objects ? makePaper(assets) : { group: new THREE.Group() };
  const log = makeLogStand();
  const optical = assets.gltf.optical_table ? prop(assets.gltf.optical_table.scene, null, 2.3, true) : new THREE.Group();
  scene.add(paper.group, log.group);
  return { trays, paper, log, lamps, optical };
}

/**
 * Let every lit object cast and receive the key light's soft shadow (the floor only receives).
 * @param {THREE.Scene} scene The scene, after every piece has been added.
 */
export function markShadows(scene) {
  scene.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.isMeshStandardNodeMaterial) return;
    o.receiveShadow = true;
    o.castShadow = o.name !== 'shell';
  });
}
