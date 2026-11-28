/**
 * Scenery detail for the night basin, so every shot has something real in it at every distance:
 * desert brush and rocks, telephone poles with sagging wires along the highways, cars with
 * headlights and taillights driving the roads, mist drifting over the river, and an aircraft
 * crossing the sky with blinking lights. None of it carries data; it is all quiet, dark-toned and
 * lit only by the moon, the towns and its own small lights.
 */
import * as THREE from 'three/webgpu';
import { Fn, uniform, float, vec2, vec3, mix, smoothstep, length, uv, mx_noise_float, positionWorld, positionLocal, instanceIndex, hash, abs, fract, step, max, sin } from 'three/tsl';
import { glowMRT, uTime } from './stage.js';
import { townXZ, TOWN_R } from './basin.js';
import { distToPath } from './props.js';

const EDGES = [[1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [1, 4], [2, 5], [3, 6], [4, 7], [5, 8], [6, 9]];

/** Deterministic random numbers. @param {number} seed Seed. @returns {() => number} Generator. */
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/**
 * Merge simple geometries (non-indexed position + normal) into one.
 * @param {THREE.BufferGeometry[]} parts Parts. @returns {THREE.BufferGeometry} Merged.
 */
function merge(parts) {
  const flat = parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; });
  const count = flat.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(count * 3); const nrm = new Float32Array(count * 3);
  let o = 0;
  for (const g of flat) { pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return out;
}

/**
 * Build the scenery detail.
 * @param {object} ctx Talk context.
 * @param {object} basin The basin (heightAt, roadCurve).
 * @returns {object} Detail API (group).
 */
