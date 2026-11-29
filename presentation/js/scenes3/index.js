/**
 * Scene registry for v3, "How we checked it": script scene id to module. Each module has
 * mount(ctx, opts), play(ctx, step, opts) and unmount(ctx). prepare() builds the studio behind the
 * preload screen.
 */
import s0 from './c00_why.js';
import s1 from './c01_request.js';
import s2 from './c02_setup.js';
import s3 from './c03_time.js';
import s4 from './c04_window.js';
import s5 from './c05_methods.js';
import s6 from './c06_swap.js';
import s7 from './c07_partb.js';
import s8 from './c08_change.js';
import s9 from './c09_checks.js';
import s10 from './c10_ai.js';
import s11 from './c11_end.js';
import { buildStudio } from './world3.js';

export const SCENES = { s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11 };

/**
 * Build the studio and warm the shaders up.
 * @param {object} ctx Talk context.
 * @param {(k:number, label?:string) => void} progress Preload progress.
 * @returns {Promise<void>} Resolves when ready.
 */
export function prepare(ctx, progress) { return buildStudio(ctx, progress); }
