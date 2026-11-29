/**
 * Boot: load the story data and script, start the 3D stage, wait at the gate for the first key
 * (browsers only allow sound after a gesture), then hand control to the director.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase.js';
import { createStage } from './world/stage.js';
import { createLabels } from './world/labels.js';
import { createRails } from './world/rails.js';
import { createHud } from './ui/hud.js';
import { createDirector } from './director.js';
import { createAudio } from './audio/engine.js';
import { initialTier, watchQuality, reducedMotion } from './quality.js';
import { SCENES } from './scenes/index.js';
import { createLook } from './look.js';
import { createCards } from './ui/cards.js';

gsap.registerPlugin(CustomEase);
CustomEase.create('flight', 'M0,0 C0.55,0 0.18,1 1,1');
CustomEase.create('settle', 'M0,0 C0.12,0.72 0.2,1 1,1');

/**
 * Fetch JSON relative to this page.
 * @param {string} url Path.
 * @returns {Promise<object>} Parsed JSON.
 */
async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

/**
 * Show the fallback screen when the stage cannot run.
 * @param {Error} e The error.
 */
function fatal(e) {
  console.error(e);
  document.getElementById('fatal').hidden = false;
  document.getElementById('fatal-msg').textContent = String(e && e.message ? e.message : e);
  document.getElementById('gate').hidden = true;
}

