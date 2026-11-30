// Chapter 06, "What can't we claim?": four limits, each a card that flips in on its spoken words.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Kicker } from "../kit2d";

const LIMITS: [string, string, string, string][] = [
  ["In our planning", "joins always work", "our model only; real swaps can fail", "1"],
  ["pairs don't fade", "pairs don't fade", "inside a window, in our model", "2"],
  ["The simulator", "a rough check", "QuNetSim is not real hardware", "3"],
  ["And everything holds", "only our settings", "these networks, these choices", "4"],
];

export const ActHonest: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const s = scene("limits");
  const o = vis(t, s.vo - 0.4, s.end + 0.3, 0.4, 0.35);
  return (
    <AbsoluteFill>
      <Paper />
      <AbsoluteFill style={{ opacity: o }}>
        <Kicker id="k-h" text="06 · LIMITS" o={1} />
        <div style={{ position: "absolute", left: 192, top: 150, opacity: prog(t, s.vo, 0.5) }}>
          <T id="h-q" role="title" style={{ fontSize: 72, fontWeight: 850 }}>What we can't claim</T>
        </div>
        {LIMITS.map(([c, head, sub, n], i) => {
          const p = prog(t, cue("limits", c), 0.6);
          const flip = 90 * (1 - p);
          return (
            <div key={i} style={{ position: "absolute", left: 192 + (i % 2) * 790, top: 290 + Math.floor(i / 2) * 250, width: 746, height: 210,
              opacity: p > 0.01 ? 1 : 0, transform: `perspective(1400px) rotateX(${flip}deg)`, transformOrigin: "50% 0%",
              background: C.white, border: `6px solid ${C.ink}`, borderRadius: 24, boxShadow: `0 10px 0 ${C.ink}`, display: "flex", alignItems: "center", gap: 28, padding: "0 34px" }}>
              <div style={{ width: 92, height: 92, borderRadius: 46, background: C.slate, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                <T id={`h-n${i}`} role="title" mono style={{ fontSize: 50, fontWeight: 800, color: C.white }}>{n}</T>
              </div>
              <div>
                <T id={`h-h${i}`} role="body" style={{ fontSize: 50, fontWeight: 850 }}>{head}</T>
                <T id={`h-s${i}`} role="label" style={{ fontSize: 29, fontWeight: 600, color: C.grey, marginTop: 6, whiteSpace: "nowrap" }}>{sub}</T>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
