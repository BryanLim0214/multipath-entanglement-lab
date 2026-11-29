/**
 * Where everything sits in the v3 studio: the bench, the three trays, the paper stand, the time
 * strip, the run cards and the log stand. One place for the numbers, so the pieces, the camera
 * shots and the scene stubs agree. Units are world units; the bench top is at y = 1.
 */

export const BENCH = { w: 26, d: 7, top: 1.0 };
/** Height of every tray surface (the bench top plus the tray slab). */
export const TRAY_Y = 1.1;
/** The three trays, left to right: centre x and z, width (x) and depth (z). */
export const TRAYS = {
  model: { x: -6.6, z: -0.1, w: 6.0, d: 4.8, title: 'Our model' },
  sim: { x: 1.4, z: -0.1, w: 9.2, d: 4.8, title: 'The simulator' },
  change: { x: 9.3, z: -0.1, w: 5.8, d: 4.8, title: 'Our change' },
};
/** The paper's easel at the left end of the bench. */
export const PAPER = { x: -12.0, z: 0.3 };
/** The time strip: 100 slots in 10 windows of 10, floating behind the trays. */
export const STRIP = { y: 2.6, z: -2.5, windows: 10, perWindow: 10, pitch: 0.19, tileW: 0.15, tileH: 0.34, gap: 0.4 };
/** The run cards: a pile at the front right of the bench. */
export const CARDS = { x: 11.8, z: 2.95, count: 30, w: 0.5, h: 0.7 };
/** The log stand: a dark board on legs to the right of the bench. */
export const LOG_STAND = { x: 19, z: -2, w: 6, h: 3.4, y: 2.2 };
/** Where a frontal bar chart stands by default (centre of its base). */
export const BARS_AT = [0, 1.0, 1.3];
