/**
 * The World: a night basin in the spirit of West Texas. Mesas at the rim, a river between the town
 * rows, nine towns of instanced buildings whose windows are lit by a shader, streetlights in the
 * ground, ranch lights in the countryside, a repeater tower in every town (where pairs are joined)
 * and a quiet night sky with a moon. The towns sit on a 3 by 3 grid, numbered 1 2 3 / 4 5 6 / 7 8 9
 * as in the data; the picture is the paper's model, not a map.
 */
import * as THREE from 'three/webgpu';
import {
  Fn, uniform, float, vec2, vec3, mix, step, smoothstep, floor, fract, abs, max, hash,
  positionWorld, normalWorld, instanceIndex, attribute, uv, sin, dot, normalize, cameraPosition, mx_noise_float,
  texture, normalMap, triplanarTexture, luminance, vec4, exp, length,
} from 'three/tsl';
import { glowMRT, uTime } from './stage.js';
import { rng } from './grid.js';

export const SPACING = 14;
export const TOWN_R = 4.4;
const SIZE = 260;
const SEG = 320;

/** @param {number} id Town id 1..9. @returns {THREE.Vector2} Town center on the ground plane. */
export function townXZ(id) {
  const r = Math.floor((id - 1) / 3); const c = (id - 1) % 3;
  return new THREE.Vector2((c - 1) * SPACING, (r - 1) * SPACING);
}

/**
 * Seeded value noise with smooth interpolation, summed over octaves (fBm).
 * @param {number} seed Seed.
 * @returns {(x:number, z:number, oct?:number) => number} fBm in about [-1, 1].
 */
function makeNoise(seed) {
  const rand = rng(seed);
  const P = new Uint8Array(512); const G = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; G[i] = rand() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[256 + i] = P[i];
  const v = (x, z) => G[P[(P[x & 255] + z) & 255]];
  const s = (t) => t * t * (3 - 2 * t);
  const n2 = (x, z) => {
    const xi = Math.floor(x); const zi = Math.floor(z); const xf = x - xi; const zf = z - zi;
    const a = v(xi, zi); const b = v(xi + 1, zi); const c = v(xi, zi + 1); const d = v(xi + 1, zi + 1);
    const u = s(xf); const w = s(zf);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  return (x, z, oct = 5) => {
    let sum = 0; let amp = 0.5; let f = 1;
    for (let o = 0; o < oct; o++) { sum += amp * n2(x * f, z * f); amp *= 0.5; f *= 2.03; }
    return sum;
  };
}

/** The river: runs between the middle and bottom town rows, then bends away toward the rim. */
const RIVER = new THREE.CatmullRomCurve3([
  [-130, 0, -26], [-70, 0, -4], [-34, 0, 6.6], [-14, 0, 7.4], [0, 0, 6.8], [14, 0, 7.3], [32, 0, 7.0], [64, 0, 16], [130, 0, 36],
].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
const RIVER_PTS = RIVER.getSpacedPoints(500);
const RIVER_W = 1.25;

/** @param {number} x X. @param {number} z Z. @returns {number} Distance to the river centerline. */
function riverDist(x, z) {
  let best = Infinity;
  for (const p of RIVER_PTS) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; }
  return Math.sqrt(best);
}

/**
 * Terrain height (CPU, used for building the mesh and for placing roads and props).
 * @param {Function} noise fBm.
 * @param {number} x X. @param {number} z Z.
 * @returns {number} Height.
 */
function heightAt(noise, x, z) {
  const r = Math.hypot(x, z);
  let h = noise(x * 0.022, z * 0.022, 4) * 1.2;
  const rim = THREE.MathUtils.smoothstep(r, 40, 66);
  const mesaField = noise(x * 0.017 + 40, z * 0.017 - 13, 3);
  const mesa = THREE.MathUtils.smoothstep(mesaField, 0.0, 0.07) * rim;
  h += mesa * (7.5 + noise(x * 0.05, z * 0.05, 2) * 1.5);
  h += rim * 2.0 * (noise(x * 0.06, z * 0.06, 3) + 0.45);
  for (let id = 1; id <= 9; id++) {
    const t = townXZ(id);
    const k = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - t.x, z - t.y), TOWN_R + 0.4, TOWN_R + 4.5);
    h = h * (1 - k) + 0.05 * k;
  }
  const rd = riverDist(x, z);
  const bed = 1 - THREE.MathUtils.smoothstep(rd, RIVER_W * 0.7, RIVER_W * 2.6);
  h = h * (1 - bed) - 0.5 * bed;
  return h;
}

