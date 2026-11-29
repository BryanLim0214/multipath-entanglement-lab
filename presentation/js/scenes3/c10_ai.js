/**
 * Scene s10, "How AI helped". The log stand: one real row of AI_LOG.md (read by the exporter) laid
 * out as asked, made, kept and rejected; above it the AI roles (named as prompts, not people), below
 * it the outside critiques. The row is the one where an idea was rejected after a critical review.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, SHOTS3 } from './world3.js';
import { begin, clearPanel, fly, card, tag } from './kit3.js';
import { LOG_STAND } from './layout.js';

let bag = null;
/** The first clause of a log field, so the plate stays short. */
const first = (s) => String(s || '').split(/(?<=\))[,;]|;|, after| after /)[0].replace(/\.$/, '').trim();

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, ['log']);
  },

  async play(ctx, step, { instant }) {
    const ok = bag.token();
    begin(ctx, instant);
    await fly(ctx, SHOTS3.log(ctx), instant, { duration: 3.0 });
    if (!ok()) return;
    const L = LOG_STAND; const z = L.z + 0.1;
    const rows = ctx.story.v3.ai;
    const row = rows.find((r) => /first extension idea/i.test(r.rejected || '')) || rows[0];
    const agents = ctx.story.v3.agents.map((a) => a.name.replace('-', ' ')).join(', ');
    card(bag, [L.x, L.y + 1.35, z], 'Claude Code, with three AI roles', `${agents}: prompts, not people`, { anchor: 'center' });
    tag(bag, [L.x, L.y + 0.62, z], `One real row of our AI log, ${row.date}`, 'gold');
    const cells = [
      [[L.x - 1.45, L.y + 0.05, z], 'Asked', first(row.task), ''],
      [[L.x + 1.45, L.y + 0.05, z], 'Made', first(row.outcome), ''],
      [[L.x - 1.45, L.y - 1.0, z], 'Kept', first(row.kept), 'ext'],
      [[L.x + 1.45, L.y - 1.0, z], 'Rejected', first(row.rejected), 'sp'],
    ];
    for (const [at, name, text, cls] of cells) {
      card(bag, at, name, text, { cls, anchor: 'center' });
      if (!instant && !(await bag.wait(0.7))) return;
    }
    tag(bag, [L.x, L.y - 1.75, z], 'Also: Codex (OpenAI), for outside critiques of our frames and plans');
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
