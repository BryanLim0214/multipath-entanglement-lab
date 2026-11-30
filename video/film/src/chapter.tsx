// Chapter cards, titled as questions; each signposts what a grader looks for (Part A, B, C, limits, AI use).
// Branded transition: a coin rolls in and the card opens out of it as a circle; at the end it closes back into it.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { T } from "./qa";
import { C, FPS } from "./theme";
import { prog, E } from "./anim";
import { ACTS, CHAPTER_GAP } from "./timeline";

const CH: Record<string, [string, string, string]> = {
  parts: ["01", "What is a quantum network made of?", "stations · links · pairs · time"],
  split: ["02", "Why would anyone split a request?", "the problem · the paper's claim"],
  partA: ["03", "Did the paper's claim hold up?", "Part A · our rebuild of the model"],
  partB: ["04", "Does it survive a quantum simulator?", "Part B · QuNetSim"],
  partC: ["05", "Can a small change close the gap?", "Part C · our extension"],
  honest: ["06", "What can't we claim?", "limitations"],
  agents: ["07", "How did two students build this?", "AI agents · our rules · our checks"],
};
const ORDER = Object.keys(CH);

export const Chapter: React.FC<{ act: string; t0: number }> = ({ act, t0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const ch = CH[act];
  if (!ch) return null;
  const a = ACTS.find((x) => x.id === act)!.start;
  const b = a + CHAPTER_GAP;
  if (t < a || t > b + 0.05) return null;
  const open = prog(t, a, 0.55, E.camera);
  const close = prog(t, b - 0.45, 0.45, E.exit);
  const r = 2300 * open * (1 - close);
  const cx = 240 + 1440 * prog(t, a, CHAPTER_GAP, E.linear), cy = 900;
  const k = ORDER.indexOf(act);
  const tp = prog(t, a + 0.25, 0.6, E.enter);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: C.ink, clipPath: `circle(${r}px at ${cx}px ${cy}px)` }}>
        <div style={{ position: "absolute", left: 192, top: 300, width: 1536 }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 34 }}>
            {ORDER.map((id, i) => (
              <div key={id} style={{ width: 120, height: 8, borderRadius: 4, background: i < k ? C.slate : i === k ? C.orange : "rgba(242,237,227,0.16)" }} />
            ))}
          </div>
          <T id={`ch-n-${act}`} role="label" mono style={{ color: C.orange, letterSpacing: 3, fontSize: 34 }}>CHAPTER {ch[0]}</T>
          <T id={`ch-t-${act}`} role="title" style={{ color: C.white, fontWeight: 820, fontStretch: "90%", fontSize: 100, lineHeight: 1.02, marginTop: 14,
            opacity: tp, transform: `translateY(${(1 - tp) * 24}px)` }}>{ch[1]}</T>
          <T id={`ch-s-${act}`} role="label" mono style={{ color: "#D9D3C7", marginTop: 26, fontSize: 32, opacity: prog(t, a + 0.6, 0.5) }}>{ch[2]}</T>
        </div>
      </AbsoluteFill>
      {/* the coin that rolls through and carries the circle */}
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${cx},${cy}) rotate(${(t - a) * 360})`} opacity={open < 1 || close > 0 ? 1 : 0.9}>
          <circle cy={6} r={60} fill="#000" opacity={0.5} />
          <circle r={60} fill="#D9A84E" stroke={C.ink} strokeWidth={7} />
          <g fill="none" stroke="#7E5A1A" strokeWidth={6}><circle cx={-12} r={19} /><circle cx={12} r={19} /></g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
