/**
 * Scene registry for v2, "One request's night": script scene id to module. Each module has
 * mount(ctx, opts), play(ctx, step, opts) and unmount(ctx). prepare() builds the world behind the
 * preload screen.
 */
import s0 from './c0_prologue.js';
import s1 from './c1_world.js';
import s2 from './c2_claim.js';
import s3 from './c3_method.js';
import s4 from './c4_twins.js';
import s5 from './c5_landscape.js';
import s6 from './c6_sim.js';
import s7 from './c7_spare.js';
import s8 from './c8_dial.js';
import { verdictScene as s9, epilogueScene as s10 } from './c9_end.js';
import { buildWorld } from './world2.js';

export const SCENES = { s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10 };

/**
 * Build the world and warm the shaders up.
 * @param {object} ctx Talk context.
 * @param {(k:number, label?:string) => void} progress Preload progress.
 * @returns {Promise<void>} Resolves when ready.
 */
export function prepare(ctx, progress) { return buildWorld(ctx, progress); }