async function boot() {
  const params = new URLSearchParams(location.search);
  const reduced = reducedMotion();
  // v2 (the night world and the hero) is the default; ?v1 keeps the first version as a fallback.
  // ?v3 is the second talk, "How we checked it" (story/script_v3.json, js/scenes3/).
  const V3 = params.has('v3');
  const V2 = !params.has('v1') && !V3;
  const scriptUrl = V3 ? 'story/script_v3.json' : V2 ? 'story/script_v2.json' : 'story/script.json';
  if (V3) document.body.classList.add('v3');
  const progress = (k, label) => {
    document.getElementById('preload-fill').style.width = `${Math.round(k * 100)}%`;
    if (label) document.getElementById('preload-label').textContent = label;
  };
  progress(0.05, 'Reading the data');
  const [story, script] = await Promise.all([getJson('data/story.json'), getJson(scriptUrl)]);
  await document.fonts.ready;
  progress(0.2, 'Starting the 3D stage');

  const tier = initialTier();
  const stage = await createStage(document.getElementById('stage'), { forceWebGL: params.has('webgl'), tier });
  const labels = createLabels(stage, document.getElementById('labels'));
  const rails = createRails(stage, { reduced });
  const hud = createHud(story, script, { reduced });
  const audio = createAudio();
  const v = new THREE.Vector3();
  audio.setPanner((pos) => { v.copy(pos).project(stage.camera); return Math.max(-0.9, Math.min(0.9, v.x * 0.85)); });

  let arenaPromise = null;
  const ctx = {
    THREE, gsap, stage, scene: stage.scene, camera: stage.camera, labels, rails, hud, audio, story, script, reduced,
    params, world: new Map(), onKey: null,
    /** @returns {Promise<object>} The QuantumLab arena traces (loaded once, on first use). */
    arena() {
      // Cached on success only, so a failed load can be retried by stepping back and forward.
      arenaPromise = arenaPromise || getJson('../quantumlab/data/arena.json').catch((e) => { arenaPromise = null; throw e; });
      return arenaPromise;
    },
    /** @param {string} key Id. @param {() => any} make Factory. @returns {any} A persistent set piece. */
    keep(key, make) { if (!ctx.world.has(key)) ctx.world.set(key, make()); return ctx.world.get(key); },
    tier,
  };
  const quality = watchQuality(stage, tier, (t) => { ctx.tier = t; console.info(`quality: ${t.name}`); });
  ctx.quality = quality;
  ctx.look = createLook(stage, { reduced });
  ctx.cards = V2 ? createCards(script, { reduced }) : null;
  ctx.v2 = V2;
  ctx.v3 = V3;
  document.getElementById('gate-kicker').textContent = V2
    ? `A live talk in ${script.scenes.filter((sc) => sc.question).length} chapters`
    : V3 ? `How we checked it: a live talk in ${script.scenes.length} scenes` : `A live talk in ${script.scenes.length} scenes`;
  let modules = SCENES;
  if (V2) {
    const v2 = await import('./scenes2/index.js');
    modules = v2.SCENES;
    progress(0.35, 'Building the basin');
    await v2.prepare(ctx, (k, label) => progress(0.35 + 0.6 * k, label));
  } else if (V3) {
    const v3 = await import('./scenes3/index.js');
    modules = v3.SCENES;
    progress(0.35, 'Setting up the studio');
    await v3.prepare(ctx, (k, label) => progress(0.35 + 0.6 * k, label));
  }
  const director = createDirector({ script, modules, ctx, hud, audio });
  // ?audit: install the scene audit used by tools/audit.mjs.
  if (params.has('audit')) (await import('./audit.js')).installAudit(ctx);
  window.__talk = { director, ctx, stage, quality };
  document.documentElement.dataset.backend = stage.backend;
  progress(1, 'Ready');
  document.getElementById('preload').classList.add('done');

  const gate = document.getElementById('gate');
  let started = false;
  /** Leave the gate: allow audio, then start the talk. */
  async function begin() {
    if (started) return;
    started = true;
    // Sound gets four seconds to start; after that the talk goes on silently rather than stall.
    const note = document.getElementById('gate-note');
    note.textContent = 'Starting sound...';
    try {
      await Promise.race([audio.start(), new Promise((_, rej) => setTimeout(() => rej(new Error('audio start timed out')), 4000))]);
    } catch (e) { console.warn('audio unavailable, continuing silently', e); }
    ctx.arena().catch((e) => console.warn('replay data not loaded yet', e));
    document.body.classList.add('talk-started');
    gsap.to(gate, { opacity: 0, duration: reduced ? 0 : 1.2, ease: 'power2.inOut', onComplete: () => { gate.hidden = true; } });
    if (params.has('record')) {
      // Backup video: record the score and let the talk play itself on the run-of-show plan.
      const { recordScore, autoplay } = await import('./record.js');
      const rec = window.Tone ? recordScore() : null;
      director.start();
      await autoplay(director, ctx);
      await new Promise((r) => setTimeout(r, 4000));
      window.__backup = { audio: rec ? await rec.stop() : null, offsetMs: rec ? rec.startedAt : 0 };
      return;
    }
    director.start();
  }
  document.getElementById('gate-start').addEventListener('click', begin);
  if (params.has('autostart')) begin();

  const blackout = document.getElementById('blackout');
  /**
   * Keys that are not next or back, from the keyboard or from the presenter window.
   * @param {string} k Key name.
   */
  function handleKey(k) {
    const lower = k.toLowerCase();
    if (lower === 'e') hud.toggleExpert();
    else if (lower === 'm') audio.toggleMute();
    else if (lower === 'b' || k === '.') blackout.hidden = !blackout.hidden;
    else if (lower === 'p') window.open('presenter.html', 'many-roads-presenter', 'width=1100,height=720');
    else if (lower === 'q') quality.cycle();
    else if (lower === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }
    else if (k === 'Home') director.goto(0);
    else if (k === '[' || k === ']') stage.uniforms.exposure.value = Math.max(0.6, Math.min(1.6, stage.uniforms.exposure.value + (k === ']' ? 0.05 : -0.05)));
    else if (k === '-' || k === '=') audio.volume(k === '=' ? 1.5 : -1.5);
    else if (ctx.onKey) ctx.onKey(k);
  }
  ctx.handleKey = handleKey;

  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!started) { e.preventDefault(); begin(); return; }
    const k = e.key;
    // A focused control (the luck dial, a switch) keeps its own arrow, space and enter keys.
    const t = e.target;
    if (t && t.closest && t.closest('input, button, select, textarea')) {
      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(k)) return;
    }
    // A held key would race through the talk; only the first press counts.
    if (e.repeat && ['ArrowRight', 'PageDown', ' ', 'Enter', 'ArrowDown', 'ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); return; }
    if (['ArrowRight', 'PageDown', ' ', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); director.next(); return; }
    if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); director.prev(); return; }
    handleKey(k);
  });
}

boot().catch(fatal);
