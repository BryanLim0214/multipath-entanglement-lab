/**
 * The shared 3D stage: one renderer, one scene, one camera, one post pipeline, one render loop.
 * WebGPU when the browser has it, WebGL2 otherwise (three's WebGPURenderer falls back on its own).
 * Glow is selective: only materials that set a glow amount through glowMRT() feed the bloom.
 */
import * as THREE from 'three/webgpu';
import { pass, mrt, output, float, uniform, vec2, vec3, vec4, screenUV, hash, time, mix, smoothstep, length, Fn } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

export const PALETTE = {
  graphite: 0x15120f,
  fog: 0x1b1714,
  porcelain: 0xe9e2d6,
  filament: 0x6f665b,
  gold: 0xffb347,
  goldDeep: 0xd9822b,
  mp: 0x56b4e9,
  sp: 0xf28a3c,
  ext: 0x2fd3a0,
  fail: 0xe5534b,
  ink: 0xf3ede4,
};

/**
 * Give a node material a glow amount for the selective bloom.
 * @param {THREE.Material} material A node material (MeshBasicNodeMaterial etc.).
 * @param {number|object} amount A number or a TSL node; 0 means no glow.
 * @returns {THREE.Material} The same material.
 */
export function glowMRT(material, amount) {
  material.mrtNode = mrt({ glow: typeof amount === 'number' ? float(amount) : amount });
  return material;
}

/**
 * Create the stage inside a host element.
 * @param {HTMLElement} host Element that receives the canvas.
 * @param {{forceWebGL?: boolean, tier: object}} opts Backend choice and the starting quality tier.
 * @returns {Promise<object>} The stage API.
 */
export async function createStage(host, opts) {
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: !!opts.forceWebGL, powerPreference: 'high-performance' });
  await renderer.init();
  renderer.setClearColor(PALETTE.graphite, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  host.appendChild(renderer.domElement);
  const backend = renderer.backend && renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.fog);
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.018);
  // A matte ground far below the set pieces catches the key light and gives the void a floor.
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.MeshStandardNodeMaterial({ color: 0x1c1814, roughness: 0.96, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.7;
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 900);
  camera.position.set(0, 6, 30);

  // Warm key light, cool fill: porcelain cities read as objects, not glowing dots.
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x241c16, 1.1);
  const key = new THREE.DirectionalLight(0xffe2bd, 2.4);
  key.position.set(18, 30, 12);
  const rim = new THREE.DirectionalLight(0x9fb7ff, 0.6);
  rim.position.set(-20, 10, -25);
  scene.add(hemi, key, rim);

  // Post: scene pass with a glow channel, selective bloom, grain and vignette.
  const post = new THREE.RenderPipeline(renderer);
  const scenePass = pass(scene, camera);
  scenePass.setMRT(mrt({ output, glow: float(0) }));
  const color = scenePass.getTextureNode('output');
  const glowAmt = scenePass.getTextureNode('glow');
  const bloomStrength = uniform(opts.tier.bloom);
  const bloomNode = bloom(color.mul(glowAmt.r), 1.0, 0.38, 0.05);
  bloomNode.strength = bloomStrength;
  const grainAmt = uniform(opts.tier.grain);
  const vignetteAmt = uniform(0.55);
  const fadeToBlack = uniform(0);
  const finalNode = Fn(() => {
    const base = color.rgb.add(bloomNode.rgb);
    const d = length(screenUV.sub(vec2(0.5)));
    const vig = smoothstep(float(0.85), float(0.25), d).mul(vignetteAmt).add(float(1).sub(vignetteAmt));
    const px = screenUV.mul(vec2(1920.0, 1080.0)).floor();
    const n = hash(px.x.add(px.y.mul(1931.0)).add(time.mul(60.0).floor().mul(7919.0))).sub(0.5).mul(grainAmt);
    const graded = base.mul(vig).add(vec3(n));
    return vec4(mix(graded, vec3(0), fadeToBlack), 1.0);
  })();
  post.outputNode = finalNode;
  // The low tier still renders through the same scene pass, because materials write a glow
  // channel that a plain render would not accept; it only skips bloom and grain.
  const lite = new THREE.RenderPipeline(renderer);
  lite.outputNode = Fn(() => vec4(mix(color.rgb, vec3(0), fadeToBlack), 1.0))();

  const ticks = new Set();
  let pixelRatio = Math.min(window.devicePixelRatio || 1, opts.tier.dpr);
  let usePost = opts.tier.post;
  const timer = new THREE.Timer();
  const frameTimes = [];

  /** Resize the canvas and camera to the host. */
  function resize() {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Shift the picture up and slightly right so the caption corner (bottom left) stays clear.
    camera.setViewOffset(w, h, -0.02 * w, 0.07 * h, w, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /** One frame: run tick callbacks, then render with full post (bloom, grain) or the lite pass. */
  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    const t = timer.getElapsed();
    frameTimes.push(dt);
    if (frameTimes.length > 90) frameTimes.shift();
    for (const fn of ticks) fn(dt, t);
    if (usePost) post.render();
    else lite.render();
  }
  renderer.setAnimationLoop(frame);

  return {
    THREE, renderer, scene, camera, backend, host,
    /** @param {(dt:number,t:number)=>void} fn Per-frame callback. @returns {()=>void} Remover. */
    onTick(fn) { ticks.add(fn); return () => ticks.delete(fn); },
    /** @returns {number} Mean frame time in ms over the last 90 frames. */
    frameMs() { return frameTimes.length ? 1000 * frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length : 16; },
    /** Apply a quality tier. @param {{dpr:number, post:boolean, bloom:number, grain:number}} tier */
    setTier(tier) {
      pixelRatio = Math.min(window.devicePixelRatio || 1, tier.dpr);
      usePost = tier.post;
      bloomStrength.value = tier.bloom;
      grainAmt.value = tier.grain;
      resize();
    },
    uniforms: { bloomStrength, grainAmt, vignetteAmt, fadeToBlack },
    resize,
  };
}
