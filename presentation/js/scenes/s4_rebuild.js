/**
 * Scene 4, rebuilding it. The paper's missing details fly out as a wall of cards (one per real
 * assumption in ASSUMPTIONS.md). Then the paper's own worked example replays step by step, from
 * the steps our engine exported. Then the slips we found.
 */
import { makeBag, readout, pieces } from './common.js';
import { createGraph } from '../world/graph.js';
import { PALETTE } from '../world/kit.js';
import { escapeHtml } from '../text.js';

let bag = null;
const FIG1_ORIGIN = [0, 0, -40];
const FIG1_POS = {
  7: [-5, -0.5], 1: [-3.5, 2.2], 2: [-0.5, 2.8], 4: [3, 2.8], 6: [5.5, 0.3],
  3: [-1.2, 0.2], 5: [2.3, 0.3], 8: [0, -2.4], 9: [3.6, -2.4],
};

/**
 * Draw one assumption card to a texture.
 * @param {object} THREE three.
 * @param {{id: string, topic: string}} a Assumption.
 * @returns {object} CanvasTexture.
 */
function cardTexture(THREE, a) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1e1915'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#8a5a26'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 253);
  g.fillStyle = '#ffb347'; g.font = '46px "JetBrains Mono"'; g.fillText(a.id, 28, 66);
  g.fillStyle = '#f3ede4'; g.font = '700 44px Atkinson';
  const words = a.topic.split(' ');
  let line = ''; let y = 128;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > 456) { g.fillText(line, 28, y); line = w; y += 52; } else line = test;
  }
  g.fillText(line, 28, y);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    pieces(ctx, []);
    await document.fonts.load('700 44px Atkinson');
    await document.fonts.load('46px "JetBrains Mono"');
    if (instant) ctx.rails.cut([0, 5.6, 12.2], [0, 5.6, -6]);
  },

  async play(ctx, step, { instant }) {
    const THREE = ctx.THREE;
    const d = instant ? 0 : 1;
    if (step === 0) {
      ctx.hud.panel('');
      ctx.rails.fly([0, 5.6, 12.2], [0, 5.6, -6], { duration: 2.4 * d, lift: 3 });
      const list = ctx.story.assumptions;
      const geo = new THREE.PlaneGeometry(2.0, 1.0);
      const group = bag.add(new THREE.Group());
      list.forEach((a, i) => {
        const mat = new THREE.MeshBasicNodeMaterial({ map: cardTexture(THREE, a), transparent: true });
        const card = new THREE.Mesh(geo, mat);
        const col = i % 7; const row = Math.floor(i / 7);
        const target = new THREE.Vector3((col - 3) * 2.25, 8.0 - row * 1.25, -6);
        card.position.set(0, 4, -3);
        card.scale.setScalar(0.05);
        card.rotation.set(Math.random() * 2, Math.random() * 3, 0);
        group.add(card);
        const delay = instant ? 0 : 0.6 + i * (0.12 - i * 0.0025);
        bag.to(card.position, { x: target.x, y: target.y, z: target.z, duration: 1.1 * d, delay, ease: 'power3.out', onStart: () => !instant && ctx.audio.sfx('tick', card.position, { vel: 0.6 }) });
        bag.to(card.rotation, { x: 0, y: 0, z: 0, duration: 1.1 * d, delay, ease: 'power3.out' });
        bag.to(card.scale, { x: 1, y: 1, z: 1, duration: 0.9 * d, delay, ease: 'power3.out' });
      });
      return;
    }
    const graph = ctx.keep('fig1', () => {
      const data = ctx.story.fig1;
      return createGraph(ctx, { nodes: FIG1_POS, links: data.links, origin: FIG1_ORIGIN, scale: 1.45 });
    });
    pieces(ctx, ['fig1']);
    bag.show(graph.group);
    graph.clearArcs();
    graph.plainRoads();
    const O = new THREE.Vector3(...FIG1_ORIGIN);
    const lookX = step === 2 ? O.x + 4.5 : O.x + 0.6;
    ctx.rails.fly([lookX - 0.5, O.y + 12, O.z + 13], [lookX, O.y, O.z - 0.5], { duration: 2.6 * d, lift: 3 });
    const fig = ctx.story.fig1;
    for (const l of fig.links) bag.label(graph.roadMid(l.a, l.b).add(new THREE.Vector3(0, 0.35, 0)), String(l.seats), { cls: 'tag3d gold' });
    for (const id of Object.keys(FIG1_POS)) bag.label(graph.worldPos(Number(id)).add(new THREE.Vector3(0, -0.95, 0.4)), id, { cls: 'tag3d small' });
    if (step === 1) {
      const panel = ctx.hud.panel(readout([
        { label: 'paper’s worked example, step', value: '0 of 9', cls: 'gold', key: 'k' },
        { label: 'rounds checked against the best-possible planner', value: ctx.story.num.auditWindows, cls: 'gold' },
        { label: 'times the quick planner beat it', value: ctx.story.num.auditViolations, cls: 'gold' },
      ], `request ${fig.request.s} to ${fig.request.d}, ${fig.request.n} pairs`));
      const kEl = panel.querySelector('[data-key="k"]');
      if (!(await bag.wait(1.6 * d))) return;
      const tags = [];
      for (let i = 0; i < fig.steps.length; i++) {
        if (!bag.alive) return;
        const s = fig.steps[i];
        kEl.textContent = `${i + 1} of ${fig.steps.length}`;
        tags.forEach((t) => t.remove()); tags.length = 0;
        if (s.kind === 'choose') {
          graph.pulse(s.at, PALETTE.gold);
          for (const c of s.candidates) {
            graph.lightRoad(s.at, c.node, c.node === s.chosen ? PALETTE.gold : 0x8a7f72, c.node === s.chosen ? 1.2 : 0.2);
            const slip = s.at === 8 && c.node === 3 ? ' (paper prints 4/2)' : '';
            tags.push(bag.label(graph.worldPos(c.node).add(new THREE.Vector3(0, 1.1, 0)), `${c.num}/${c.den}${slip}`, { cls: `tag3d ${c.node === s.chosen ? 'gold' : 'small'}` }));
          }
          ctx.audio.sfx('tick', graph.worldPos(s.at), { vel: 0.7 });
        } else if (s.kind === 'found') {
          graph.plainRoads();
          graph.arc(s.path, PALETTE.mp, { lift: 0.9 + s.path_no * 0.5, duration: 1.0 * d + 0.01, instant });
          ctx.audio.sfx('served', graph.worldPos(s.path[1]), { voice: 'mp', deg: s.path_no * 2 });
        } else if (s.kind === 'allocation') {
          s.split.forEach((p) => tags.push(bag.label(graph.worldPos(p.path[Math.floor(p.path.length / 2)]).add(new THREE.Vector3(0, 2.2, 0)), `${p.pairs} pairs`, { cls: 'tag3d mp' })));
          ctx.audio.sfx('answer');
        }
        if (!(await bag.wait(instant ? 0 : 1.7))) return;
      }
      return;
    }
    // Step 2: the slips.
    graph.arc(fig.steps.find((s) => s.kind === 'found' && s.path_no === 1).path, PALETTE.mp, { lift: 1.4, instant: true });
    graph.arc(fig.steps.find((s) => s.kind === 'found' && s.path_no === 2).path, PALETTE.mp, { lift: 1.9, instant: true });
    const items = ctx.script.slips.map((t, i) => `<li><span class="n">${i + 1}</span><span>${escapeHtml(t).replace('4/2', '<s>4/2</s>')}</span></li>`).join('');
    const panel = ctx.hud.panel(`<ol class="slips">${items}</ol>`);
    [...panel.querySelectorAll('li')].forEach((li, i) => {
      if (!instant) {
        bag.fromTo(li, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.6, delay: 0.4 + i * 0.5, ease: 'power3.out', onStart: () => ctx.audio.sfx('slip', null, { pan: 0.5 }) });
      }
    });
  },

  unmount(ctx) {
    ctx.hud.panel('');
    const g = ctx.world.get('fig1');
    if (g) g.clearArcs();
    bag.dispose();
  },
};
