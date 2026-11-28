/**
 * Chapter 3, how we checked it (s3). A change of pace: "To check the study, we built a model of this
 * world", and the camera cuts fast along our own project thread, one stop every two seconds without
 * a click, each cut with a whoosh and a rising note, each stop stamped with its date and one plain
 * line (from story/journey.json, dated by git). Then the lab checklist builds itself on the hologram
 * table as a wall of glowing tiles, one per check, with the single open check left dark.
 */
import { makeBag, pinNumber } from '../scenes/common.js';
import { escapeHtml, fillHtml } from '../text.js';
import { show, W, THREE, TABLE } from './world2.js';
import { setStop } from './c2_claim.js';
import { glowMRT } from '../world/stage.js';

let bag = null;

/**
 * The montage stamp for one project stop: date, title, one line.
 * @param {object} item Journey stop. @param {object} num Story numbers.
 * @returns {string} HTML.
 */
function stamp(item, num, k, n) {
  const when = String(item.label || '').split(' ').slice(0, 2).join(' ');
  const kid = fillHtml(item.kid || '', num);
  return `<div class="stamp"><p class="sdate"><span>${escapeHtml(when)}</span><span class="sk">${k + 1} / ${n}</span></p><h3>${escapeHtml(item.title)}</h3><p class="sline">${kid}</p></div>`;
}

/**
 * Cut through the project stops: a new angle per stop, a slow push inside each cut.
 * @param {object} ctx Talk context. @param {object} b Bag. @param {string[]} ids Stop ids.
 * @param {boolean} instant Jump to the end.
 */
