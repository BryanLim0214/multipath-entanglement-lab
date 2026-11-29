/**
 * The director: turns the script into an ordered list of clicker steps and runs the scene modules.
 * Next plays a step with motion; Back jumps instantly. A presenter window (presenter.html) mirrors
 * the state and can drive the talk over a BroadcastChannel.
 */

/**
 * Flatten the script into steps.
 * @param {object} script script.json.
 * @returns {{sceneNo:number, stepNo:number, scene:object, step:object}[]} Steps in order.
 */
export function flattenSteps(script) {
  const out = [];
  script.scenes.forEach((scene, sceneNo) => scene.steps.forEach((step, stepNo) => out.push({ sceneNo, stepNo, scene, step })));
  return out;
}

/**
 * Create the director.
 * @param {{script: object, modules: Record<string, object>, ctx: object, hud: object, audio: object}} deps Parts.
 * @returns {object} Director API.
 */
export function createDirector({ script, modules, ctx, hud, audio }) {
  const steps = flattenSteps(script);
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('many-roads-talk') : null;
  let idx = -1;
  let mounted = null; // { id, module }
  let busy = Promise.resolve();
  const startedAt = { t: 0 };

  /**
   * Go to a step.
   * @param {number} i Step index.
   * @param {{instant?: boolean}} [o] instant skips motion (used for Back and deep links).
   * @returns {Promise<void>} Resolves when the step has started.
   */
  async function go(i, o = {}) {
    if (i < 0 || i >= steps.length) return;
    const prev = idx;
    idx = i;
    if (ctx.cards && ctx.cards.active()) ctx.cards.clear();
    const s = steps[i];
    const mod = modules[s.scene.id];
    const sceneChanged = !mounted || mounted.id !== s.scene.id;
    const instant = !!o.instant || (i < prev);
    // A chapter card holds the camera so the new chapter's first move lands as the card clears.
    const willCard = sceneChanged && ctx.cards && !instant && s.scene.question;
    if (willCard) ctx.rails.hold(2.6); else ctx.rails.release();
    if (sceneChanged) {
      if (mounted) { try { await mounted.module.unmount(ctx); } catch (e) { console.error(e); } }
      ctx.hud.panel('');
      hud.setScene(s.scene, s.sceneNo);
      mounted = { id: s.scene.id, module: mod };
      audio.scene(s.scene.id);
      await mod.mount(ctx, { instant, fromStep: s.stepNo });
    }
    // A chapter opens with its card; captions wait until the card has cleared.
    let captionDelay = instant ? 0 : 0.5;
    if (sceneChanged && ctx.cards && !instant && s.scene.question) {
      const dur = ctx.cards.show(s.scene, s.sceneNo, { onHit: () => audio.sfx('cardHit'), onClear: () => { ctx.rails.release(); hud.setStep(s.step, { delay: 0.1 }); } });
      captionDelay = Math.max(0.5, dur - 0.6);
    }
    hud.setStep(s.step, { delay: captionDelay });
    broadcast();
    location.replace(`#/${s.step.id}`);
    ctx.subNext = null;
    if (ctx.quality && ctx.quality.applyPending) ctx.quality.applyPending();
    if (ctx.look) ctx.look.reset(instant);
    // Clear what the previous step made (labels, overlays, step objects) and the side panel.
    if (ctx.currentBag) ctx.currentBag.stepReset();
    ctx.hud.panel('');
    // A new step starts: loops still running from the previous step stop at their next wait.
    ctx.stepSerial = (ctx.stepSerial || 0) + 1;
    Promise.resolve()
      .then(() => mod.play(ctx, s.stepNo, { instant, sceneChanged }))
      .catch((e) => console.error(e));
  }

  /**
   * Queue a move so rapid clicks never interleave mount and unmount.
   * @param {number} i Target step.
   * @param {object} [o] Options for go().
   */
  function queue(i, o) {
    busy = busy.then(() => go(i, o)).catch((e) => console.error(e));
    return busy;
  }

  /** Send the current state to the presenter window. */
  function broadcast() {
    if (!channel) return;
    const s = steps[idx];
    const n = steps[idx + 1];
    channel.postMessage({
      type: 'state', idx, total: steps.length, startedAt: startedAt.t,
      scene: { id: s.scene.id, title: s.scene.title, part: s.scene.part || '', question: s.scene.question || '', budget_s: s.scene.budget_s, no: s.sceneNo, remember: s.scene.remember || '' },
      step: s.step, next: n ? { id: n.step.id, kid: n.step.kid, screen: n.step.screen, scene: n.scene.title } : null,
      budgets: script.scenes.map((sc) => ({ id: sc.id, title: sc.title, budget_s: sc.budget_s })),
    });
  }

  if (channel) {
    channel.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.type === 'next') api.next();
      else if (m.type === 'prev') api.prev();
      else if (m.type === 'goto') queue(m.idx, { instant: true });
      else if (m.type === 'hello') broadcast();
      else if (m.type === 'key' && ctx.handleKey) ctx.handleKey(m.key);
    };
  }

  const api = {
    steps,
    /** @returns {number} Current step index. */
    index: () => idx,
    /** Start the talk at step 0, or at the step named in the URL hash. */
    start() {
      startedAt.t = Date.now();
      const m = location.hash.match(/^#\/(s\d+(?:\.\d+)?)/);
      if (m) {
        const target = steps.findIndex((s) => s.step.id === m[1] || s.scene.id === m[1]);
        if (target > 0) return queue(target, { instant: true });
      }
      return queue(0);
    },
    next() {
      // A click during a chapter card clears the card instead of moving on.
      if (ctx.cards && ctx.cards.active()) { ctx.cards.clear(); return; }
      // A scene can consume Next for its own sub-steps (the history cards in s1).
      if (ctx.subNext && ctx.subNext()) return;
      if (idx < steps.length - 1) queue(idx + 1);
    },
    prev() { if (idx > 0) queue(idx - 1, { instant: true }); },
    /** @param {number} i Step index. */
    goto(i) { queue(i, { instant: true }); },
    broadcast,
  };
  return api;
}
