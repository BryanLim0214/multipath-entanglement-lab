/**
 * Real models in the night world (all CC0 or public domain; see assets/ATTRIBUTION.md):
 * two people at the hero's towns (idle, then waving when the request is served), pumpjacks and wind
 * turbines for West Texas context, water towers and houses at the town edges, and museum objects
 * that float beside the thread-of-time milestones. Also loads the PBR ground and rock textures.
 * Everything loads once behind the preload screen.
 */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { uniform, vec3, texture, uv, positionLocal, sin, float, Fn } from 'three/tsl';
import { glowMRT } from './stage.js';
import { townXZ, TOWN_R } from './basin.js';

/**
 * Distance from a point to a polyline in xz.
 * @param {number} x X. @param {number} z Z. @param {THREE.Vector3[]} pts Points. @returns {number} Distance.
 */
export function distToPath(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]; const b = pts[i + 1];
    const dx = b.x - a.x; const dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

const MODELS = ['person_a', 'person_b', 'pumpjack', 'wind_turbine', 'water_tower', 'buildings', 'desk_objects', 'optical_table'];
const TEX = { ground: 'desert_ground', rock: 'desert_rock' };

/**
 * Load every model and texture.
 * @param {(k:number)=>void} [progress] Progress 0 to 1.
 * @returns {Promise<{gltf: Record<string, object>, tex: Record<string, Record<string, THREE.Texture>>}>} Assets.
 */
export async function loadAssets(progress = () => {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  let done = 0;
  const total = MODELS.length + 6;
  const tick = () => progress(++done / total);
  const gltf = {};
  const tex = {};
  await Promise.all([
    ...MODELS.map((m) => loader.loadAsync(`assets/models/${m}.glb`).then((g) => { gltf[m] = g; tick(); })),
    ...Object.entries(TEX).flatMap(([key, dir]) => ['color', 'normal', 'roughness'].map((kind) => tl.loadAsync(`assets/textures/${dir}/${kind}.webp`).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      if (kind === 'color') t.colorSpace = THREE.SRGBColorSpace;
      (tex[key] = tex[key] || {})[kind] = t;
      tick();
    }))),
  ]);
  return { gltf, tex };
}

/**
 * Night-ready materials: keep the model's vertex colours, raise roughness, and give named
 * light materials (beacons, lasers) an emissive glow with selective bloom.
 * @param {object} root Model root.
 * @param {{beacon?: object}} [u] Shared uniforms for blinking beacons.
 */
function nightMaterials(root, u = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const src = o.material;
    const name = (src.name || '').toLowerCase();
    if (name.includes('beacon') || name.includes('laser_emit')) {
      const m = new THREE.MeshBasicNodeMaterial();
      const k = u.beacon || uniform(1);
      m.colorNode = vec3(1.0, 0.18, 0.12).mul(k.add(0.15));
      glowMRT(m, k);
      o.material = m;
      return;
    }
    const m = new THREE.MeshStandardNodeMaterial({
      color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
      map: src.map || null,
      vertexColors: !!o.geometry.attributes.color,
      roughness: Math.max(0.55, src.roughness ?? 0.7),
      metalness: Math.min(0.6, src.metalness ?? 0),
    });
    o.material = m;
  });
}

/**
 * Scale a node so its bounding box has a given largest side.
 * @param {object} o Object. @param {number} size Target size.
 */
function fitSize(o, size) {
  const box = new THREE.Box3().setFromObject(o);
  const s = box.getSize(new THREE.Vector3());
  o.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z));
}

/**
 * Place every prop in the basin.
 * @param {object} ctx Talk context.
 * @param {object} basin The basin.
 * @param {{gltf: object}} assets Loaded assets.
 * @returns {object} Props API.
 */
