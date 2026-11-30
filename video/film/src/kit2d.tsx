// The 2D infographic kit: paper, stations, links, pair beads, coins, token stacks, the flat chain, bars, stamps,
// printed cards, a 2D camera and the Blender shot player. Everything is a pure function of film time t.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FPS } from "./theme";
import { T } from "./qa";
import { prog, E, clamp01 } from "./anim";

export const mixN = (a: number, b: number, k: number) => a + (b - a) * k;

/** Warm paper with a fine grain, the background of every 2D scene. */
export const Paper: React.FC<{ tint?: string }> = ({ tint = C.paper }) => (
  <AbsoluteFill style={{ background: tint }}>
    <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
      <defs>
        <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="1.4" r="0.7" fill="#000" opacity="0.035" />
          <circle cx="4.6" cy="4.1" r="0.6" fill="#000" opacity="0.03" />
        </pattern>
        <radialGradient id="vig" cx="50%" cy="45%" r="75%">
          <stop offset="70%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.10" />
        </radialGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#grain)" />
      <rect width="1920" height="1080" fill="url(#vig)" />
    </svg>
  </AbsoluteFill>
);

export type Cam2DKey = { t: number; x: number; y: number; z: number; d?: number };
/** A 2D camera: keyframed pan and zoom (eased), with a slow breathing drift so holds never freeze. */
export const cam2d = (keys: Cam2DKey[], t: number) => {
  let cur = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.t) break;
    const p = prog(t, k.t, k.d ?? 1.4, E.camera);
    cur = { t: k.t, x: mixN(cur.x, k.x, p), y: mixN(cur.y, k.y, p), z: mixN(cur.z, k.z, p) };
  }
  const br = 1 + 0.006 * Math.sin(t * 0.37);
  return { x: cur.x + 4 * Math.sin(t * 0.29), y: cur.y + 3 * Math.cos(t * 0.23), z: cur.z * br };
};
/** Stage for 2D content laid out on a 1920x1080 world; the camera looks at (x, y) with zoom z. */
export const Stage2D: React.FC<{ cam: { x: number; y: number; z: number }; children: React.ReactNode }> = ({ cam, children }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0",
      transform: `translate(960px, 540px) scale(${cam.z}) translate(${-cam.x}px, ${-cam.y}px)` }}>
      {children}
    </div>
  </AbsoluteFill>
);

/** A pop-in scale (eased, small overshoot-free settle) from time a. */
export const pop = (t: number, a: number, d = 0.45) => {
  const p = prog(t, a, d, E.enter);
  return p;
};

/** A station: a flat brass disc with a hard ink shadow and its number. */
export const Station: React.FC<{ x: number; y: number; n?: string | number; r?: number; s?: number; glow?: number; dim?: number }> =
  ({ x, y, n, r = 46, s = 1, glow = 0, dim = 0 }) => (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={1 - 0.7 * dim}>
      {glow > 0 && <circle r={r + 22} fill={C.orange} opacity={0.22 * glow} />}
      <circle cy={6} r={r} fill={C.ink} />
      <circle r={r} fill={C.brass} stroke={C.ink} strokeWidth={6} />
      <circle r={r * 0.62} fill="none" stroke="#9E7426" strokeWidth={3} opacity={0.7} />
      {n !== undefined && <text y={r * 0.36} textAnchor="middle" fontFamily="Martian Mono" fontWeight={800} fontSize={r * 0.95} fill={C.ink}>{n}</text>}
    </g>
  );

/** A link between two points: a thick slate cord (draws on with `p`), optionally highlighted orange. */
export const Link: React.FC<{ a: [number, number]; b: [number, number]; p?: number; hl?: number; w?: number; dash?: boolean; color?: string }> =
  ({ a, b, p = 1, hl = 0, w = 14, dash = false, color }) => {
    const x2 = mixN(a[0], b[0], p), y2 = mixN(a[1], b[1], p);
    const col = color ?? (hl > 0.5 ? C.orange : C.slate);
    return (
      <g>
        <line x1={a[0]} y1={a[1]} x2={x2} y2={y2} stroke={C.ink} strokeWidth={w + 8} strokeLinecap="round" />
        <line x1={a[0]} y1={a[1]} x2={x2} y2={y2} stroke={col} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash ? "2 26" : undefined} />
      </g>
    );
  };

