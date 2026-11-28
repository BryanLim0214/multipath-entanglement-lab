/**
 * The World: a night basin in the spirit of West Texas. Mesas at the rim, a river between the town
 * rows, nine towns of instanced buildings whose windows are lit by a shader, streetlights in the
 * ground, ranch lights in the countryside, a repeater tower in every town (where pairs are joined)
 * and a quiet night sky with a moon. The towns sit on a 3 by 3 grid, numbered 1 2 3 / 4 5 6 / 7 8 9
 * as in the data; the picture is the paper's model, not a map.
 */
import * as THREE from 'three/webgpu';
import {
  Fn, uniform, float, vec2, vec3, mix, step, smoothstep, floor, fract, abs, max, min, hash,
  positionWorld, positionLocal, normalWorld, instanceIndex, attribute, uv, sin, dot, normalize, cameraPosition, mx_noise_float,
  texture, normalMap, triplanarTexture, luminance, exp, length, reflect, clamp,
} from 'three/tsl';
import { glowMRT, uTime } from './stage.js';
import { rng } from './grid.js';

/** Where the sun is setting (low in the west, to the left of most shots, so it rakes across the
 * land and throws long shadows to the right) and where the full moon rises in the east. The sun direction drives the sky glow, the key light and the fog colour. */
export const SUN_DIR = new THREE.Vector3(-0.82, 0.25, 0.5).normalize();
const SUN_GLOW = new THREE.Vector3(-0.82, 0.015, 0.5).normalize();
const MOON = new THREE.Vector3(170, 66, -360);

/**
 * The dusk sky's colour in a direction: an orange-gold glow where the sun went down, a lavender
 * and rose horizon elsewhere, the earth's blue shadow low on the opposite side, deepening to
 * indigo overhead. Shared by the sky dome, the river's reflection and the fog.
 */
/** Storm amount, 0 (clear dusk) to 1 (a dark storm): the luck dial's weather. */
export const uStorm = uniform(0);