async function montage(ctx, b, ids, instant) {
  const { sky } = W(ctx);
  const list = ids.map((id) => sky.milestones.findIndex((m) => m.item.id === id));
  const current = b.token();
  sky.milestones.forEach((m, i) => setStop(b, m, i < list[0] ? 0.5 : 0, 0));
  const lastU = sky.milestones[list[list.length - 1]].u;
  sky.strands.forEach((s) => b.to(s.u.progress, { value: Math.min(1, lastU + 0.02), duration: instant ? 0 : list.length * 2.2, ease: 'none' }));
  ctx.look.set({ dof: true, focus: 9, bokeh: 0.6 }, { instant });
  for (let k = 0; k < list.length; k++) {
    if (instant && k < list.length - 1) { setStop(b, sky.milestones[list[k]], 0.5, 0); continue; }
    const m = sky.milestones[list[k]];
    const sgn = k % 2 ? -1 : 1;
    const far = sky.pose(m.u, { side: sgn * (6 + (k % 3) * 1.5), height: 3.2 + (k % 3) * 1.6, back: 9 + (k % 2) * 3, ahead: -1.5, lookUp: 0 });
    const near = sky.pose(m.u, { side: sgn * (5 + (k % 3) * 1.2), height: 2.7 + (k % 3) * 1.4, back: 7.2 + (k % 2) * 2.4, ahead: -1.2, lookUp: 0 });
    ctx.rails.cut(far.pos, far.look);
    if (!instant) ctx.rails.fly(near.pos, near.look, { duration: 2.3, lift: 0, drift: 0 });
    if (k > 0) setStop(b, sky.milestones[list[k - 1]], 0.5, instant ? 0 : 1);
    setStop(b, m, 1, instant ? 0 : 0.4);
    ctx.hud.panel(stamp(m.item, ctx.story.num, k, list.length));
    if (!instant) {
      const el = ctx.hud.el.panel.querySelector('.stamp');
      ctx.gsap.fromTo(el, { opacity: 0, scale: 1.08, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power3.out' });
      ctx.audio.sfx('launch', m.pos, { deg: k });
      ctx.audio.sfx('milestone', m.pos, { deg: k, oct: 4 });
    }
    if (!instant && !(await b.wait(2.2))) return;
    if (!current()) return;
  }
}

/**
 * The checklist as glowing tiles on the table, one per lab check: passing checks rise and light
 * green in a wave, the open one stays dark with a ring of light around it.
 * @param {object} ctx Talk context. @param {object} b Bag. @param {number} pass Passing. @param {number} total All.
 * @param {boolean} instant Jump to the end.
 * @returns {THREE.Vector3} Where the open tile sits.
 */
function tileWall(ctx, b, pass, total, instant) {
  const cols = 9; const gap = 0.82;
  const rows = Math.ceil(total / cols);
  const geo = new THREE.BoxGeometry(0.56, 0.12, 0.56);
  const on = new THREE.MeshStandardNodeMaterial({ color: 0x2fd3a0, emissive: 0x1aa57a, emissiveIntensity: 1.6, roughness: 0.35 });
  glowMRT(on, 0.8);
  const off = new THREE.MeshStandardNodeMaterial({ color: 0x3a3f4c, roughness: 0.6, metalness: 0.2 });
  const onMesh = new THREE.InstancedMesh(geo, on, pass);
  const offMesh = new THREE.InstancedMesh(geo, off, Math.max(1, total - pass));
  b.add(onMesh); b.add(offMesh);
  const dummy = new THREE.Object3D();
  const at = (i) => new THREE.Vector3(TABLE.x + ((i % cols) - (cols - 1) / 2) * gap, TABLE.y + 0.1, TABLE.z + (Math.floor(i / cols) - (rows - 1) / 2) * gap);
  const place = (mesh, j, i, s) => {
    dummy.position.copy(at(i)); dummy.position.y += (1 - s) * -0.4 + s * 0.08; dummy.scale.set(Math.max(0.001, s), Math.max(0.001, s), Math.max(0.001, s));
    dummy.updateMatrix(); mesh.setMatrixAt(j, dummy.matrix); mesh.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < total; i++) {
    const isOn = i < pass;
    const mesh = isOn ? onMesh : offMesh; const j = isOn ? i : i - pass;
    if (instant) { place(mesh, j, i, 1); continue; }
    place(mesh, j, i, 0);
    const st = { s: 0 };
    b.to(st, { s: 1, duration: 0.45, delay: 0.6 + i * 0.05, ease: 'back.out(2)', onUpdate: () => place(mesh, j, i, st.s), onStart: () => { if (isOn && i % 5 === 0) ctx.audio.sfx('land', null, { deg: i % 12 }); } });
  }
  return at(total - 1);
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { sky, table } = W(ctx);
    show(ctx, ['basin', 'sky', 'table']);
    sky.group.visible = true;
    if (instant || (table.group.visible && table.reveal.value > 0.9)) table.setVisible(true);
    else table.rise(ctx.gsap, 2.2);
  },

  async play(ctx, step, { instant }) {
    const scene = ctx.script.scenes.find((s) => s.id === 's3');
    const ids = scene.steps[step].milestones;
    if (step === 0) { await montage(ctx, bag, ids, instant); return; }
    // Step 1: the checklist builds itself on the table.
    const { sky } = W(ctx);
    sky.milestones.forEach((m) => { if (m.item.kind !== 'history') setStop(bag, m, ids.includes(m.item.id) ? 1 : 0.5, instant ? 0 : 1); });
    ctx.hud.panel('');
    const shot = ctx.rails.frame([TABLE.x, TABLE.y + 0.6, TABLE.z + 0.4], 7.4, 0, 52);
    ctx.rails.fly(shot.pos, shot.look, { duration: 2.6 * (instant ? 0 : 1), lift: 2.5 });
    ctx.look.set({ dof: false }, { instant });
    const pass = Number(ctx.story.num.checklistPass); const total = Number(ctx.story.num.checklistTotal);
    const openAt = tileWall(ctx, bag, pass, total, instant);
    pinNumber(bag, new THREE.Vector3(TABLE.x, TABLE.y + 3.4, TABLE.z - 2.6), { who: 'lab checks pass', value: `${pass}<span class="of"> of ${total}</span>`, unit: 'each one proved by a file in the project', cls: 'ext' });
    bag.label(openAt.clone().add(new THREE.Vector3(0, 0.3, 0.9)), 'last one: a classmate reruns our code', { cls: 'tag3d', anchor: 'below' });
    if (!instant) ctx.audio.chord('question');
  },

  unmount(ctx) {
    ctx.subNext = null;
    ctx.hud.panel('');
    bag.dispose();
  },
};