/**
 * A lattice radio tower as one merged geometry: four tapering legs, X-bracing and horizontal
 * rings per section, a platform near the top, a small dish and an antenna mast.
 * @param {number} h Height of the lattice (the mast adds a little on top).
 * @returns {THREE.BufferGeometry} Merged geometry with the base at y = 0.
 */
function latticeTowerGeometry(h) {
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);
  /** Add a strut between two points. */
  const strut = (a, b, r) => {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, 5, 1, true);
    const q = new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), q, new THREE.Vector3(1, 1, 1)));
    parts.push(g);
  };
  const w0 = 0.62; const w1 = 0.09; const S = 7;
  const half = (y) => w0 + (w1 - w0) * (y / h);
  const corner = (y, k) => { const w = half(y); const a = (k * Math.PI) / 2; return new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w); };
  for (let k = 0; k < 4; k++) strut(corner(0, k), corner(h, k), 0.04);
  for (let i = 0; i < S; i++) {
    const y0 = (i / S) * h; const y1 = ((i + 1) / S) * h;
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      strut(corner(y0, k), corner(y1, n), 0.016);
      strut(corner(y0, n), corner(y1, k), 0.016);
      strut(corner(y1, k), corner(y1, n), 0.018);
    }
  }
  // Platform ring and a small dish facing outward.
  const py = h * 0.82;
  const ring = new THREE.TorusGeometry(half(py) + 0.18, 0.025, 5, 20);
  ring.rotateX(Math.PI / 2); ring.translate(0, py, 0);
  parts.push(ring);
  const dish = new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.32);
  dish.rotateZ(Math.PI / 2); dish.translate(half(py) + 0.12, py - 0.35, 0);
  parts.push(dish);
  strut(new THREE.Vector3(0, h - 0.05, 0), new THREE.Vector3(0, h + 0.55, 0), 0.025);
  // Merge into one non-indexed geometry (one draw call per tower).
  let count = 0;
  const flat = parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; count += n.attributes.position.count; return n; });
  const posArr = new Float32Array(count * 3); const nrmArr = new Float32Array(count * 3);
  let o = 0;
  for (const g of flat) {
    g.computeVertexNormals();
    posArr.set(g.attributes.position.array, o * 3);
    nrmArr.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
  return out;
}

/**
 * Build the basin.
 * @param {object} ctx Talk context.
 * @returns {object} Basin API.
 */
