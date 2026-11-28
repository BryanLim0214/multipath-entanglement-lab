/**
 * Scene registry: script scene id to module. Each module has mount(ctx, opts), play(ctx, step,
 * opts) and unmount(ctx).
 */
import s0 from './s0_open.js';
import s1 from './s1_thread.js';
import s2 from './s2_world.js';
import s3 from './s3_question.js';
import s4 from './s4_rebuild.js';
import s5 from './s5_twins.js';
import { landscapeScene as s6, readingsScene as s7 } from './s6_landscape.js';
import s8 from './s8_sim.js';
import s9 from './s9_spare.js';
import s10 from './s10_dial.js';
import { verdictScene as s11, creditsScene as s12 } from './s11_end.js';

export const SCENES = { s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12 };