export function createProps(ctx, basin, assets) {
  const { gltf } = assets;
  const group = new THREE.Group();
  group.name = 'props';
  const H = basin.heightAt;
  const beacon = uniform(1);
  const mixers = [];
  const spinners = [];
  const jacks = [];
  const at = (x, z, y = 0) => new THREE.Vector3(x, H(x, z) + y, z);
  // Every placed prop leaves a footprint, so nothing else is put on top of it.
  const footprints = [];
  const river = basin.riverPath;
  const clearOf = (x, z, r) => distToPath(x, z, river.pts) > river.halfWidth + r && footprints.every((f) => Math.hypot(x - f.x, z - f.z) > f.r + r);
  // On the low tier (weak classroom PCs) keep only the props the story needs.
  const lite = ctx.tier && ctx.tier.name === 'low';

  // ---------- Pumpjacks: sparse, each rocking at its own pace ----------
  const JACKS = [[-7, -6.5, 0.4], [7.5, -7, 2.1], [-25, -3, 1.2], [25, -9, 2.8], [-22, 20, 0.2], [22, 22, 1.7], [-5, 22, 3.0], [9, -23, 0.9], [-11, -24, 2.4], [33, 18, 1.1]];
  for (const [x, z, rot] of (lite ? JACKS.slice(0, 4) : JACKS)) {
    const j = gltf.pumpjack.scene.clone(true);
    nightMaterials(j);
    j.scale.setScalar(0.5);
    j.position.copy(at(x, z));
    j.rotation.y = rot;
    j.userData.kind = 'pumpjack';
    footprints.push({ x, z, r: 0.8 });
    group.add(j);
    const node = (n) => j.getObjectByName(n);
    jacks.push({ beam: node('beam'), rod: node('rod'), weight: node('counterweight'), pitman: node('pitman'), phase: rot * 2.3, speed: 0.9 + (rot % 1) * 0.5 });
  }

  // ---------- Wind turbines: a row on the north-west rise, rotors turning slowly ----------
  for (let i = 0; i < (lite ? 0 : 7); i++) {
    const x = -46 + i * 7.5; const z = -34 - Math.sin(i * 1.3) * 3;
    const t = gltf.wind_turbine.scene.clone(true);
    nightMaterials(t, { beacon });
    t.scale.setScalar(0.72);
    t.position.copy(at(x, z));
    t.rotation.y = 0.35;
    t.userData.kind = 'turbine';
    footprints.push({ x, z, r: 0.75 });
    group.add(t);
    const rotor = t.getObjectByName('rotor');
    if (rotor) { rotor.rotation.z = i * 0.9; spinners.push({ rotor, speed: 0.55 + (i % 3) * 0.08 }); }
  }

  // ---------- Water towers at three towns ----------
  for (const id of (lite ? [] : [1, 5, 9])) {
    const c = townXZ(id);
    const w = gltf.water_tower.scene.clone(true);
    nightMaterials(w);
    w.scale.setScalar(0.75);
    const a = id * 1.7;
    w.position.copy(at(c.x + Math.cos(a) * (TOWN_R + 0.9), c.y + Math.sin(a) * (TOWN_R + 0.9)));
    w.userData.kind = 'water_tower';
    footprints.push({ x: w.position.x, z: w.position.z, r: 0.6 });
    group.add(w);
  }

  // ---------- Houses at the town edges (instanced per variant) ----------
  const variants = [];
  gltf.buildings.scene.traverse((o) => { if (o.isMesh) variants.push(o); });
  const perVariant = variants.map(() => []);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let id = 1; id <= (lite ? 0 : 9); id++) {
    const c = townXZ(id);
    for (let k = 0; k < 14; k++) {
      const a = rnd() * Math.PI * 2; const r = TOWN_R + 0.35 + rnd() * 1.6;
      const x = c.x + Math.cos(a) * r; const z = c.y + Math.sin(a) * r;
      if (Math.abs(x - c.x) < 0.75 || Math.abs(z - c.y) < 0.75) continue; // keep the highways clear
      if (!clearOf(x, z, 0.32)) continue; // not in the river, not on another house or prop
      footprints.push({ x, z, r: 0.3 });
      const m = new THREE.Matrix4().compose(at(x, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.round(a / (Math.PI / 2)) * (Math.PI / 2), 0)), new THREE.Vector3(0.42, 0.42, 0.42));
      perVariant[Math.floor(rnd() * variants.length)].push(m);
    }
  }
  variants.forEach((v, i) => {
    if (!perVariant[i].length) return;
    v.updateWorldMatrix(true, false);
    const local = v.matrixWorld.clone();
    const tmp = new THREE.Mesh(v.geometry, v.material);
    nightMaterials(tmp);
    const inst = new THREE.InstancedMesh(v.geometry, tmp.material, perVariant[i].length);
    perVariant[i].forEach((m, k) => inst.setMatrixAt(k, m.clone().multiply(local)));
    inst.castShadow = true; inst.receiveShadow = true;
    inst.userData.kind = 'house';
    group.add(inst);
  });

  // ---------- The two people at the hero's towns ----------
  const h = ctx.story.hero;
  /** Make one person standing at a town's edge, facing a direction. */
  const person = (name, town, dirAngle) => {
    const g = gltf[name];
    const p = skeletonClone(g.scene);
    nightMaterials(p);
    // Cloth: a fine woven texture (two crossing thread patterns) and softer highlights, so the
    // clothes read as fabric in the close shots.
    p.traverse((o) => {
      if (!o.isMesh || !o.material.isMeshStandardNodeMaterial) return;
      const m = o.material;
      const baseCol = m.map ? texture(m.map, uv()).rgb : vec3(m.color.r, m.color.g, m.color.b);
      m.colorNode = Fn(() => {
        const q = positionLocal.mul(900.0);
        const warp = sin(q.x.add(q.z)).mul(0.5).add(0.5);
        const weft = sin(q.y.mul(1.1)).mul(0.5).add(0.5);
        const weave = warp.mul(weft).mul(0.16).add(0.88);
        return baseCol.mul(weave);
      })();
      m.roughness = 0.92;
    });
    p.scale.setScalar(0.52);
    const c = townXZ(town);
    const r = TOWN_R + 0.55;
    const x = c.x + Math.sin(dirAngle) * r; const z = c.y + Math.cos(dirAngle) * r;
    p.position.copy(at(x, z));
    p.rotation.y = dirAngle + Math.PI;
    p.userData.kind = 'person';
    footprints.push({ x, z, r: 0.35 });
    group.add(p);
    // A small warm pool of light so the figure reads at night.
    const lamp = new THREE.PointLight(0xffc98a, 1.6, 2.2, 1.6);
    lamp.position.copy(p.position).add(new THREE.Vector3(0, 0.55, 0));
    group.add(lamp);
    const mixer = new THREE.AnimationMixer(p);
    const clip = (n) => g.animations.find((a) => a.name === n);
    const idle = mixer.clipAction(clip('idle')); const wave = mixer.clipAction(clip('wave'));
    idle.play();
    mixers.push(mixer);
    return {
      node: p, lamp,
      /** @returns {THREE.Vector3} A point at chest height. */
      chest: () => p.position.clone().add(new THREE.Vector3(0, 0.15, 0)),
      /** @param {boolean} on Wave (true) or idle (false). */
      wave(on) {
        const from = on ? idle : wave; const to = on ? wave : idle;
        to.reset().play(); from.crossFadeTo(to, 0.35, false);
      },
    };
  };
  const sender = person('person_a', h.from, Math.PI * 0.25);
  const receiver = person('person_b', h.to, -Math.PI * 0.75);

  // ---------- Museum objects for the thread of time ----------
  const desk = gltf.desk_objects.scene;
  /** Clone a named object from a model and size it. */
  const museum = (src, name, size, standUp = false) => {
    const o = (name ? src.getObjectByName(name) : src).clone(true);
    o.position.set(0, 0, 0);
    // Flat things (a sheet of paper, a medal) are stood up like museum pieces so they face the lens.
    if (standUp) o.rotation.set(-Math.PI / 2, 0, 0);
    nightMaterials(o);
    const holder = new THREE.Group();
    holder.add(o);
    fitSize(holder, size);
    const box = new THREE.Box3().setFromObject(holder);
    o.position.sub(box.getCenter(new THREE.Vector3()).divideScalar(holder.scale.x));
    holder.visible = false;
    ctx.scene.add(holder);
    return holder;
  };
  const objects = {
    H1: museum(desk, 'paper', 1.7, true),
    H7: museum(gltf.optical_table.scene, null, 2.0),
    H11: museum(desk, 'medal', 1.5, true),
    H12: museum(desk, 'paper', 1.7, true),
  };
  const museumLight = new THREE.PointLight(0xfff0dc, 0, 9, 1.2);
  ctx.scene.add(museumLight);

  group.visible = false;
  ctx.scene.add(group);

  ctx.stage.onTick((dt, t) => {
    if (!group.visible) return;
    for (const m of mixers) m.update(dt);
    for (const s of spinners) s.rotor.rotation.z -= dt * s.speed;
    beacon.value = 0.25 + 0.9 * Math.max(0, Math.sin(t * 1.1)) ** 12;
    for (const j of jacks) {
      const phi = t * j.speed + j.phase;
      if (j.weight) j.weight.rotation.z = phi;
      const beamA = Math.asin((0.22 / 0.85) * Math.sin(phi));
      if (j.beam) j.beam.rotation.z = beamA;
      if (j.rod) j.rod.position.y = 1.04 + 1.05 * Math.sin(beamA);
    }
    for (const o of Object.values(objects)) if (o.visible) o.rotation.y = Math.sin(t * 0.4) * 0.6;
  });

  return {
    group, sender, receiver, objects, museumLight, footprints,
    /**
     * Show one museum object beside a milestone and light it.
     * @param {string|null} id Milestone id (null hides all).
     * @param {THREE.Vector3} [pos] Where.
     */
    showObject(id, pos) {
      for (const [k, o] of Object.entries(objects)) o.visible = k === id;
      museumLight.intensity = id && objects[id] ? 26 : 0;
      if (id && objects[id] && pos) { objects[id].position.copy(pos); museumLight.position.copy(pos).add(new THREE.Vector3(1.2, 1.6, 2.2)); }
    },
  };
}