export const skyAt = Fn(([d]) => {
  const sun = vec3(...SUN_GLOW.toArray());
  const h = d.y.max(0);
  const toward = dot(d, sun);
  const s = toward.mul(0.5).add(0.5);
  const horizonCool = vec3(0.46, 0.24, 0.36);
  const horizonWarm = vec3(0.95, 0.3, 0.07);
  const horizon = mix(horizonCool, horizonWarm, s.pow(3.2));
  const upper = mix(vec3(0.07, 0.11, 0.3), vec3(0.22, 0.16, 0.36), s.pow(4));
  const zenith = vec3(0.018, 0.035, 0.11);
  const lowBand = mix(horizon, upper, smoothstep(0.0, 0.22, h));
  const col = mix(lowBand, zenith, smoothstep(0.28, 0.9, h));
  const sd = max(toward, 0);
  const glow = vec3(1.0, 0.5, 0.18).mul(sd.pow(18).mul(0.55)).add(vec3(1.0, 0.75, 0.42).mul(sd.pow(120).mul(1.1)));
  const opp = max(toward.negate(), 0);
  const earthShadow = opp.pow(1.2).mul(smoothstep(0.08, 0.0, h)).mul(0.55);
  const clear = mix(col.add(glow.mul(smoothstep(0.3, 0.0, h))), vec3(0.13, 0.14, 0.3), earthShadow);
  // A storm greys the sky out and darkens it, keeping a little of the dusk underneath.
  return mix(clear, vec3(0.08, 0.09, 0.12).add(clear.mul(0.12)), uStorm.mul(0.88));
});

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
  const wet = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const z = pos.getZ(i);
    pos.setY(i, H(x, z));
    // Green bottomland near the river, fading out over about eight units.
    wet[i] = Math.abs(x) < 140 ? 1 - THREE.MathUtils.smoothstep(riverDist(x, z), RIVER_W * 1.6, RIVER_W * 7) : 0;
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
  geo.setAttribute('aWet', new THREE.BufferAttribute(wet, 1));
  geo.computeVertexNormals();
  const tmat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
  const T = ctx.assets && ctx.assets.tex && ctx.assets.tex.ground ? ctx.assets.tex : null;
  // About four world units per ground tile (the plane's uv spans the whole terrain).
  const GROUND_UV = uv().mul(SIZE / 4.2);
  const GROUND_UV2 = vec2(uv().x.mul(0.8).add(uv().y.mul(0.6)), uv().y.mul(0.8).sub(uv().x.mul(0.6))).mul(SIZE / 1.1);
  const aGlow = attribute('aGlow', 'float');
  const aTown = attribute('aTown', 'float');
  const aWet = attribute('aWet', 'float');
  tmat.colorNode = Fn(() => {
    const p = positionWorld;
    const slope = float(1).sub(normalWorld.y);
    const broad = mx_noise_float(p.xz.mul(0.045)).mul(0.5).add(0.5);
    const mid = mx_noise_float(p.xz.mul(0.19).add(7.0)).mul(0.5).add(0.5);
    const fine = mx_noise_float(p.xz.mul(0.6)).mul(0.5).add(0.5);
    // West Texas palette: red-brown soil, pale caliche patches, dry grass, sage near water.
    const soil = mix(vec3(0.36, 0.17, 0.085), vec3(0.5, 0.29, 0.15), broad);
    const caliche = vec3(0.62, 0.5, 0.34);
    const grass = mix(vec3(0.46, 0.38, 0.17), vec3(0.36, 0.33, 0.15), fine);
    const sage = mix(vec3(0.17, 0.25, 0.1), vec3(0.27, 0.32, 0.14), mid);
    const dry = mix(mix(soil, grass, smoothstep(0.45, 0.75, mid).mul(0.7)), caliche, smoothstep(0.66, 0.8, broad.mul(0.6).add(fine.mul(0.4))).mul(0.65));
    const ground = mix(dry, sage, aWet.mul(smoothstep(0.25, 0.6, mid.add(aWet.mul(0.4)))));
    // Mesas: layered sandstone strata, a darker caprock on top.
    const band = sin(p.y.mul(5.2).add(mx_noise_float(p.xz.mul(0.25)).mul(2.2))).mul(0.5).add(0.5);
    const strata = mix(vec3(0.5, 0.26, 0.13), vec3(0.72, 0.5, 0.3), band);
    const rock = mix(strata, vec3(0.3, 0.2, 0.15), smoothstep(6.2, 8.0, p.y)).mul(fine.mul(0.2).add(0.9));
    const isRock = max(smoothstep(0.2, 0.45, slope), smoothstep(3.5, 6.5, p.y).mul(smoothstep(0.06, 0.18, slope)));
    // Town streets: asphalt with lighter sidewalks along the block grid.
    const cell = fract(p.xz.add(1000.0).div(2.25));
    const curb = max(smoothstep(0.1, 0.085, abs(cell.x.sub(0.5))), smoothstep(0.1, 0.085, abs(cell.y.sub(0.5))));
    const street = mix(vec3(0.2, 0.19, 0.18), vec3(0.13, 0.13, 0.135), curb);
    const town = mix(ground, street, aTown);
    if (!T) return mix(town, rock, isRock);
    // PBR detail (ambientCG CC0): ground grain from the desert set, rock strata from the cliff
    // set projected three ways; both multiply our palette, so the colour stays ours.
    // Two scales of grain (about 4 and 1.1 units a tile, rotated against each other so the repeat
    // never lines up), small pale pebbles, and darker damp patches in the low ground.
    const gl = luminance(texture(T.ground.color, GROUND_UV).rgb);
    const gl2 = luminance(texture(T.ground.color, GROUND_UV2).rgb);
    const pebble = smoothstep(0.72, 0.8, mx_noise_float(p.xz.mul(7.5)).mul(0.5).add(0.5)).mul(0.22);
    const rl = luminance(triplanarTexture(texture(T.rock.color), null, null, float(0.11)).rgb);
    const rl2 = luminance(triplanarTexture(texture(T.rock.color), null, null, float(0.42)).rgb);
    const groundD = town.mul(gl.mul(0.8).add(gl2.mul(0.55)).add(0.42)).add(vec3(pebble).mul(float(1).sub(aTown)));
    const rockD = rock.mul(rl.mul(1.0).add(rl2.mul(0.5)).add(0.4));
    return mix(groundD, rockD, isRock);
  })();
  if (T) {
    // Bumps at both grain scales: the broad one shapes the ground, the fine one catches the low sun.
    tmat.normalNode = normalMap(mix(texture(T.ground.normal, GROUND_UV), texture(T.ground.normal, GROUND_UV2), 0.45), vec2(1.4, 1.4));
    tmat.roughnessNode = texture(T.ground.roughness, GROUND_UV).r.mul(0.2).add(0.78);
  }
  // Streetlights: amber lamps along the block grid inside towns, each with a warm pool of light
  // on the street around it, plus the faint glow of the towns on the land around them.
  tmat.emissiveNode = Fn(() => {
    const p = positionWorld.xz.add(1000.0);
    const g = fract(p.div(2.25)).sub(0.5).mul(2.25);
    const ax = fract(p.y.div(0.9)).sub(0.5).mul(0.9);
    const az = fract(p.x.div(0.9)).sub(0.5).mul(0.9);
    const dX = g.x.mul(g.x).add(ax.mul(ax));
    const dZ = g.y.mul(g.y).add(az.mul(az));
    const lamp = max(smoothstep(0.0022, 0.0, dX), smoothstep(0.0022, 0.0, dZ));
    const pool = max(exp(dX.div(0.05).negate()), exp(dZ.div(0.05).negate()));
    const sodium = vec3(1.0, 0.56, 0.22);
    return sodium.mul(lamp.mul(3.0).add(pool.mul(0.16))).mul(aTown).add(vec3(0.5, 0.32, 0.18).mul(aGlow.mul(aGlow).mul(0.03)));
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
  // Water mirrors the dusk sky: ripples bend the reflection, the sunset side burns orange, and
  // small glints run downstream.
  const wmat = new THREE.MeshStandardNodeMaterial({ roughness: 0.1, metalness: 0.0, color: 0x0a1418 });
  wmat.emissiveNode = Fn(() => {
    const u = uv();
    const w = positionWorld.xz;
    const flow = mx_noise_float(vec2(w.x.mul(0.9).sub(uTime.mul(0.35)), w.y.mul(2.2)));
    const ripple = mx_noise_float(vec2(w.x.mul(3.0).sub(uTime.mul(0.5)), w.y.mul(5.0))).mul(0.09);
    const banks = smoothstep(0.0, 0.25, u.y).mul(smoothstep(1.0, 0.75, u.y));
    const v = normalize(cameraPosition.sub(positionWorld));
    const n = normalize(vec3(ripple, 1.0, ripple.mul(0.6)));
    const r = reflect(v.negate(), n);
    const fres = float(0.04).add(float(0.96).mul(float(1).sub(max(dot(v, n), 0)).pow(5)));
    const glints = smoothstep(0.66, 0.92, flow).mul(banks);
    return skyAt(vec3(r.x, r.y.max(0.02), r.z)).mul(fres.mul(0.9).add(0.08)).mul(banks.mul(0.6).add(0.4)).add(vec3(1.0, 0.75, 0.5).mul(glints.mul(0.35)));
  })();
  glowMRT(wmat, float(0.18));
  const river = new THREE.Mesh(rgeo, wmat);
  river.name = 'river';
  group.add(river);

  // ---------- Sky: navy gradient, a faint Milky Way with dust lanes, stars that twinkle, a moon
  // with a halo, and thin clouds the moon lights from behind ----------
  const moonDir = vec3(...MOON.clone().normalize().toArray());
  const sunDir = vec3(...SUN_GLOW.toArray());
  const smat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  smat.colorNode = Fn(() => {
    const d = normalize(positionWorld);
    const hgt = d.y.max(0);
    const base = skyAt(d);
    const sd = max(dot(d, sunDir), 0);
    // The first stars: only high up and away from the sunset, small round points (not cells),
    // a few bright ones, all twinkling a little.
    const dark = smoothstep(0.3, 0.75, hgt).mul(float(1).sub(sd.pow(2)));
    const g = d.mul(320.0).add(1000.0);
    const cell = floor(g);
    const sh = hash(cell.x.add(cell.y.mul(311)).add(cell.z.mul(97213)));
    const off = vec3(hash(sh.mul(13.1)), hash(sh.mul(71.7)), hash(sh.mul(37.3))).mul(0.5).add(0.25);
    const r = length(fract(g).sub(off));
    const tw = sin(uTime.mul(2.1).add(sh.mul(60.0))).mul(0.25).add(0.75);
    const pt = smoothstep(0.16, 0.0, r);
    const starTint = mix(vec3(1.0, 0.86, 0.72), vec3(0.78, 0.86, 1.0), hash(sh.mul(77.0)));
    const stars = starTint.mul(pt.mul(step(0.993, sh)).mul(hash(sh.mul(9973)).mul(0.9).add(0.25)).mul(tw)).mul(dark);
    // The full moon's halo.
    const m = max(dot(d, moonDir), 0);
    const halo = vec3(0.75, 0.75, 0.85).mul(m.pow(120).mul(0.4).add(m.pow(14).mul(0.08)));
    // Clouds in long streaks: rose and gold underneath near the sunset, lavender elsewhere.
    const cuv = d.xz.div(d.y.add(0.12)).mul(vec2(0.9, 2.2));
    const cn = mx_noise_float(vec3(cuv.x.add(uTime.mul(0.004)), cuv.y, 3.0)).mul(0.5).add(0.5)
      .add(mx_noise_float(vec3(cuv.mul(3.3), 1.7)).mul(0.22));
    const cloud = smoothstep(float(0.55).sub(uStorm.mul(0.4)), float(0.82).sub(uStorm.mul(0.3)), cn).mul(smoothstep(0.02, 0.12, hgt)).mul(smoothstep(0.7, float(0.3).add(uStorm.mul(0.5)), hgt)).mul(float(0.85).add(uStorm.mul(0.15)));
    const lit = sd.pow(2.2).mul(smoothstep(0.5, 0.05, hgt));
    const cloudCol = mix(mix(vec3(0.2, 0.16, 0.3), vec3(0.1, 0.1, 0.22), smoothstep(0.1, 0.6, hgt)), vec3(1.2, 0.52, 0.3), lit);
    const rim = vec3(1.2, 0.8, 0.5).mul(smoothstep(0.55, 0.6, cn).mul(smoothstep(0.72, 0.6, cn)).mul(lit).mul(0.6));
    return mix(base.add(stars.mul(float(1).sub(uStorm))).add(halo.mul(float(1).sub(uStorm))), mix(cloudCol.add(halo.mul(0.4)), vec3(0.06, 0.065, 0.08), uStorm.mul(0.8)), cloud).add(rim.mul(float(1).sub(uStorm)));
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
    return vec3(1.0, 0.94, 0.82).mul(float(1).sub(seas.mul(0.22)).add(craters)).mul(limb);
  })();
  glowMRT(moonMat, 0.55);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(8.5, 64), moonMat);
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
        if (sx < 0.17 || sz < 0.17) continue; // room for the street and its traffic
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
  // Facades: painted stucco, adobe, brick and glass (the instance colour), windows set into the
  // walls with sills, floor lines, and a ground-floor storefront on some buildings. At dusk some
  // windows are lit (warm lamps, cool screens), the dark panes mirror the sky, and storefront
  // signs glow in their own colours.
  const bmat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.0 });
  /** Window grid nodes shared by the colour and the glow (called inside each material's Fn).
   * Every building has its own window size and spacing; glass towers get full-width panes. */
  const win = () => {
    const p = positionWorld;
    const n = normalWorld.abs();
    const bid = float(instanceIndex);
    const hx = hash(bid.mul(3.7)); const hy = hash(bid.mul(8.3));
    const glassTower = step(0.86, hash(bid.mul(1.9)));
    const u = mix(p.x, p.z, step(n.z, n.x));
    const c = vec2(u.div(mix(0.06, 0.11, hx)), p.y.div(mix(0.085, 0.12, hy))).add(1000.0);
    const f = fract(c);
    const x0 = mix(mix(0.18, 0.3, hy), 0.04, glassTower);
    const pane = step(x0, f.x).mul(step(f.x, float(1).sub(x0))).mul(step(0.26, f.y)).mul(step(f.y, 0.78));
    return { c, f, pane, walls: step(n.y, 0.5), n, glassTower };
  };
  bmat.colorNode = Fn(() => {
    const { f, pane, walls } = win();
    const p = positionWorld;
    const sill = step(0.2, f.y).mul(step(f.y, 0.28)).mul(step(0.18, f.x)).mul(step(f.x, 0.82));
    const floorLine = smoothstep(0.03, 0.0, abs(f.y.sub(0.02)));
    const wear = mx_noise_float(p.mul(vec3(3.0, 9.0, 3.0))).mul(0.08).add(0.96);
    const wall = vec3(1).mul(wear).mul(float(1).sub(floorLine.mul(0.18))).add(vec3(0.12).mul(sill));
    const glass = vec3(0.1, 0.11, 0.14);
    const facade = mix(wall, glass, pane.mul(walls).mul(step(0.1, p.y)));
    const roof = vec3(0.42, 0.38, 0.35);
    return mix(roof, facade, walls);
  })();
  bmat.emissiveNode = Fn(() => {
    const { c, pane, walls } = win();
    const p = positionWorld;
    const id = floor(c);
    const seed = id.x.mul(73).add(id.y.mul(9277)).add(float(instanceIndex).mul(31));
    // Whole floors tend to be lit together (offices, flats), a few windows on dark floors.
    const floorLit = step(0.5, hash(id.y.mul(131.0).add(float(instanceIndex).mul(17.0))));
    const lit = step(mix(0.93, 0.35, floorLit), hash(seed));
    const kind = hash(seed.add(7));
    const tint = mix(mix(vec3(1.0, 0.6, 0.28), vec3(1.0, 0.82, 0.56), step(0.45, kind)), vec3(0.55, 0.75, 1.0), step(0.88, kind));
    const upper = step(0.1, p.y);
    // Unlit panes reflect the sky: warm on walls facing the sunset, blue-violet elsewhere.
    const v = normalize(cameraPosition.sub(positionWorld));
    const r = reflect(v.negate(), normalWorld);
    const sky = skyAt(vec3(r.x, r.y.max(0.05), r.z)).mul(0.22);
    const windows = mix(sky, tint.mul(1.8), lit).mul(pane).mul(walls).mul(upper);
    // Storefronts: a glowing band of shop windows and a sign above it on one building in three.
    const shopId = hash(float(instanceIndex).mul(17.3));
    const shop = step(0.66, shopId).mul(walls).mul(smoothstep(0.015, 0.025, p.y)).mul(smoothstep(0.085, 0.075, p.y));
    const sign = step(0.66, shopId).mul(walls).mul(smoothstep(0.088, 0.093, p.y)).mul(smoothstep(0.112, 0.107, p.y));
    const neon = mix(mix(vec3(1.0, 0.18, 0.3), vec3(0.15, 0.9, 0.85), step(0.78, shopId)), vec3(1.0, 0.75, 0.2), step(0.9, shopId));
    return windows.add(vec3(1.0, 0.78, 0.5).mul(shop.mul(1.3))).add(neon.mul(sign.mul(2.4)));
  })();
  glowMRT(bmat, float(0.5));
  const buildings = new THREE.InstancedMesh(bgeo, bmat, placed.length);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3(); const tr = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  // Facade colours (linear): stucco, adobe, terracotta, cream, pale blue, sage, brick, concrete;
  // the tall downtown towers are glass and steel.
  const FACADES = [[0.78, 0.7, 0.56], [0.66, 0.45, 0.3], [0.62, 0.3, 0.18], [0.85, 0.8, 0.68], [0.42, 0.56, 0.68], [0.48, 0.56, 0.42], [0.5, 0.22, 0.15], [0.56, 0.55, 0.54], [0.74, 0.58, 0.44], [0.86, 0.74, 0.5]];
  const tint = new THREE.Color();
  placed.forEach((b, i) => {
    tr.set(b.x, H(b.x, b.z) - 0.02, b.z); sc.set(b.w, b.h, b.d);
    q.setFromAxisAngle(yAxis, (rand() - 0.5) * 0.05);
    m4.compose(tr, q, sc); buildings.setMatrixAt(i, m4);
    const f = b.h > 1.6 ? [0.3 + rand() * 0.08, 0.36 + rand() * 0.08, 0.44 + rand() * 0.06] : FACADES[Math.floor(rand() * FACADES.length)];
    const k = 0.88 + rand() * 0.24;
    buildings.setColorAt(i, tint.setRGB(f[0] * k, f[1] * k, f[2] * k));
  });
  // Cornices and parapets: a thin, slightly wider slab capping every building taller than a house.
  const capList = placed.filter((b) => b.h > 0.42);
  const corniceMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.7 });
  const cornices = new THREE.InstancedMesh(bgeo, corniceMat, capList.length);
  capList.forEach((b, i) => {
    tr.set(b.x, H(b.x, b.z) - 0.02 + b.h, b.z); sc.set(b.w + 0.03, 0.022, b.d + 0.03); q.identity();
    m4.compose(tr, q, sc); cornices.setMatrixAt(i, m4);
    cornices.setColorAt(i, tint.setRGB(0.32 + rand() * 0.2, 0.28 + rand() * 0.14, 0.25 + rand() * 0.1));
  });
  cornices.castShadow = true; cornices.receiveShadow = true;
  cornices.name = 'cornices';
  group.add(cornices);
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
  // Painted like real radio masts: bands of aviation orange and white, with a faint sky rim.
  const beamMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0.35 });
  beamMat.colorNode = Fn(() => {
    const band = step(0.5, fract(positionLocal.y.div(towerH).mul(7.0)));
    return mix(vec3(0.85, 0.84, 0.8), vec3(0.9, 0.22, 0.05), band);
  })();
  beamMat.emissiveNode = Fn(() => {
    const v = normalize(cameraPosition.sub(positionWorld));
    const rim = float(1).sub(max(dot(v, normalWorld), 0)).pow(3);
    return vec3(0.3, 0.22, 0.25).mul(rim);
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

  // Last light: a low golden sun from the west-northwest rakes across the land (long shadows,
  // lit mesa faces), the blue-violet sky fills the shadow side, the warm ground bounces light
  // back up, and the rising moon adds a cool rim from the east. (The name moonLight is kept for
  // the scenes that dim the key light in a storm.)
  const moonLight = new THREE.DirectionalLight(0xffa868, 2.6);
  moonLight.position.copy(SUN_DIR).multiplyScalar(160);
  const shadowSize = ctx.tier && ctx.tier.shadows;
  if (shadowSize) {
    // One shadow map over the whole basin: long sunset shadows from towers, trees and houses.
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(shadowSize, shadowSize);
    const sc = moonLight.shadow.camera;
    sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 340;
    moonLight.shadow.bias = -0.0004;
    moonLight.shadow.normalBias = 0.03;
    moonLight.shadow.radius = 3;
    moonLight.target.position.set(0, 0, 6);
    group.add(moonLight.target);
  }
  const skyLight = new THREE.HemisphereLight(0x7f8fd6, 0x4a2e20, 1.0);
  const rimLight = new THREE.DirectionalLight(0xaec4ff, 0.55);
  rimLight.position.copy(MOON).normalize().multiplyScalar(160);
  group.add(moonLight, skyLight, rimLight);
  // Distance takes on the sky's colour: warm toward the sunset, lavender and blue elsewhere.
  if (ctx.stage.setFogColor) {
    ctx.stage.setFogColor(Fn(() => {
      const d = normalize(positionWorld.sub(cameraPosition));
      return skyAt(vec3(d.x, d.y.max(0.03).min(0.2), d.z)).mul(0.42);
    })());
  }
  ctx.scene.background = new THREE.Color(0x3a3352);

  group.visible = false;
  ctx.scene.add(group);

  // Aircraft-warning beacons blink slowly; they turn gold and flare when a join happens there.
  ctx.stage.onTick((dt, t) => {
    if (!group.visible) return;
    // The storm dims the low sun and the sky light.
    moonLight.intensity = 2.6 * (1 - 0.78 * uStorm.value);
    skyLight.intensity = 1.0 * (1 - 0.4 * uStorm.value);
    beacons.forEach((b, i) => {
      b.u.emit.value = 0.2 + 0.55 * Math.max(0, Math.sin(t * 1.3 + i * 0.7)) ** 10;
      b.u.join.value = Math.max(0, b.u.join.value - dt * 0.8);
    });
  });

  return {
    group, terrain, buildings, towers, river, sky, beacons, towerH, moonLight, skyLight, storm: uStorm,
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