/** A short pair: two glowing orange beads, one at each end, joined by a faint arc. s scales both (0 = gone). */
export const Pair: React.FC<{ a: [number, number]; b: [number, number]; s?: number; lift?: number; color?: string; arc?: number }> =
  ({ a, b, s = 1, lift = 0, color = C.orange, arc = 60 }) => {
    if (s <= 0.01) return null;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - arc;
    return (
      <g opacity={Math.min(1, s * 1.4)}>
        <path d={`M${a[0]},${a[1] - lift} Q${mx},${my - lift} ${b[0]},${b[1] - lift}`} fill="none" stroke={color} strokeWidth={5}
          strokeDasharray="10 12" opacity={0.8} />
        {[a, b].map(([x, y], i) => (
          <g key={i} transform={`translate(${x},${y - lift}) scale(${s})`}>
            <circle r={30} fill={color} opacity={0.22} />
            <circle cy={4} r={17} fill={C.ink} />
            <circle r={17} fill={color} stroke={C.ink} strokeWidth={5} />
            <circle cx={-5} cy={-6} r={5} fill="#FFF" opacity={0.7} />
          </g>
        ))}
      </g>
    );
  };

/** A flat coin seen face-on (heads: two linked rings; tails: a cross). spin in [0,1) squashes it horizontally. */
export const Coin: React.FC<{ x: number; y: number; r?: number; heads?: boolean; spin?: number; s?: number; loaded?: number }> =
  ({ x, y, r = 46, heads = true, spin = 0, s = 1, loaded = 0 }) => {
    const sx = Math.max(0.06, Math.abs(Math.cos(spin * Math.PI * 2)));
    const face = Math.cos(spin * Math.PI * 2) >= 0 ? heads : !heads;
    return (
      <g transform={`translate(${x},${y}) scale(${s * sx},${s})`}>
        <circle cy={6} r={r} fill={C.ink} />
        <circle r={r} fill="#D9A84E" stroke={C.ink} strokeWidth={6} />
        <circle r={r * 0.8} fill="none" stroke="#9E7426" strokeWidth={3} strokeDasharray="3 6" />
        {face ? (
          <g fill="none" stroke="#7E5A1A" strokeWidth={r * 0.1}>
            <circle cx={-r * 0.2} r={r * 0.32} /><circle cx={r * 0.2} r={r * 0.32} />
          </g>
        ) : (
          <g stroke="#7E5A1A" strokeWidth={r * 0.12} strokeLinecap="round">
            <line x1={-r * 0.3} y1={-r * 0.3} x2={r * 0.3} y2={r * 0.3} /><line x1={-r * 0.3} y1={r * 0.3} x2={r * 0.3} y2={-r * 0.3} />
          </g>
        )}
        {loaded > 0 && <circle cx={r * 0.45} cy={r * 0.45} r={r * 0.16 * loaded} fill={C.ink} />}
      </g>
    );
  };

/** A flat token (one short pair in a stack), drawn as an ellipse with a hard shadow. used = orange, spare = paper. */
export const Token: React.FC<{ x: number; y: number; used?: boolean; o?: number; rx?: number }> = ({ x, y, used = false, o = 1, rx = 68 }) => (
  <g transform={`translate(${x},${y})`} opacity={o}>
    <ellipse cy={7} rx={rx} ry={rx * 0.32} fill={C.ink} />
    <ellipse rx={rx} ry={rx * 0.32} fill={used ? C.orange : C.white} stroke={C.ink} strokeWidth={6} />
  </g>
);

/** Hatched fill definition for losses (use fill="url(#hatchV)"). Put once per SVG. */
export const Defs: React.FC = () => (
  <defs>
    <pattern id="hatchV" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="14" height="14" fill={C.vermSoft} /><rect width="5" height="14" fill={C.verm} />
    </pattern>
    <pattern id="hatchT" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="14" height="14" fill={C.tealSoft} /><rect width="5" height="14" fill={C.teal} />
    </pattern>
  </defs>
);

