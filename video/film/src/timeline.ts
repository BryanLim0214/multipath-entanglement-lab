// Film timeline: scene order (order.json, shared with the Blender shot scripts), act grouping, and word-level
// cue lookup from timing.json (the real narration timing). Each new act gets a chapter-card beat before it.
import timingJson from "./timing.json";
import orderJson from "./order.json";
import { FPS } from "./theme";

type Word = { w: string; s: number; e: number };
type SceneTiming = { dur: number; speaker: string; words: Word[] };
export const TIMING = timingJson as unknown as Record<string, SceneTiming>;

export type ActId = "open" | "parts" | "split" | "partA" | "partB" | "partC" | "honest" | "agents" | "end";
export const ACT_IDS: ActId[] = ["open", "parts", "split", "partA", "partB", "partC", "honest", "agents", "end"];

const ORDER = orderJson.order as [string, ActId, number][];
export const LEAD_IN = orderJson.lead_in;
export const CHAPTER_GAP = orderJson.chapter_gap;
export const OUTRO = orderJson.outro;

export type SceneSlot = { id: string; act: ActId; start: number; vo: number; dur: number; end: number };

export const SCENES: SceneSlot[] = (() => {
  let t = LEAD_IN;
  let last: ActId | null = null;
  return ORDER.map(([id, act, pause]) => {
    if (last !== null && act !== last) t += CHAPTER_GAP;
    last = act;
    const dur = TIMING[id].dur;
    const slot = { id, act, start: t, vo: t, dur, end: t + dur + pause };
    t = slot.end;
    return slot;
  });
})();

export const TOTAL_S = SCENES[SCENES.length - 1].end + OUTRO;
export const TOTAL_FRAMES = Math.ceil(TOTAL_S * FPS);
export const scene = (id: string) => SCENES.find((s) => s.id === id)!;

// Acts: an act starts CHAPTER_GAP before its first scene (the chapter card), the first act at 0.
export const ACTS: { id: ActId; start: number; end: number }[] = ACT_IDS.map((id, k) => {
  const sc = SCENES.filter((s) => s.act === id);
  const start = k === 0 ? 0 : sc[0].start - CHAPTER_GAP;
  const end = k === ACT_IDS.length - 1 ? TOTAL_S : SCENES.filter((s) => s.act === ACT_IDS[k + 1])[0].start - CHAPTER_GAP;
  return { id, start, end };
});

const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9']/g, "").replace(/'/g, "");

/** Absolute film time (s) when `phrase` starts in scene `id` (nth occurrence, 0-based). Throws if missing. */
export const cue = (id: string, phrase: string, nth = 0): number => {
  const sc = scene(id);
  const words = TIMING[id].words;
  const target = phrase.split(/\s+/).map(norm).filter(Boolean);
  let found = -1;
  for (let i = 0, k = 0; i <= words.length - target.length; i++) {
    let ok = true;
    for (let j = 0; j < target.length; j++) if (norm(words[i + j].w) !== target[j]) { ok = false; break; }
    if (ok) { if (k === nth) { found = i; break; } k++; }
  }
  if (found < 0) throw new Error(`cue not found: ${id} / "${phrase}"`);
  return sc.vo + words[found].s;
};
/** Absolute film time (s) when `phrase` ends. */
export const cueEnd = (id: string, phrase: string, nth = 0): number => {
  const sc = scene(id);
  const words = TIMING[id].words;
  const start = cue(id, phrase, nth) - sc.vo;
  const i = words.findIndex((w) => Math.abs(w.s - start) < 1e-6);
  const n = phrase.split(/\s+/).filter(Boolean).length;
  return sc.vo + words[Math.min(words.length - 1, i + n - 1)].e;
};
