/**
 * Scene s9, "How we checked ourselves". Four checks appear over the bench one after another, then
 * the project checklist (the lab handout turned into items a program checks), with the open items
 * named in plain words. Counts come from story.json (checklist snapshot and the invariant audit).
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, SHOTS3 } from './world3.js';
import { begin, clearPanel, fly, leftPose, card, showList, F } from './kit3.js';

let bag = null;
const PLAIN = {
  'D-rerun-human': 'A classmate reruns our code (needs a person)',
  'P-backup': 'A backup video of the first talk (to record again)',
  'P3-audit': "This talk's automatic layout check",
  'P3-smoke': "This talk's automatic run-through",
  'P-script': "The first talk's script check",
};
const SHOWN = [
  ['A-toy-match', 'Cases solved by hand match the solver'],
  ['C-hypothesis-first', 'Prediction written before any result'],
  ['C-same-baselines', 'Same seeds for every method'],
  ['D-rerun', 'The quick rerun works from the README'],
];

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, ['model', 'sim', 'change']);
  },

  async play(ctx, step, { instant }) {
    const ok = bag.token();
    begin(ctx, instant);

    if (step === 0) {
      await fly(ctx, SHOTS3.bench(ctx), instant, { duration: 2.6 });
      if (!ok()) return;
      const checks = [
        [[-8.6, 3.4, -1.2], 'Solved by hand', 'two tiny networks, before any solver code'],
        [[-3.0, 3.4, -1.2], 'Brute force', 'a second program tries every answer on small cases'],
        [[2.6, 3.4, -1.2], 'Planted bugs', 'broken versions on purpose: the tests catch them'],
        [[8.2, 3.4, -1.2], 'Audit', F(ctx, '{{auditWindows}} windows checked, {{auditViolations}} violations')],
      ];
      for (const [at, name, job] of checks) {
        card(bag, at, name, job, { cls: 'ext', anchor: 'center' });
        if (!instant && !(await bag.wait(0.9))) return;
      }
      return;
    }

    // Step 1: the checklist.
    await fly(ctx, leftPose(ctx, [-2, 1.7, 0], 9.5, 2.6, 6, 18, 0.55), instant, { duration: 2.4 });
    if (!ok()) return;
    const cl = ctx.story.v3.checklist;
    const open = new Set(cl.open.map((o) => o.id));
    const rows = SHOWN.map(([id, text]) => ({ text, mark: open.has(id) ? 'open' : 'ok', cls: open.has(id) ? 'open' : '' }));
    rows.push(...cl.open.map((o) => ({ text: PLAIN[o.id] || o.req.replace(/^\(ours\)\s*/, ''), mark: 'open', cls: 'open' })));
    showList(ctx, `Project checklist: ${cl.pass} of ${cl.total} done`, rows.slice(0, 9));
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