/** A rubber stamp impression that slams in at time a (scale from 1.4 to 1, a quick fade in). */
export const Stamp: React.FC<{ t: number; a: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number; id: string }> =
  ({ t, a, x, y, text, color = C.verm, rot = -8, size = 72, id }) => {
    if (t < a) return null;
    const p = prog(t, a, 0.18, E.enter);
    const sc = 1.45 - 0.45 * p;
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${sc})`, opacity: clamp01(p * 1.6) }}>
        <T id={id} role="title" style={{ fontSize: size, fontWeight: 900, fontStretch: "88%", color, border: `9px solid ${color}`, borderRadius: 18,
          padding: "4px 26px 10px", letterSpacing: 2, whiteSpace: "nowrap", mixBlendMode: "multiply" }}>{text}</T>
      </div>
    );
  };

/** Big number that counts up to its exact value (no overshoot). */
export const BigNum: React.FC<{ t: number; a: number; value: number; suffix?: string; color?: string; size?: number; id: string; d?: number }> =
  ({ t, a, value, suffix = "", color = C.ink, size = 150, id, d = 0.9 }) => {
    const v = Math.round(value * prog(t, a, d, E.enter));
    return <T id={id} role="title" mono style={{ fontSize: size, fontWeight: 800, color, lineHeight: 1, whiteSpace: "nowrap" }}>{`${v}${suffix}`}</T>;
  };

/** Plays a rendered Blender shot (an image sequence in public/shots/<name>/f0001.jpg ...) that starts at film time t0. */
export const Shot: React.FC<{ name: string; t: number; t0: number; frames: number; style?: React.CSSProperties }> = ({ name, t, t0, frames, style }) => {
  const fr = Math.max(1, Math.min(frames, Math.round((t - t0) * FPS) + 1));
  return <Img src={staticFile(`shots/${name}/f${String(fr).padStart(4, "0")}.jpg`)} style={{ position: "absolute", inset: 0, width: 1920, height: 1080, ...style }} />;
};

/** Screen position of a Blender anchor at film time t (from film/src/shots/<name>.json). */
export const anchorAt = (data: { t0: number; fps: number; pos: Record<string, number[][]> }, key: string, t: number) => {
  const arr = data.pos[key];
  const i = Math.max(0, Math.min(arr.length - 1, Math.round((t - data.t0) * data.fps)));
  return { x: arr[i][0], y: arr[i][1] };
};

/** A dark label chip (for labels over 3D), with an optional leader line down to the object. */
export const Tag: React.FC<{ id: string; x: number; y: number; o: number; text: React.ReactNode; accent?: string; lead?: number; size?: number }> =
  ({ id, x, y, o, text, accent, lead = 0, size = 36 }) => {
    if (o <= 0.01) return null;
    return (
      <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `translate(-50%, -100%) translateY(${(1 - o) * 10}px)` }}>
        <T id={id} role="label" style={{ fontSize: size, fontWeight: 700, color: C.white, background: accent ?? "rgba(21,24,30,0.92)", padding: "12px 22px 14px",
          borderRadius: 14, whiteSpace: "nowrap", boxShadow: "0 6px 0 #000" }}>{text}</T>
        {lead > 0 && <div style={{ position: "absolute", left: "50%", top: "100%", width: 4, height: lead, marginLeft: -2, background: accent ?? C.white }} />}
      </div>
    );
  };

/** Small mono kicker text (chapter context), top-left of a scene. */
export const Kicker: React.FC<{ id: string; text: string; o: number; dark?: boolean }> = ({ id, text, o, dark }) => (
  <div style={{ position: "absolute", left: 192, top: 118, opacity: o }}>
    <T id={id} role="label" mono style={{ fontSize: 30, letterSpacing: 2, color: dark ? "#E7DCCB" : C.grey, whiteSpace: "nowrap" }}>{text}</T>
  </div>
);

/** A logo image from public/img (real logos only, to name the real tool). */
export const Logo: React.FC<{ src: string; h: number; style?: React.CSSProperties }> = ({ src, h, style }) => (
  <Img src={staticFile(`img/${src}`)} style={{ height: h, width: "auto", ...style }} />
);