export function createDetail(ctx, basin, props) {
  const group = new THREE.Group();
  group.name = 'detail';
  const H = basin.heightAt;
  const lite = ctx.tier && ctx.tier.name === 'low';
  const rand = rng(1958);
  const dummy = new THREE.Object3D();
  const nearTown = (x, z, pad) => { for (let id = 1; id <= 9; id++) { const c = townXZ(id); if (Math.hypot(x - c.x, z - c.y) < TOWN_R + pad) return true; } return false; };
  const onRoad = (x, z) => (Math.abs(z) <= 14.5 && [-14, 0, 14].some((c) => Math.abs(x - c) < 0.7)) || (Math.abs(x) <= 14.5 && [-14, 0, 14].some((c) => Math.abs(z - c) < 0.7));
  const ticks = [];
  const river = basin.riverPath;
  const foot = (props && props.footprints) || [];
  const free = (x, z, r) => distToPath(x, z, river.pts) > river.halfWidth + r && foot.every((f) => Math.hypot(x - f.x, z - f.z) > f.r + r);
  const roadY = (x, z) => Math.max(H(x, z), 0.03) + 0.012;
  const treeFoot = [];
  const freeOfTrees = (x, z, r) => treeFoot.every((t) => Math.hypot(x - t.x, z - t.z) > t.r + r);

  // ---------- Asphalt: real road surfaces under the light strips, with lane markings ----------
  const asphalt = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 });
  const roadUv = uv();
  asphalt.colorNode = Fn(() => {
    const u = roadUv.x; const v = roadUv.y;
    const grain = mx_noise_float(positionWorld.xz.mul(9.0)).mul(0.03);
    const patch = mx_noise_float(positionWorld.xz.mul(0.7)).mul(0.03);
    const tyre = smoothstep(0.06, 0.0, abs(abs(u.sub(0.5)).sub(0.24))).mul(0.04);
    const base = vec3(0.17, 0.165, 0.16).add(grain).add(patch).sub(tyre);
    const centre = smoothstep(0.022, 0.012, abs(u.sub(0.5))).mul(step(fract(v.div(0.55)), 0.5));
    const edges = smoothstep(0.02, 0.008, abs(abs(u.sub(0.5)).sub(0.43)));
    return mix(mix(base, vec3(0.85, 0.62, 0.12), centre), vec3(0.8, 0.8, 0.78), edges);
  })();
  // Road paint is a little retroreflective: it catches the headlights and the moon.
  asphalt.emissiveNode = Fn(() => {
    const u = roadUv.x; const v = roadUv.y;
    const centre = smoothstep(0.022, 0.012, abs(u.sub(0.5))).mul(step(fract(v.div(0.55)), 0.5));
    return vec3(0.09, 0.065, 0.02).mul(centre);
  })();
  for (const [a, b] of EDGES) {
    const curve = basin.roadCurve(a, b);
    const N = 160; const half = 0.21;
    const pos = []; const uvs = []; const idx = [];
    let along = 0; let prev = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p0 = curve.getPointAt(t); const tan = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      if (prev) along += p0.distanceTo(prev);
      prev = p0;
      for (const k of [-1, 1]) {
        const q = p0.clone().addScaledVector(side, k * half);
        pos.push(q.x, roadY(q.x, q.z), q.z); uvs.push(k < 0 ? 0 : 1, along);
      }
      if (i < N) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, asphalt);
    road.receiveShadow = true;
    road.userData.kind = 'road';
    group.add(road);
  }

  // ---------- Trees: cottonwoods along the river, mesquite across the basin, junipers by the
  // towns. Real leaves (alpha-cut shapes) that sway in the wind, on branching trunks. ----------
  const treeSpots = [];
  // Lines of sight from the scene audit: a tree may not stand on the near part of any of them.
  const lines = (ctx.sightlines || []).map((l) => ({ a: new THREE.Vector3(...l.cam), b: new THREE.Vector3(...l.look) }));
  const inSight = (x, y, z) => {
    const c = new THREE.Vector3(x, y + 1.0, z);
    return lines.some(({ a, b }) => {
      const d = b.clone().sub(a); const len = d.length(); d.normalize();
      const t = c.clone().sub(a).dot(d);
      if (t < -1 || t > Math.min(len * 0.9, 18)) return false;
      const off = c.clone().sub(a).addScaledVector(d, -t).length();
      // Clear the line itself, and the whole view cone for the first 12 units in front of the lens.
      return off < 1.6 || (t < 12 && off < t * 0.6 + 1.0);
    });
  };
  const tryTree = (kind, x, z, r) => {
    const y = H(x, z);
    if (inSight(x, y, z)) return false;
    if (y < -0.02 || nearTown(x, z, 0.5) || onRoad(x, z) || !free(x, z, r) || !freeOfTrees(x, z, r)) return false;
    if (kind !== 'cottonwood' && distToPath(x, z, river.pts) < river.halfWidth + 0.9) return false;
    treeSpots.push({ kind, x, y, z, s: 0.75 + rand() * 0.5 });
    treeFoot.push({ x, z, r });
    return true;
  };
  if (!lite) {
    // Cottonwoods follow the banks, a little back from the water.
    for (let i = 0, made = 0; i < 400 && made < 46; i++) {
      const k = Math.floor(rand() * (river.pts.length - 1));
      const pa = river.pts[k]; const pb = river.pts[k + 1];
      const tan = new THREE.Vector3(pb.x - pa.x, 0, pb.z - pa.z).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar((rand() < 0.5 ? -1 : 1) * (river.halfWidth + 0.7 + rand() * 1.4));
      if (Math.abs(pa.x) > 70) continue;
      if (tryTree('cottonwood', pa.x + side.x, pa.z + side.z, 0.55)) made++;
    }
    for (let i = 0, made = 0; i < 900 && made < 70; i++) { if (tryTree('mesquite', (rand() - 0.5) * 120, (rand() - 0.5) * 120, 0.4)) made++; }
    for (let id = 1; id <= 9; id++) {
      const c = townXZ(id);
      for (let i = 0, made = 0; i < 40 && made < 5; i++) {
        const a = rand() * 6.28; const r = TOWN_R + 0.6 + rand() * 1.5;
        if (tryTree('juniper', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 0.3)) made++;
      }
    }
  }
  const SHAPES = {
    cottonwood: { trunk: 1.15, limbs: 5, spread: 0.55, crown: 0.62, leaves: 720, leaf: 0.042, hue: [0.06, 0.1, 0.05], hue2: [0.13, 0.17, 0.09] },
    mesquite: { trunk: 0.38, limbs: 4, spread: 0.5, crown: 0.42, leaves: 330, leaf: 0.032, hue: [0.08, 0.1, 0.06], hue2: [0.15, 0.17, 0.11] },
    juniper: { trunk: 0.15, limbs: 0, spread: 0, crown: 0.3, leaves: 380, leaf: 0.034, hue: [0.04, 0.07, 0.05], hue2: [0.09, 0.13, 0.09] },
  };
  const trunkParts = [];
  const leafMats = [];
  const up = new THREE.Vector3(0, 1, 0);
  const limb = (a, b, r0, r1) => {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, 6, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
    trunkParts.push(g);
  };
  for (const t of treeSpots) {
    const S = SHAPES[t.kind]; const sc = t.s;
    const base = new THREE.Vector3(t.x, t.y - 0.03, t.z);
    const lean = new THREE.Vector3((rand() - 0.5) * 0.15, 1, (rand() - 0.5) * 0.15).normalize();
    const top = base.clone().addScaledVector(lean, S.trunk * sc);
    limb(base, top, 0.045 * sc * (t.kind === 'cottonwood' ? 1.3 : 0.8), 0.025 * sc);
    const crowns = [];
    if (t.kind === 'juniper') {
      // A dense cone of foliage on a short trunk.
      for (let k = 0; k < 4; k++) crowns.push({ c: top.clone().add(new THREE.Vector3(0, 0.12 + k * 0.16 * sc, 0)), r: S.crown * sc * (1 - k * 0.22) });
    } else {
      for (let k = 0; k < S.limbs; k++) {
        const a = (k / S.limbs) * 6.28 + rand() * 0.8;
        const end = top.clone().add(new THREE.Vector3(Math.cos(a) * S.spread * sc, (0.25 + rand() * 0.3) * sc, Math.sin(a) * S.spread * sc));
        limb(top, end, 0.024 * sc, 0.01 * sc);
        crowns.push({ c: end, r: S.crown * sc * (0.75 + rand() * 0.4) });
      }
      crowns.push({ c: top.clone().add(new THREE.Vector3(0, 0.3 * sc, 0)), r: S.crown * sc });
    }
    t.crowns = crowns;
    t.top = Math.max(...crowns.map((c) => c.c.y + c.r));
  }
  if (trunkParts.length) {
    const barkMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
    barkMat.colorNode = Fn(() => mix(vec3(0.22, 0.15, 0.1), vec3(0.4, 0.33, 0.26), mx_noise_float(positionWorld.mul(vec3(14.0, 40.0, 14.0))).mul(0.5).add(0.5)))();
    const trunks = new THREE.Mesh(merge(trunkParts), barkMat);
    trunks.castShadow = true; trunks.receiveShadow = true;
    trunks.userData.kind = 'tree';
    trunks.userData.footprints = treeSpots.map((t) => ({ x: t.x, z: t.z, r: 0.08, minY: t.y - 0.03, maxY: t.top }));
    trunks.userData.crowns = treeSpots.flatMap((t) => t.crowns.map((c) => ({ x: c.c.x, y: c.c.y, z: c.c.z, r: c.r })));
    group.add(trunks);
    // Leaves: one instanced card each, cut to a pointed leaf shape, swaying with the wind.
    const leafGeo = new THREE.PlaneGeometry(1, 1.6);
    const leafMat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.7, alphaTest: 0.5, transparent: false });
    const seed = hash(float(instanceIndex).mul(7.31));
    // Each leaf carries its tree's colour (instance colour); the shader adds a vein, a lighter
    // tip and a little leaf-to-leaf variation.
    leafMat.colorNode = Fn(() => {
      const vein = smoothstep(0.06, 0.0, abs(uv().x.sub(0.5))).mul(0.2);
      const tip = smoothstep(0.3, 1.0, uv().y).mul(0.18);
      return vec3(1).mul(seed.mul(0.35).add(0.8)).mul(float(1).add(vein).add(tip));
    })();
    leafMat.opacityNode = Fn(() => {
      const q = uv().sub(vec2(0.5, 0.5)).mul(vec2(2.0, 2.0));
      const width = float(1).sub(q.y.mul(q.y)).max(0).sqrt().mul(float(0.85).sub(q.y.mul(0.25)));
      return smoothstep(0.02, -0.02, abs(q.x).sub(width));
    })();
    const sway = Fn(() => {
      const w = sin(uTime.mul(1.7).add(seed.mul(30.0)).add(positionWorld.x.mul(0.6))).mul(0.18);
      return positionLocal.add(vec3(w.mul(positionLocal.y.add(0.8)), 0, w.mul(0.4)));
    })();
    leafMat.positionNode = sway;
    leafMats.push(leafMat);
    const total = treeSpots.reduce((n, t) => n + SHAPES[t.kind].leaves, 0);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, total);
    let li = 0;
    // November in West Texas: cottonwoods by the river turn gold, mesquite stays olive, juniper
    // stays a dark blue-green.
    const LEAF = { cottonwood: [[0.85, 0.6, 0.08], [0.7, 0.62, 0.12], [0.9, 0.45, 0.06]], mesquite: [[0.3, 0.38, 0.12], [0.38, 0.42, 0.16]], juniper: [[0.12, 0.24, 0.16], [0.16, 0.28, 0.18]] };
    const leafCol = new THREE.Color();
    for (const t of treeSpots) {
      const S = SHAPES[t.kind];
      const pal = LEAF[t.kind];
      const tc = pal[Math.floor(rand() * pal.length)];
      for (let k = 0; k < S.leaves; k++) {
        const cr = t.crowns[k % t.crowns.length];
        // Leaves sit near the surface of each crown, a few inside, so the crown reads as foliage.
        const dir = new THREE.Vector3(rand() - 0.5, (rand() - 0.35) * 0.8, rand() - 0.5).normalize();
        const r = cr.r * (0.55 + Math.sqrt(rand()) * 0.45);
        dummy.position.copy(cr.c).addScaledVector(dir, r);
        dummy.rotation.set(rand() * 3.14, rand() * 6.28, rand() * 3.14);
        dummy.scale.setScalar(S.leaf * t.s * (0.7 + rand() * 0.6));
        dummy.updateMatrix();
        const sun = 0.85 + rand() * 0.3;
        leaves.setColorAt(li, leafCol.setRGB(tc[0] * sun, tc[1] * sun, tc[2] * sun));
        leaves.setMatrixAt(li++, dummy.matrix);
      }
    }
    leaves.castShadow = true; leaves.receiveShadow = true;
    leaves.userData.kind = 'leaves';
    group.add(leaves);
  }

  // ---------- Rooftops: units, vents and water tanks on the taller town buildings ----------
  if (!lite) {
    const roofMat = new THREE.MeshStandardNodeMaterial({ color: 0x3a3f4a, roughness: 0.7, metalness: 0.4 });
    const units = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), roofMat, 1400);
    const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0), roofMat, 200);
    let nu = 0; let nt = 0;
    for (const b of basin.buildingBoxes) {
      if (b.h < 0.55) continue;
      const roof = H(b.x, b.z) - 0.02 + b.h;
      const n = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < n && nu < 1400; k++) {
        const w = 0.05 + rand() * 0.07;
        dummy.position.set(b.x + (rand() - 0.5) * (b.hw * 2 - w - 0.02), roof, b.z + (rand() - 0.5) * (b.hd * 2 - w - 0.02));
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(w, 0.03 + rand() * 0.05, w * (0.7 + rand() * 0.6));
        dummy.updateMatrix(); units.setMatrixAt(nu++, dummy.matrix);
      }
      if (b.h > 1.4 && rand() < 0.35 && nt < 200) {
        dummy.position.set(b.x, roof + 0.04, b.z); dummy.scale.set(0.09, 0.1, 0.09); dummy.updateMatrix(); tanks.setMatrixAt(nt++, dummy.matrix);
      }
    }
    units.count = nu; tanks.count = nt;
    units.castShadow = true; tanks.castShadow = true;
    group.add(units, tanks);
  }

  // ---------- Desert brush: low dark shrubs, thicker along washes, thinning on rock ----------
  const bushCount = lite ? 0 : 2600;
  if (bushCount) {
    // A shrub is a few lumpy, uneven lobes (not a ball), with twiggy noise in its surface.
    const lobe = (ox, oy, oz, s) => {
      const g = new THREE.IcosahedronGeometry(s, 1).toNonIndexed();
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
        const k = 1 + 0.32 * Math.sin(x * 9.1 + z * 4.3) * Math.cos(y * 7.7 + x * 3.1) + 0.12 * Math.sin(z * 17.0 + y * 11.0);
        p.setXYZ(i, ox + x * k, oy + Math.max(y * k * 0.7, -0.2 * s), oz + z * k);
      }
      return g;
    };
    const geo = merge([lobe(0, 0.38, 0, 0.62), lobe(0.42, 0.26, 0.15, 0.45), lobe(-0.35, 0.24, -0.2, 0.42), lobe(0.05, 0.22, 0.42, 0.36)]);
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
    mat.colorNode = Fn(() => {
      const v = hash(float(instanceIndex).mul(13.7));
      const twig = mx_noise_float(positionLocal.mul(6.0)).mul(0.5).add(0.5);
      // Sage, olive and dry straw, with darker gaps between the twigs.
      const leaf = mix(mix(vec3(0.34, 0.38, 0.24), vec3(0.42, 0.42, 0.22), v), vec3(0.55, 0.47, 0.28), step(0.8, v));
      return leaf.mul(twig.mul(0.5).add(0.65));
    })();
    const bushes = new THREE.InstancedMesh(geo, mat, bushCount);
    let n = 0;
    for (let tries = 0; n < bushCount && tries < bushCount * 6; tries++) {
      const x = (rand() - 0.5) * 150; const z = (rand() - 0.5) * 150;
      const y = H(x, z);
      if (y < -0.05 || y > 3.2 || nearTown(x, z, 0.4) || onRoad(x, z) || !free(x, z, 0.25) || !freeOfTrees(x, z, 0.12)) continue;
      // Clumps: keep a bush with a probability that follows a slow noise-like pattern.
      if (Math.sin(x * 0.21) * Math.cos(z * 0.17) + rand() * 0.9 < 0.15) continue;
      const s = 0.065 + Math.pow(rand(), 2) * 0.1;
      dummy.position.set(x, y - 0.008, z);
      dummy.rotation.set(0, rand() * 6.28, 0);
      dummy.scale.set(s * (0.8 + rand() * 0.6), s * (0.7 + rand() * 0.6), s * (0.8 + rand() * 0.6));
      dummy.updateMatrix();
      bushes.setMatrixAt(n++, dummy.matrix);
    }
    bushes.count = n;
    bushes.userData.kind = 'bush';
    bushes.castShadow = true; bushes.receiveShadow = true;
    group.add(bushes);
  }

  // ---------- Rocks: scattered stones, more of them toward the mesas ----------
  const rockCount = lite ? 0 : 520;
  if (rockCount) {
    // Faceted sandstone: an icosahedron pushed out of shape and flattened, so each stone is a
    // different angular lump, banded like the mesas and lighter on top where sun bleaches it.
    const base = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
    const bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i); const y = bp.getY(i); const z = bp.getZ(i);
      const k = 0.78 + 0.3 * Math.abs(Math.sin(x * 3.7 + y * 2.3 + z * 5.1));
      bp.setXYZ(i, x * k, y * k * 0.62, z * k);
    }
    base.computeVertexNormals();
    const geo = base;
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0, flatShading: true });
    mat.colorNode = Fn(() => {
      const v = hash(float(instanceIndex).mul(3.1));
      const stone = mix(mix(vec3(0.5, 0.33, 0.22), vec3(0.68, 0.52, 0.38), v), vec3(0.42, 0.4, 0.38), step(0.85, v));
      const band = sin(positionLocal.y.mul(9.0).add(v.mul(6.0))).mul(0.06).add(1.0);
      const lichen = smoothstep(0.62, 0.8, mx_noise_float(positionLocal.mul(5.0))).mul(0.25);
      return mix(stone.mul(band), vec3(0.55, 0.55, 0.32), lichen).mul(positionLocal.y.mul(0.25).add(0.95));
    })();
    const rocks = new THREE.InstancedMesh(geo, mat, rockCount);
    let n = 0;
    for (let tries = 0; n < rockCount && tries < rockCount * 8; tries++) {
      const r = 18 + Math.pow(rand(), 0.6) * 60; const a = rand() * 6.28;
      const x = Math.cos(a) * r; const z = Math.sin(a) * r;
      const y = H(x, z);
      if (y < -0.05 || nearTown(x, z, 0.8) || onRoad(x, z) || !free(x, z, 0.25) || !freeOfTrees(x, z, 0.12)) continue;
      const s = 0.03 + Math.pow(rand(), 3) * 0.14;
      dummy.position.set(x, y + s * 0.2, z);
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      dummy.scale.set(s, s * (0.5 + rand() * 0.5), s * (0.7 + rand() * 0.6));
      dummy.updateMatrix();
      rocks.setMatrixAt(n++, dummy.matrix);
    }
    rocks.count = n;
    rocks.userData.kind = 'rock';
    rocks.castShadow = true; rocks.receiveShadow = true;
    group.add(rocks);
  }

  // ---------- Dry grass: tufts of thin blades that bend in the wind ----------
  const tuftCount = lite ? 0 : 9000;
  if (tuftCount) {
    const blades = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.28 + k * 0.37; const lean = 0.25 + (k % 3) * 0.12; const h = 0.75 + (k % 4) * 0.12;
      const bx = Math.cos(a) * 0.08; const bz = Math.sin(a) * 0.08;
      const tx = Math.cos(a) * lean; const tz = Math.sin(a) * lean;
      const sx = -Math.sin(a) * 0.035; const sz = Math.cos(a) * 0.035;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([bx - sx, 0, bz - sz, bx + sx, 0, bz + sz, tx, h, tz], 3));
      blades.push(g);
    }
    const geo = merge(blades);
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    const seedG = hash(float(instanceIndex).mul(5.13));
    mat.colorNode = Fn(() => {
      const tip = positionLocal.y.mul(0.5).add(0.6);
      return mix(vec3(0.5, 0.4, 0.18), vec3(0.72, 0.6, 0.3), seedG).mul(tip);
    })();
    mat.positionNode = Fn(() => {
      const w = sin(uTime.mul(2.2).add(positionWorld.x.mul(0.8)).add(positionWorld.z.mul(0.5))).mul(0.18).add(0.08);
      return positionLocal.add(vec3(w.mul(positionLocal.y.mul(positionLocal.y)), 0, w.mul(0.5).mul(positionLocal.y)));
    })();
    const tufts = new THREE.InstancedMesh(geo, mat, tuftCount);
    let n = 0;
    for (let tries = 0; n < tuftCount && tries < tuftCount * 5; tries++) {
      const r = 6 + Math.sqrt(rand()) * 58; const a = rand() * 6.28;
      const x = Math.cos(a) * r; const z = Math.sin(a) * r;
      const y = H(x, z);
      if (y < -0.04 || y > 2.6 || nearTown(x, z, 0.3) || onRoad(x, z) || !free(x, z, 0.08)) continue;
      const s = 0.05 + rand() * 0.07;
      dummy.position.set(x, y - 0.005, z); dummy.rotation.set(0, rand() * 6.28, 0); dummy.scale.set(s, s * (0.8 + rand() * 0.5), s);
      dummy.updateMatrix(); tufts.setMatrixAt(n++, dummy.matrix);
    }
    tufts.count = n;
    tufts.receiveShadow = true;
    tufts.userData.kind = 'grass';
    group.add(tufts);
  }

  // ---------- Telephone poles with sagging wires along every highway ----------
  const poleGeo = merge([
    new THREE.CylinderGeometry(0.018, 0.024, 0.95, 5).translate(0, 0.475, 0),
    new THREE.BoxGeometry(0.32, 0.02, 0.02).translate(0, 0.86, 0),
  ]);
  const poleMat = new THREE.MeshStandardNodeMaterial({ color: 0x2a2620, roughness: 0.85 });
  const polePos = [];
  const wirePts = [];
  for (const [a, b] of EDGES) {
    const curve = basin.roadCurve(a, b);
    const len = curve.getLength();
    const count = Math.floor(len / 1.9);
    const tops = [];
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(0.55);
      const q = p.clone().add(side);
      if (nearTown(q.x, q.z, 0.2) || distToPath(q.x, q.z, river.pts) < river.halfWidth + 0.45) { tops.push(null); continue; }
      q.y = H(q.x, q.z);
      polePos.push({ q, yaw: Math.atan2(tan.x, tan.z) });
      tops.push(q.clone().add(new THREE.Vector3(0, 0.86, 0)));
    }
    // Wires: two lines per span with a gentle sag.
    for (let i = 0; i + 1 < tops.length; i++) {
      if (!tops[i] || !tops[i + 1]) continue; // no wire across a gap (a town or the river)
      for (const off of [-0.13, 0.13]) {
        const tan = tops[i + 1].clone().sub(tops[i]).normalize();
        const side = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(off);
        const A = tops[i].clone().add(side); const B = tops[i + 1].clone().add(side);
        const N = 8;
        for (let k = 0; k < N; k++) {
          const t0 = k / N; const t1 = (k + 1) / N;
          const sag = (t) => 4 * t * (1 - t) * 0.09;
          const p0 = A.clone().lerp(B, t0); p0.y -= sag(t0);
          const p1 = A.clone().lerp(B, t1); p1.y -= sag(t1);
          wirePts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
        }
      }
    }
  }
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, polePos.length);
  polePos.forEach(({ q, yaw }, i) => { dummy.position.copy(q); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); poles.setMatrixAt(i, dummy.matrix); });
  poles.castShadow = true;
  poles.userData.kind = 'pole';
  group.add(poles);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3));
  const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicNodeMaterial({ color: 0x1b1c22, transparent: true, opacity: 0.85 }));
  group.add(wires);

  // ---------- Bridges where the highways cross the river: deck, railings, two piers ----------
  const concrete = new THREE.MeshStandardNodeMaterial({ color: 0x59606c, roughness: 0.82, metalness: 0.05 });
  for (const [a, b] of EDGES) {
    const curve = basin.roadCurve(a, b);
    let best = null;
    for (let i = 0; i <= 200; i++) {
      const p = curve.getPointAt(i / 200);
      const d = distToPath(p.x, p.z, river.pts);
      if (!best || d < best.d) best = { d, u: i / 200, p };
    }
    if (!best || best.d > river.halfWidth) continue;
    const tan = curve.getTangentAt(best.u);
    const len = river.halfWidth * 2 + 1.4;
    const bridge = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, len), concrete);
    deck.position.y = 0.0;
    bridge.add(deck);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, len), concrete);
      rail.position.set(side * 0.37, 0.075, 0);
      bridge.add(rail);
      for (const end of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8), concrete);
        pier.position.set(side * 0.25, -0.27, end * len * 0.22);
        bridge.add(pier);
      }
    }
    bridge.position.set(best.p.x, 0.0, best.p.z);
    bridge.rotation.y = Math.atan2(tan.x, tan.z);
    bridge.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    bridge.userData.kind = 'bridge';
    group.add(bridge);
  }

  // ---------- Traffic: cars and pickups with painted bodies, headlights that throw a pool of
  // light on the road ahead, red taillights; highway traffic both ways, and local traffic on the
  // town streets ----------
  const curves = EDGES.map(([a, b]) => basin.roadCurve(a, b));
  const paths = curves.map((c) => ({ at: (u, out) => c.getPointAt(u, out), tan: (u, out) => c.getTangentAt(u, out), lane: 0.09 }));
  // Town streets: the block grid's street lines (period 2.25), inside each town.
  const STREET = 2.25;
  const townCars = [];
  for (let id = 1; id <= 9; id++) {
    const c = townXZ(id);
    for (let n = -3; n <= 3; n++) {
      const line = (Math.round((c.x + 1000) / STREET - 0.5) + n + 0.5) * STREET - 1000;
      const off = line - c.x;
      if (Math.abs(off) < 0.7 || Math.abs(off) > TOWN_R - 1.0) continue;
      const L = Math.sqrt(TOWN_R * TOWN_R - off * off) - 0.6;
      const A = new THREE.Vector3(line, 0, c.y - L); const B = new THREE.Vector3(line, 0, c.y + L);
      paths.push({ at: (u, out) => out.copy(A).lerp(B, u), tan: (u, out) => out.copy(B).sub(A).normalize(), lane: 0.045, town: true });
      townCars.push(paths.length - 1);
    }
  }
  const carCount = lite ? 10 : 48;
  const localCount = lite ? 0 : 30;
  const total = carCount + localCount;
  const bodyGeo = merge([
    new THREE.BoxGeometry(0.075, 0.032, 0.16).translate(0, 0.024, 0),
    new THREE.BoxGeometry(0.066, 0.026, 0.075).translate(0, 0.052, -0.01),
  ]);
  const bodyMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.55 });
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, total);
  const PAINT = [[0.7, 0.05, 0.04], [0.85, 0.85, 0.82], [0.05, 0.06, 0.08], [0.1, 0.25, 0.55], [0.55, 0.56, 0.58], [0.85, 0.55, 0.08], [0.15, 0.35, 0.22], [0.75, 0.75, 0.7]];
  const paint = new THREE.Color();
  for (let i = 0; i < total; i++) { const p = PAINT[Math.floor(rand() * PAINT.length)]; bodies.setColorAt(i, paint.setRGB(...p)); }
  const lightGeo = new THREE.SphereGeometry(0.016, 6, 4);
  const headMat = new THREE.MeshBasicNodeMaterial({ color: 0xfff2d6 });
  glowMRT(headMat, float(1.4));
  const tailMat = new THREE.MeshBasicNodeMaterial({ color: 0xff2a18 });
  glowMRT(tailMat, float(1.1));
  // The pool of headlight on the asphalt ahead of each car.
  const beamGeo = new THREE.PlaneGeometry(0.16, 0.3).rotateX(-Math.PI / 2).translate(0, 0, 0.24);
  const beamMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  beamMat.colorNode = vec3(1.0, 0.86, 0.62);
  beamMat.opacityNode = Fn(() => { const q = uv().sub(vec2(0.5, 0.0)); return smoothstep(0.5, 0.0, length(q.mul(vec2(2.2, 1.0)))).mul(0.35); })();
  const heads = new THREE.InstancedMesh(lightGeo, headMat, total * 2);
  const tails = new THREE.InstancedMesh(lightGeo, tailMat, total * 2);
  const beams = new THREE.InstancedMesh(beamGeo, beamMat, total);
  for (const m of [bodies, heads, tails, beams]) { m.frustumCulled = false; }
  bodies.castShadow = true;
  bodies.userData.kind = 'car';
  heads.userData.kind = 'carlight'; tails.userData.kind = 'carlight';
  const cars = Array.from({ length: total }, (_, i) => {
    const local = i >= carCount;
    const pi = local ? townCars[i % townCars.length] : i % curves.length;
    return { p: paths[pi], u: rand(), dir: rand() < 0.5 ? 1 : -1, speed: local ? 0.05 + rand() * 0.05 : 0.025 + rand() * 0.03 };
  });
  group.add(bodies, heads, tails, beams);
  const P = new THREE.Vector3(); const T = new THREE.Vector3(); const S = new THREE.Vector3(); const base = new THREE.Vector3();
  ticks.push((dt) => {
    cars.forEach((car, i) => {
      car.u += car.dir * car.speed * dt;
      if (car.u > 1) car.u -= 1; if (car.u < 0) car.u += 1;
      car.p.at(car.u, P); car.p.tan(car.u, T); T.multiplyScalar(car.dir);
      S.set(-T.z, 0, T.x).normalize();
      base.copy(P).addScaledVector(S, -car.p.lane);
      base.y = car.p.town ? H(base.x, base.z) + 0.004 : roadY(base.x, base.z);
      // Cars shrink away at the ends of their road, so they enter and leave the towns.
      const fade = Math.min(1, Math.min(car.u, 1 - car.u) * (car.p.town ? 10 : 7));
      const yaw = Math.atan2(T.x, T.z);
      dummy.position.copy(base); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(fade); dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.003; dummy.updateMatrix(); beams.setMatrixAt(i, dummy.matrix);
      for (let k = 0; k < 2; k++) {
        const w = (k ? 1 : -1) * 0.026;
        dummy.position.copy(base).addScaledVector(S, w).addScaledVector(T, 0.08); dummy.position.y += 0.026; dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(fade); dummy.updateMatrix();
        heads.setMatrixAt(i * 2 + k, dummy.matrix);
        dummy.position.copy(base).addScaledVector(S, w).addScaledVector(T, -0.08); dummy.position.y += 0.026; dummy.scale.setScalar(fade * 0.9); dummy.updateMatrix();
        tails.setMatrixAt(i * 2 + k, dummy.matrix);
      }
    });
    for (const m of [bodies, heads, tails, beams]) m.instanceMatrix.needsUpdate = true;
  });

  // ---------- Birds: a loose flock gliding toward the sunset, wings beating now and then ----------
  if (!lite) {
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, -0.5, 0.02, -0.05, 0, 0, -0.1, 0, 0, 0.12, 0, 0, -0.1, 0.5, 0.02, -0.05], 3));
    wing.computeVertexNormals();
    const birdMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    birdMat.colorNode = vec3(0.04, 0.03, 0.05);
    const bseed = hash(float(instanceIndex).mul(9.7));
    birdMat.positionNode = Fn(() => {
      const beat = sin(uTime.mul(9.0).add(bseed.mul(40.0))).mul(step(0.0, sin(uTime.mul(0.7).add(bseed.mul(12.0)))));
      return positionLocal.add(vec3(0, abs(positionLocal.x).mul(beat).mul(0.7), 0));
    })();
    const birds = new THREE.InstancedMesh(wing, birdMat, 26);
    birds.frustumCulled = false;
    const flock = Array.from({ length: 26 }, (_, i) => ({ o: new THREE.Vector3((rand() - 0.5) * 9, (rand() - 0.5) * 2.5, (rand() - 0.5) * 6), ph: rand() * 6.28, s: 0.35 + rand() * 0.2 }));
    group.add(birds);
    ticks.push((dt, t) => {
      const k = (t * 0.004) % 1;
      const cx = 40 - k * 110; const cz = -40 - k * 30; const cy = 20 + Math.sin(t * 0.13) * 2;
      flock.forEach((b, i) => {
        dummy.position.set(cx + b.o.x + Math.sin(t * 0.4 + b.ph) * 0.8, cy + b.o.y + Math.sin(t * 0.6 + b.ph) * 0.4, cz + b.o.z);
        dummy.rotation.set(0, Math.atan2(-110, -30) + Math.sin(t * 0.3 + b.ph) * 0.2, Math.sin(t * 0.5 + b.ph) * 0.15);
        dummy.scale.setScalar(b.s * Math.min(1, k * 12, (1 - k) * 12)); dummy.updateMatrix(); birds.setMatrixAt(i, dummy.matrix);
      });
      birds.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- Mist over the river: soft sheets that drift slowly ----------
  if (!lite) {
    const mistMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    mistMat.colorNode = vec3(0.62, 0.5, 0.6);
    mistMat.opacityNode = Fn(() => {
      const u = uv().sub(0.5);
      const edge = smoothstep(0.5, 0.15, length(u));
      const n = mx_noise_float(positionWorld.xz.mul(0.18).add(vec2(uTime.mul(0.03), 0))).mul(0.5).add(0.5);
      return edge.mul(n).mul(0.07);
    })();
    const sheet = new THREE.PlaneGeometry(9, 4);
    sheet.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const x = -40 + i * 5.5 + rand() * 2; const z = 6.6 + Math.sin(x * 0.07) * 1.2 + (x > 32 ? (x - 32) * 0.28 : 0);
      const m = new THREE.Mesh(sheet, mistMat);
      m.position.set(x, 0.25 + rand() * 0.25, z);
      m.rotation.y = rand() * 0.6 - 0.3;
      m.renderOrder = 2;
      group.add(m);
    }
  }

  // ---------- An aircraft crossing the sky: red and green wing lights, a white strobe ----------
  const plane = new THREE.Group();
  const blinkR = uniform(0); const blinkW = uniform(0);
  const mk = (hex, u) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = vec3(new THREE.Color(hex).r, new THREE.Color(hex).g, new THREE.Color(hex).b).mul(u.add(0.25)); glowMRT(m, u.add(0.2)); return new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), m); };
  const red = mk(0xff2a1a, blinkR); red.position.x = -0.9;
  const green = mk(0x2aff6a, blinkR); green.position.x = 0.9;
  const strobe = mk(0xffffff, blinkW);
  plane.add(red, green, strobe);
  group.add(plane);
  ticks.push((dt, t) => {
    const k = (t * 0.006) % 1;
    plane.position.set(-170 + k * 340, 62 + Math.sin(k * 3) * 4, -150 + k * 60);
    plane.rotation.y = -0.17;
    blinkR.value = 0.8;
    blinkW.value = (t % 1.4) < 0.07 || ((t + 0.25) % 1.4) < 0.07 ? 2.2 : 0;
  });

  group.visible = false;
  ctx.scene.add(group);
  ctx.stage.onTick((dt, t) => { if (group.visible) for (const f of ticks) f(dt, t); });
  return { group };
}

