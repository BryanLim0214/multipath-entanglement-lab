/**
 * Scene s6, "How a swap works". A separate example on the simulator tray: three stations in a row,
 * the middle one holding two qubits; B measures its two qubits together, sends two ordinary bits to
 * C, C corrects, and A and C end up linked. The side panel shows our real swap lines.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, SHOTS3, THREE } from './world3.js';
import { begin, clearPanel, fly, leftPose, tag, showCode } from './kit3.js';

let bag = null;
const up = (v, y) => v.clone().add(new THREE.Vector3(0, y, 0));

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, ['sim']);
  },

  async play(ctx, step, { instant }) {
    const { sim } = W3(ctx);
    const { rig } = sim;
    const ok = bag.token();
    begin(ctx, instant);
    sim.parts({ rig: true, optical: true });
    rig.reset();
    rig.labels(true);
    const A = rig.qubit('A1'); const B = rig.qubit('B1').lerp(rig.qubit('B2'), 0.5); const C = rig.qubit('C1');
    const centre = A.clone().lerp(C, 0.5);

    if (step === 0) {
      if (!instant) {
        await fly(ctx, SHOTS3.sim(ctx), false, { duration: 2.6 });
        if (!ok()) return;
      }
      tag(bag, up(centre, 1.9), 'a new example, separate from our model', 'gold');
      await rig.showPairs({ instant });
      if (!ok()) return;
      await fly(ctx, SHOTS3.simOrbit(ctx), instant, { duration: 3.2, lift: 0.3 });
      if (!ok()) return;
      tag(bag, up(B, 0.75), 'B holds two qubits', 'gold');
      tag(bag, up(A.clone().lerp(B, 0.5), 0.55), 'short pair A to B');
      tag(bag, up(B.clone().lerp(C, 0.5), 0.55), 'short pair B to C');
      return;
    }

    showCode(ctx, 'swap', 'Our swap step, with QuNetSim\'s real operations');
    await fly(ctx, leftPose(ctx, [centre.x, centre.y + 0.2, centre.z], 2.9, 1.3, 24, 26, 0.48), instant, { duration: 2.2 });
    if (!ok()) return;
    await rig.showPairs({ instant: true });
    const note = tag(bag, up(B, 0.75), 'B measures its two qubits together', 'gold');
    await rig.measureB({ instant });
    if (!ok()) return;
    if (!instant && !(await bag.wait(0.6))) return;
    note.remove();
    tag(bag, up(B.clone().lerp(C, 0.5), 0.6), 'message to C: two ordinary bits');
    await rig.sendMessage({ instant });
    if (!ok()) return;
    tag(bag, up(C, 0.75), 'C corrects', 'ext');
    await rig.correctC({ instant });
    if (!ok()) return;
    await rig.longPair({ instant });
    if (!ok()) return;
    tag(bag, up(centre, 1.9), 'A and C are now linked; both short pairs are used up', 'gold');
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).sim.rig.reset(); W3(ctx).resetAll(); bag.dispose(); },
};
