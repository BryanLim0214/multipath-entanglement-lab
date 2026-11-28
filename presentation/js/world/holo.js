/**
 * Our Models: a hologram table that rises out of the basin. Everything we measure (the twin maps,
 * the worked example, the landscape of results, the simulator bench) is drawn on it in cool light,
 * in front of the world it models. A ring of light marks its edge; scan lines drift across its face.
 */
import * as THREE from 'three/webgpu';
import { Fn, uniform, float, vec3, mix, smoothstep, fract, abs, max, length, positionLocal, uv } from 'three/tsl';
import { glowMRT, uTime } from './stage.js';

export const TABLE = { x: 0, y: 0.6, z: 33, r: 10 };

/**
 * Build the table.
 * @param {object} ctx Talk context.
 * @returns {object} Table API (group, rise(), sink(), top()).
 */
export function createTable(ctx) {
  const group = new THREE.Group();
  group.name = 'table';
  group.position.set(TABLE.x, TABLE.y, TABLE.z);
  const reveal = uniform(0);

  // The face: a faint disc with a polar grid, a bright rim and drifting scan lines.
  const face = new THREE.Mesh(new THREE.CircleGeometry(TABLE.r, 96), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  face.rotation.x = -Math.PI / 2;
  face.material.colorNode = Fn(() => {
    const p = positionLocal.xy.div(TABLE.r);
    const r = length(p);
    // Distance to the nearest line is 0.5 - |fract - 0.5|; a line is lit where that is small.
    const lineAt = (v, w) => smoothstep(w, 0.0, float(0.5).sub(abs(fract(v).sub(0.5))));
    const rings = lineAt(r.mul(6), 0.035);
    const grid = max(lineAt(p.x.mul(9), 0.02), lineAt(p.y.mul(9), 0.02));
    const rim = smoothstep(0.96, 0.995, r).mul(smoothstep(1.0, 0.995, r));
    const scan = smoothstep(0.0, 0.04, abs(fract(p.y.mul(1.5).sub(uTime.mul(0.08))).sub(0.5)).negate().add(0.04));
    const fade = smoothstep(1.0, 0.6, r);
    const v = rings.mul(0.22).add(grid.mul(0.1).mul(fade)).add(rim.mul(1.6)).add(scan.mul(0.06).mul(fade)).add(fade.mul(0.025));
    return vec3(0.55, 0.8, 1.0).mul(v).mul(reveal);
  })();
  face.material.opacityNode = reveal;
  glowMRT(face.material, reveal.mul(0.7));
  group.add(face);

  // The plinth: a dark disc with a lit edge, so the table reads as an object in the world.
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(TABLE.r * 1.01, TABLE.r * 1.04, 0.5, 96, 1, false), new THREE.MeshStandardNodeMaterial({ color: 0x0c1222, roughness: 0.4, metalness: 0.6 }));
  plinth.position.y = -0.27;
  group.add(plinth);

  group.visible = false;
  ctx.scene.add(group);
  group.scale.setScalar(0.001);

  return {
    group, reveal,
    /** @returns {THREE.Vector3} The table's center at its face, in world space. */
    top() { return new THREE.Vector3(TABLE.x, TABLE.y, TABLE.z); },
    /**
     * Rise out of the basin.
     * @param {object} gsapLib GSAP.
     * @param {number} d Seconds (0 = now).
     * @returns {object} Tween.
     */
    rise(gsapLib, d = 1.6) {
      group.visible = true;
      if (!d) { group.scale.setScalar(1); reveal.value = 1; return null; }
      gsapLib.fromTo(group.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: d, ease: 'expo.out' });
      return gsapLib.fromTo(reveal, { value: 0 }, { value: 1, duration: d * 1.2, ease: 'power2.out' });
    },
    /** @param {boolean} b Visibility. */
    setVisible(b) { group.visible = b; if (b) { group.scale.setScalar(1); reveal.value = 1; } },
  };
}
