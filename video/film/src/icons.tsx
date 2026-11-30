// Animated icon tiles (Lucide icons, ISC license) that replace static bullet lists.
// Each tile pops in on its spoken cue, the current one is highlighted, and the icon keeps a gentle idle motion.
import React from "react";
import type { LucideIcon } from "lucide-react";
import { T } from "./qa";
import { C } from "./theme";
import { prog } from "./anim";

export type Tile = { id: string; Icon: LucideIcon; label: string; sub?: string; at: number; color?: string };

export const IconTiles: React.FC<{ t: number; tiles: Tile[]; dark?: boolean; w?: number; gap?: number; until?: number; previewAt?: number }> = ({ t, tiles, dark = false, w = 344, gap = 28, until = Infinity, previewAt }) => {
  const cur = tiles.reduce((k, x, i) => (t >= x.at - 0.15 ? i : k), -1);
  return (
    <div style={{ display: "flex", gap, alignItems: "stretch" }}>
      {tiles.map((x, i) => {
        const p = prog(t, x.at - 0.15, 0.55);
        const pre = previewAt !== undefined ? 0.3 * prog(t, previewAt, 0.6) : 0;   // all tiles visible faintly first, then lit on cue
        const pop = p < 1 ? (previewAt !== undefined ? 0.97 + 0.03 * p : 0.85 + 0.15 * p) + 0.06 * Math.sin(p * Math.PI) : 1;
        const active = i === cur && t < until;
        const col = x.color ?? C.orange;
        const bob = Math.sin(t * 1.6 + i) * 3;
        return (
          <div key={x.id} style={{ width: w, opacity: Math.max(pre, p * (active || cur < 0 || t >= until ? 1 : 0.62)), transform: `translateY(${(1 - Math.max(p, pre > 0 ? 1 : 0)) * 26}px) scale(${pop * (active ? 1.03 : 1)})`,
            background: dark ? "rgba(255,255,255,0.05)" : "#FFFFFF", borderRadius: 22, padding: "26px 24px 22px",
            border: `2px solid ${active ? col : dark ? "rgba(255,255,255,0.10)" : "rgba(20,20,19,0.08)"}`,
            boxShadow: active ? `0 20px 50px ${dark ? "rgba(0,0,0,0.5)" : "rgba(20,20,19,0.18)"}` : "none" }}>
            <div style={{ width: 92, height: 92, borderRadius: 46, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center",
              transform: `translateY(${bob}px) rotate(${active ? Math.sin(t * 2.2) * 4 : 0}deg)` }}>
              <x.Icon size={52} color={col} strokeWidth={2.2} />
            </div>
            <T id={`it-${x.id}`} role="body" style={{ color: dark ? "#F4EFE6" : C.ink, fontWeight: 720, fontSize: 42, lineHeight: 1.12, marginTop: 18 }}>{x.label}</T>
            {x.sub && <T id={`it-s-${x.id}`} role="label" style={{ color: dark ? "#BDB6AA" : "#5C574E", marginTop: 8 }}>{x.sub}</T>}
          </div>
        );
      })}
    </div>
  );
};