export function createBasin(ctx) {
  const group = new THREE.Group();
  group.name = 'basin';
  const noise = makeNoise(1935);
  const H = (x, z) => heightAt(noise, x, z);
  const rand = rng(23);

  // ---------- Terrain ----------
  const seg = ctx.tier && ctx.tier.name === 'low' ? Math.round(SEG * 0.55) : SEG;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const glow = new Float32Array(pos.count);
  const town = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const z = pos.getZ(i);
    pos.setY(i, H(x, z));
    let g = 0; let tm = 0;
    for (let id = 1; id <= 9; id++) {
      const t = townXZ(id); const d = Math.hypot(x - t.x, z - t.y);
      g += Math.exp(-((d / 7.5) ** 2));
      tm = Math.max(tm, 1 - THREE.MathUtils.smoothstep(d, TOWN_R - 0.6, TOWN_R + 0.3));
    }
    glow[i] = Math.min(1, g);
    town[i] = tm;
  }
  geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
  geo.setAttribute('aTown', new THREE.BufferAttribute(town, 1));
  geo.computeVertexNormals();
  const tmat = new THREE.MeshStandardNodeMaterial({ roughness: 0.97, metalness: 0 });
  const T = ctx.assets && ctx.assets.tex && ctx.assets.tex.ground ? ctx.assets.tex : null;
  // About four world units per ground tile (the plane's uv spans the whole terrain).
  const GROUND_UV = uv().mul(SIZE / 4.2);
  const aGlow = attribute('aGlow', 'float');
  const aTown = attribute('aTown', 'float');
  tmat.colorNode = Fn(() => {
    const p = positionWorld;
    const slope = float(1).sub(normalWorld.y);
    const broad = mx_noise_float(p.xz.mul(0.045)).mul(0.5).add(0.5);
    const fine = mx_noise_float(p.xz.mul(0.6)).mul(0.5).add(0.5);
    const desert = mix(vec3(0.075, 0.08, 0.1), vec3(0.11, 0.105, 0.11), broad);
    const scrub = vec3(0.06, 0.07, 0.065);
    const rock = mix(vec3(0.13, 0.08, 0.065), vec3(0.17, 0.11, 0.085), fine);
    const ground = mix(desert, scrub, smoothstep(0.55, 0.8, fine).mul(0.6));
    const isRock = max(smoothstep(0.22, 0.5, slope), smoothstep(3.0, 6.0, p.y));
    const town = mix(ground, vec3(0.09, 0.09, 0.1), aTown);
    if (!T) return mix(town, rock, isRock).mul(fine.mul(0.25).add(0.85));
    // PBR detail (ambientCG CC0): ground grain from the desert set, layered strata on rock from
    // the cliff set projected three ways; both keep our night palette and only add contrast.
    const gl = luminance(texture(T.ground.color, GROUND_UV).rgb);
    const rl = luminance(triplanarTexture(texture(T.rock.color), null, null, float(0.11)).rgb);
    const groundD = town.mul(gl.mul(1.5).add(0.45));
    const rockD = rock.mul(rl.mul(1.7).add(0.35));
    return mix(groundD, rockD, isRock).mul(fine.mul(0.2).add(0.9));
  })();
  if (T) {
    tmat.normalNode = normalMap(texture(T.ground.normal, GROUND_UV), vec2(0.85, 0.85));
    tmat.roughnessNode = texture(T.ground.roughness, GROUND_UV).r.mul(0.25).add(0.75);
  }
  // Streetlights: amber dots along a block grid inside towns, plus the warm spill around towns.
  tmat.emissiveNode = Fn(() => {
    const p = positionWorld.xz.add(1000.0);
    const cell = p.div(2.25);
    const g = fract(cell);
    const onX = smoothstep(0.035, 0.0, abs(g.x.sub(0.5)));
    const onZ = smoothstep(0.035, 0.0, abs(g.y.sub(0.5)));
    const dotsX = smoothstep(0.08, 0.0, abs(fract(p.y.div(0.55)).sub(0.5)));
    const dotsZ = smoothstep(0.08, 0.0, abs(fract(p.x.div(0.55)).sub(0.5)));
    const lamps = max(onX.mul(dotsX), onZ.mul(dotsZ)).mul(aTown);
    const sodium = vec3(1.0, 0.58, 0.24);
    return sodium.mul(lamps.mul(2.2)).add(vec3(0.42, 0.3, 0.22).mul(aGlow.mul(aGlow).mul(0.035)));
  })();
  glowMRT(tmat, aTown.mul(0.5));
  const terrain = new THREE.Mesh(geo, tmat);
  terrain.name = 'terrain';
  terrain.receiveShadow = true;
  group.add(terrain);

  // ---------- River ----------
  const rgeo = new THREE.BufferGeometry();
  const rv = []; const ruv = []; const ridx = [];
  const N = RIVER_PTS.length;
  for (let i = 0; i < N; i++) {
    const p = RIVER_PTS[i];
    const t = RIVER.getTangentAt(i / (N - 1));
    const side = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const w = RIVER_W * (1 + Math.sin(i * 0.05) * 0.18);
    for (const s of [-1, 1]) { const q = p.clone().addScaledVector(side, s * w); rv.push(q.x, -0.3, q.z); ruv.push(i / 14, s * 0.5 + 0.5); }
    if (i < N - 1) { const a = i * 2; ridx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  rgeo.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
  rgeo.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  rgeo.setIndex(ridx);
  rgeo.computeVertexNormals();
  const wmat = new THREE.MeshStandardNodeMaterial({ roughness: 0.12, metalness: 0.3, color: 0x081022 });
  wmat.emissiveNode = Fn(() => {
    const u = uv();
    const w = positionWorld.xz;
    const flow = mx_noise_float(vec2(w.x.mul(0.9).sub(uTime.mul(0.35)), w.y.mul(2.2)));
    const glints = smoothstep(0.62, 0.9, flow).mul(smoothstep(0.0, 0.3, u.y)).mul(smoothstep(1.0, 0.7, u.y));
    const v = normalize(cameraPosition.sub(positionWorld));
    const fres = float(1).sub(max(dot(v, vec3(0, 1, 0)), 0)).pow(4);
    return vec3(0.55, 0.65, 0.95).mul(glints.mul(0.5)).add(vec3(0.12, 0.16, 0.3).mul(fres));
  })();
  glowMRT(wmat, float(0.25));
  const river = new THREE.Mesh(rgeo, wmat);
  river.name = 'river';
  group.add(river);

  // ---------- Sky: navy gradient, a faint Milky Way with dust lanes, stars that twinkle, a moon
  // with a halo, and thin clouds the moon lights from behind ----------
  const MOON = new THREE.Vector3(-170, 140, -320);
  const moonDir = vec3(...MOON.clone().normalize().toArray());
  const bandN = vec3(...new THREE.Vector3(0.42, 0.5, -0.76).normalize().toArray());
  const smat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  smat.colorNode = Fn(() => {
    const d = normalize(positionWorld);
    const hgt = d.y.max(0);
    const zenith = vec3(0.012, 0.02, 0.05);
    const horizon = vec3(0.05, 0.065, 0.13);
    const warm = vec3(0.17, 0.09, 0.06).mul(smoothstep(0.16, 0.0, hgt)).mul(smoothstep(-0.2, 0.8, d.x));
    const base = mix(horizon, zenith, smoothstep(0.0, 0.5, hgt)).add(warm);
    const up = smoothstep(0.04, 0.3, hgt);
    // The Milky Way: a soft band along a great circle, broken up by darker dust lanes.
    const across = dot(d, bandN);
    const band = exp(across.div(0.2).pow(2).negate());
    const glowN = mx_noise_float(d.mul(5.0)).mul(0.5).add(0.5);
    const lanes = smoothstep(0.35, 0.65, mx_noise_float(d.mul(11.0).add(3.0)).mul(0.5).add(0.5));
    const milky = vec3(0.6, 0.64, 0.8).mul(band.mul(glowN).mul(float(1).sub(lanes.mul(0.7))).mul(0.055)).mul(up);
    // Stars: a dense dim layer and a sparse bright layer, each twinkling at its own pace.
    const cell = floor(d.mul(260.0).add(1000.0));
    const sh = hash(cell.x.add(cell.y.mul(311)).add(cell.z.mul(97213)));
    const tw = sin(uTime.mul(2.3).add(sh.mul(60.0))).mul(0.25).add(0.75);
    const dim = step(0.9965, sh).mul(hash(sh.mul(9973)).mul(0.45).add(0.12)).mul(tw);
    const cell2 = floor(d.mul(120.0).add(500.0));
    const sh2 = hash(cell2.x.add(cell2.y.mul(173)).add(cell2.z.mul(51151)));
    const bright = step(0.9986, sh2).mul(sin(uTime.mul(1.4).add(sh2.mul(40.0))).mul(0.2).add(0.8)).mul(0.9);
    const starTint = mix(vec3(1.0, 0.86, 0.72), vec3(0.75, 0.85, 1.0), hash(sh2.mul(77.0)));
    const stars = vec3(dim).add(starTint.mul(bright)).add(vec3(dim).mul(band).mul(0.6)).mul(up);
    // The moon's halo.
    const m = max(dot(d, moonDir), 0);
    const halo = vec3(0.55, 0.62, 0.82).mul(m.pow(90).mul(0.35).add(m.pow(10).mul(0.06)));
    // Thin clouds, drifting slowly, brighter where the moon lights them.
    const cuv = d.xz.div(d.y.add(0.18)).mul(1.4);
    const cn = mx_noise_float(vec3(cuv.x.add(uTime.mul(0.006)), cuv.y, uTime.mul(0.002))).mul(0.5).add(0.5)
      .add(mx_noise_float(vec3(cuv.mul(3.1), 1.7)).mul(0.25));
    const cloud = smoothstep(0.58, 0.85, cn).mul(smoothstep(0.03, 0.25, hgt)).mul(0.55);
    const cloudCol = mix(vec3(0.035, 0.045, 0.08), vec3(0.2, 0.23, 0.32), m.pow(6).add(0.12));
    const clear = base.add(milky).add(stars).add(halo);
    return mix(clear, cloudCol.add(halo.mul(0.6)), cloud);
  })();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(460, 64, 32), smat);
  sky.name = 'sky';
  sky.renderOrder = -10;
  group.add(sky);
  // The moon: a soft disc with darker seas and a little limb darkening.
  const moonMat = new THREE.MeshBasicNodeMaterial({ fog: false });
  moonMat.colorNode = Fn(() => {
    const q = uv().sub(0.5).mul(2);
    const r = length(q);
    const seas = smoothstep(0.45, 0.7, mx_noise_float(vec3(q.mul(2.2), 4.0)).mul(0.5).add(0.5));
    const craters = mx_noise_float(vec3(q.mul(9.0), 1.0)).mul(0.06);
    const limb = smoothstep(1.05, 0.2, r).mul(0.25).add(0.75);
    return vec3(0.92, 0.94, 1.0).mul(float(1).sub(seas.mul(0.22)).add(craters)).mul(limb);
  })();
  glowMRT(moonMat, 0.55);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(6, 64), moonMat);
  moon.position.copy(MOON);
  moon.lookAt(0, 0, 0);
  group.add(moon);

  // ---------- Towns: dense blocks, a tall downtown, houses at the edge ----------
  const placed = [];
  for (let id = 1; id <= 9; id++) {
    const c = townXZ(id);
    const step0 = 0.62;
    for (let gx = -8; gx <= 8; gx++) {
      for (let gz = -8; gz <= 8; gz++) {
        const bx = c.x + gx * step0; const bz = c.y + gz * step0;
        // Streets every fourth cell (aligned with the streetlight grid, period 2.25 around the center).
        const sx = Math.abs(((bx + 1000) / 2.25) % 1 - 0.5); const sz = Math.abs(((bz + 1000) / 2.25) % 1 - 0.5);
        if (sx < 0.13 || sz < 0.13) continue;
        // The highways run along each town's centre lines to its tower: keep those corridors clear.
        if (Math.abs(bx - c.x) < 0.55 || Math.abs(bz - c.y) < 0.55) continue;
        const d = Math.hypot(bx - c.x, bz - c.y);
        if (d > TOWN_R - 0.2 || d < 1.0) continue;
        const edge = d / TOWN_R;
        if (rand() < 0.08 + edge * 0.35) continue;
        const down = Math.max(0, 1 - edge * 1.35);
        const tall = down * down * (1.6 + rand() * 2.8);
        const hgt = 0.22 + rand() * 0.25 + tall;
        const w = step0 * (0.62 + rand() * 0.3); const dd = step0 * (0.62 + rand() * 0.3);
        placed.push({ x: bx, z: bz, w, d: dd, h: hgt, down });
        if (tall > 1.4 && rand() < 0.6) placed.push({ x: bx + (rand() - 0.5) * 0.1, z: bz + (rand() - 0.5) * 0.1, w: w * 0.45, d: dd * 0.45, h: hgt + 0.25 + rand() * 0.3, down, cap: true });
      }
    }
  }
  const bgeo = new THREE.BoxGeometry(1, 1, 1);
  bgeo.translate(0, 0.5, 0);
  const bmat = new THREE.MeshStandardNodeMaterial({ color: 0x161b27, roughness: 0.8, metalness: 0.1 });
  bmat.emissiveNode = Fn(() => {
    const p = positionWorld;
    const n = normalWorld.abs();
    const u = mix(p.x, p.z, step(n.z, n.x));
    const c = vec2(u.div(0.075), p.y.div(0.1)).add(1000.0);
    const id = floor(c);
    const f = fract(c);
    const pane = step(0.2, f.x).mul(step(f.x, 0.8)).mul(step(0.25, f.y)).mul(step(f.y, 0.78));
    const seed = id.x.mul(73).add(id.y.mul(9277)).add(float(instanceIndex).mul(31));
    const lit = step(0.74, hash(seed));
    const tint = mix(vec3(1.0, 0.62, 0.3), vec3(0.8, 0.88, 1.0), step(0.55, hash(seed.add(7))));
    const walls = step(n.y, 0.5);
    const groundFloor = smoothstep(0.04, 0.1, p.y);
    // A faint facade lift so dark buildings still read as shapes against the dark ground.
    const facade = vec3(0.03, 0.035, 0.05).mul(walls);
    return tint.mul(pane).mul(lit).mul(walls).mul(groundFloor).mul(1.7).add(facade);
  })();
  glowMRT(bmat, float(0.5));
  const buildings = new THREE.InstancedMesh(bgeo, bmat, placed.length);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3(); const tr = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  placed.forEach((b, i) => {
    tr.set(b.x, H(b.x, b.z) - 0.02, b.z); sc.set(b.w, b.h, b.d);
    q.setFromAxisAngle(yAxis, (rand() - 0.5) * 0.05);
    m4.compose(tr, q, sc); buildings.setMatrixAt(i, m4);
  });
  buildings.name = 'buildings';
  buildings.castShadow = true;
  buildings.receiveShadow = true;
  group.add(buildings);

  // ---------- Ranch lights: sparse warm points in the countryside ----------
  const ranch = [];
  while (ranch.length < 420 * 3) {
    const x = (rand() - 0.5) * 150; const z = (rand() - 0.5) * 150;
    let near = false;
    for (let id = 1; id <= 9 && !near; id++) { const t = townXZ(id); if (Math.hypot(x - t.x, z - t.y) < TOWN_R + 1.5) near = true; }
    if (near || riverDist(x, z) < 3 || Math.hypot(x, z) > 62) continue;
    ranch.push(x, H(x, z) + 0.08, z);
  }
  const rgeo2 = new THREE.BufferGeometry();
  rgeo2.setAttribute('position', new THREE.Float32BufferAttribute(ranch, 3));
  const rmat = new THREE.PointsNodeMaterial({ color: 0xffb066, size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false });
  glowMRT(rmat, 0.6);
  const ranchLights = new THREE.Points(rgeo2, rmat);
  ranchLights.name = 'ranch';
  group.add(ranchLights);

  // ---------- Repeater towers: steel lattice, X-bracing, a platform, a dish and a mast ----------
  const towerH = 6.4;
  const towers = new THREE.Group();
  towers.name = 'towers';
  const beamMat = new THREE.MeshStandardNodeMaterial({ color: 0x6c7690, roughness: 0.42, metalness: 0.75 });
  // A faint cool rim keeps the thin steel readable against the night ground.
  beamMat.emissiveNode = Fn(() => {
    const v = normalize(cameraPosition.sub(positionWorld));
    const rim = float(1).sub(max(dot(v, normalWorld), 0)).pow(3);
    return vec3(0.12, 0.16, 0.26).mul(rim);
  })();
  const tgeo = latticeTowerGeometry(towerH);
  const beacons = [];
  for (let id = 1; id <= 9; id++) {
    const c = townXZ(id);
    const t = new THREE.Mesh(tgeo, beamMat);
    t.position.set(c.x, 0.02, c.y);
    t.rotation.y = Math.PI / 4 + id * 0.37;
    t.castShadow = true;
    towers.add(t);
    const bm = new THREE.MeshBasicNodeMaterial();
    const bu = { emit: uniform(0.6), join: uniform(0) };
    bm.colorNode = mix(vec3(1, 0.2, 0.16), vec3(1.0, 0.82, 0.45), bu.join).mul(bu.emit.add(0.2));
    glowMRT(bm, bu.emit.add(bu.join));
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), bm);
    beacon.position.set(c.x, towerH + 0.62, c.y);
    towers.add(beacon);
    beacons.push({ mesh: beacon, u: bu });
  }
  group.add(towers);

  // Moonlight and sky light for the night world (the stage's warm studio lights are dimmed).
  const moonLight = new THREE.DirectionalLight(0xb4c2ff, 1.7);
  moonLight.position.set(-60, 60, -110);
  const shadowSize = ctx.tier && ctx.tier.shadows;
  if (shadowSize) {
    // One shadow map over the whole basin: long moon shadows from towers, turbines and houses.
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(shadowSize, shadowSize);
    const sc = moonLight.shadow.camera;
    sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 320;
    moonLight.shadow.bias = -0.0004;
    moonLight.shadow.normalBias = 0.03;
    moonLight.shadow.radius = 3;
    moonLight.target.position.set(0, 0, 6);
    group.add(moonLight.target);
  }
  const skyLight = new THREE.HemisphereLight(0x6a80c0, 0x10131e, 0.95);
  group.add(moonLight, skyLight);

  group.visible = false;
  ctx.scene.add(group);

  // Aircraft-warning beacons blink slowly; they turn gold and flare when a join happens there.
  ctx.stage.onTick((dt, t) => {
    if (!group.visible) return;
    beacons.forEach((b, i) => {
      b.u.emit.value = 0.2 + 0.55 * Math.max(0, Math.sin(t * 1.3 + i * 0.7)) ** 10;
      b.u.join.value = Math.max(0, b.u.join.value - dt * 0.8);
    });
  });

  return {
    group, terrain, buildings, towers, river, sky, beacons, towerH, moonLight, skyLight,
    /** Building footprints (centre, half sizes, height) for the scene audit. */
    buildingBoxes: placed.map((b) => ({ x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2, h: b.h })),
    /** River centre line and half width, for the scene audit. */
    riverPath: { pts: RIVER_PTS, halfWidth: RIVER_W * 1.18 },
    /** @param {number} id Town. @returns {THREE.Vector3} Ground center of the town. */
    townPos(id) { const c = townXZ(id); return new THREE.Vector3(c.x, H(c.x, c.y), c.y); },
    /** @param {number} id Town. @returns {THREE.Vector3} Top of the town's repeater tower. */
    towerTop(id) { const c = townXZ(id); return new THREE.Vector3(c.x, towerH + 0.1, c.y); },
    /** @param {number} x X. @param {number} z Z. @returns {number} Ground height. */
    heightAt: H,
    /**
     * A road between two towns that follows the ground, from tower to tower.
     * @param {number} a Town. @param {number} b Town.
     * @returns {THREE.CatmullRomCurve3} Curve slightly above the ground.
     */
    roadCurve(a, b) {
      const A = townXZ(a); const B = townXZ(b);
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28; const x = A.x + (B.x - A.x) * t; const z = A.y + (B.y - A.y) * t;
        pts.push(new THREE.Vector3(x, Math.max(H(x, z), -0.1) + 0.14, z));
      }
      return new THREE.CatmullRomCurve3(pts);
    },
    /** A join happens in a town: its beacon turns gold and flares. @param {number} id Town. */
    join(id) { beacons[id - 1].u.join.value = 1.6; },
  };
}
