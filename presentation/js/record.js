/**
 * Record mode (?record): the talk plays itself on the run-of-show plan so a backup video can be
 * captured. Each step gets its scene's budget divided by its steps. The live score is recorded
 * from the Tone.js output with a MediaRecorder; tools/record_backup.mjs collects it and the
 * screen capture and joins them with ffmpeg.
 */

/**
 * Start recording the score. Call after audio has started.
 * @returns {{stop: () => Promise<string>, startedAt: number}} stop() resolves to base64 audio.
 */
export function recordScore() {
  const Tone = window.Tone;
  const ctx = Tone.getContext().rawContext;
  const dest = ctx.createMediaStreamDestination();
  Tone.getDestination().connect(dest);
  const rec = new MediaRecorder(dest.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.start(1000);
  const startedAt = performance.now();
  return {
    startedAt,
    stop: () => new Promise((resolve) => {
      rec.onstop = async () => {
        const buf = await new Blob(chunks, { type: 'audio/webm' }).arrayBuffer();
        let bin = '';
        const bytes = new Uint8Array(buf);
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        resolve(btoa(bin));
      };
      rec.stop();
    }),
  };
}

/**
 * Drive the talk on the plan: next() after each step's share of its scene budget.
 * In the luck dial, the dial sweeps q from 0.5 to 0.9 and the spare-seat switch flips once.
 * @param {object} director The director.
 * @param {object} ctx Talk context.
 * @returns {Promise<void>} Resolves after the last step's time.
 */
export async function autoplay(director, ctx) {
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const steps = director.steps;
  for (let i = 0; i < steps.length; i++) {
    const { scene, step } = steps[i];
    const dwell = scene.budget_s / scene.steps.length;
    if (step.interactive) {
      // The second interactive step flips the spare-seat switch; the first sweeps the luck dial.
      const keys = scene.steps.indexOf(step) === 1 ? ['1', 's', '3', '5'] : ['1', '2', '3', '4', '5'];
      const each = dwell / (keys.length + 1);
      for (const k of keys) { await wait(each); if (ctx.onKey) ctx.onKey(k); }
      await wait(each);
    } else if (step.milestones && step.milestones.length > 1) {
      // Stops that take one click each (v1's history) advance per stop; stops that play by
      // themselves (v2's chapters 2 and 3) take no clicks, so the step just runs its time.
      const n = step.milestones.length;
      for (let m = 0; m < n - 1; m++) { await wait(dwell / n); if (ctx.subNext) director.next(); }
      await wait(dwell / n);
    } else {
      await wait(dwell);
    }
    if (i < steps.length - 1) director.next();
  }
}
