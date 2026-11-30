// Chapter 05, "Can a small change close the gap?" (Part C, our extension): the gap, the sharing limit as a padlock on
// half a link's pairs, our rule (open it on the last chance), the prediction written first, and the result and surprise.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Token, Defs, Kicker } from "../kit2d";
import NUM from "../numbers.json";

const N = NUM as Record<string, number>;

const Text: React.FC<{ id: string; x: number; y: number; o: number; children: React.ReactNode; color?: string; size?: number; anchor?: "c" | "l" | "r"; weight?: number }> =
  ({ id, x, y, o, children, color = C.ink, size = 48, anchor = "c", weight = 750 }) => o > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y, opacity: o,
      transform: `${anchor === "c" ? "translateX(-50%)" : anchor === "r" ? "translateX(-100%)" : ""} translateY(${(1 - o) * 12}px)` }}>
      <T id={id} role="body" style={{ fontSize: size, fontWeight: weight, color, whiteSpace: "nowrap" }}>{children}</T>
    </div>
  ) : null;

const Chip: React.FC<{ id: string; x: number; y: number; o: number; children: React.ReactNode; bg?: string; size?: number }> =
  ({ id, x, y, o, children, bg = C.ink, size = 40 }) => o > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `translate(-50%,-50%) scale(${0.92 + 0.08 * o})` }}>
      <T id={id} role="label" style={{ fontSize: size, fontWeight: 750, color: C.white, background: bg, padding: "14px 28px 16px", borderRadius: 16,
        whiteSpace: "nowrap", boxShadow: `0 7px 0 ${C.ink}` }}>{children}</T>
    </div>
  ) : null;

/** A flat brass padlock; open in [0,1] lifts and swings the shackle. */
const Padlock: React.FC<{ x: number; y: number; s?: number; open?: number; o?: number }> = ({ x, y, s = 1, open = 0, o = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <g transform={`translate(${open * 34},${-open * 36}) rotate(${open * 28}, 34, 0)`}>
      <path d="M-34,0 V-46 A34,34 0 0 1 34,-46 V0" fill="none" stroke={C.ink} strokeWidth={22} strokeLinecap="round" />
      <path d="M-34,0 V-46 A34,34 0 0 1 34,-46 V0" fill="none" stroke="#9AA3AE" strokeWidth={12} strokeLinecap="round" />
    </g>
    <rect x={-62} y={-6} width={124} height={104} rx={18} fill={C.ink} transform="translate(0,6)" />
    <rect x={-62} y={-6} width={124} height={104} rx={18} fill={C.brass} stroke={C.ink} strokeWidth={7} />
    <circle cx={0} cy={36} r={12} fill={C.ink} /><rect x={-5} y={40} width={10} height={26} rx={4} fill={C.ink} />
  </g>
);

export const ActPartC: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sL = scene("lock"), sP = scene("predict"), sR = scene("resultC");

  // ---------------- the gap, then the rule and the padlock
  const lockO = vis(t, sL.vo - 0.3, sP.end + 0.2, 0.4, 0.3);
  const gap = vis(t, sL.vo - 0.2, cue("lock", "It has a rule"), 0.4, 0.4);
  const gq = prog(t, sL.vo, 0.8), gb = prog(t, cue("lock", "behind the best"), 0.8);
  const stack = prog(t, cue("lock", "a route may give"), 0.6);
  const half = prog(t, cue("lock", "at most half"), 0.5);
  const lockIn = prog(t, cue("lock", "padlock"), 0.4);
  const saving = prog(t, cue("lock", "saving room"), 0.5);
  // predict: last chance -> the padlock opens; the prediction sealed in an envelope, two dates
  const last = prog(t, cue("predict", "last chance"), 0.5);
  const openL = prog(t, cue("predict", "open the padlock"), 0.6, E.camera);
  const env = prog(t, cue("predict", "wrote down a prediction"), 0.7);
  const dates = prog(t, cue("predict", "We saved it"), 0.6);
  const toRight = prog(t, cue("predict", "Before running"), 0.9, E.camera);   // the stack slides left to make room for the envelope

  // ---------------- result and surprise
  const resO = vis(t, sR.vo - 0.3, sR.end + 0.3, 0.4, 0.35);
  const b48 = prog(t, cue("resultC", "Requests turned away"), 0.8), b25 = prog(t, cue("resultC", "to twenty-five"), 0.9);
  const b9 = prog(t, cue("resultC", "fell to nine"), 0.9), b7 = prog(t, cue("resultC", "best planner's seven"), 0.8);
  const helped = prog(t, cue("resultC", "exception helped"), 0.4), cost = prog(t, cue("resultC", "the bigger cost"), 0.5);
  const BARS = [
    { k: "brMPHeuqFive", p: b48, x: 330, col: C.slate, lab: ["quick planner", "(old rule)"] },
    { k: "brMPHeuDeadqFive", p: b25, x: 680, col: C.teal, lab: ["our rule", "(last chance)"] },
    { k: "brMPHeuDoneqFive", p: b9, x: 1030, col: "#0E5E5A", lab: ["no padlock", "at all"] },
    { k: "brMPILPqFive", p: b7, x: 1380, col: C.white, lab: ["best planner", ""] },
  ];
  const BASE = 740, SC = 780;
  const sx = 960 - 480 * toRight;

  return (
    <AbsoluteFill>
      <Paper />
      {lockO > 0.01 && (
        <AbsoluteFill style={{ opacity: lockO }}>
          <Kicker id="k-c" text={gap > 0.5 ? "05 · PART C · REQUESTS TURNED AWAY (LOWER IS BETTER) · q = 1/2" : "05 · PART C · OUR EXTENSION"} o={1} />
          {/* the gap between the quick and the best planner (q = 1/2, splitting allowed) */}
          {gap > 0.01 && (
            <AbsoluteFill style={{ opacity: gap }}>
              <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
                <line x1={500} y1={740} x2={1420} y2={740} stroke={C.ink} strokeWidth={6} />
                <rect x={620} y={740 - 780 * N.brMPHeuqFive * gq} width={220} height={780 * N.brMPHeuqFive * gq} fill={C.slate} stroke={C.ink} strokeWidth={6} />
                <rect x={1080} y={740 - 780 * N.brMPILPqFive * gb} width={220} height={780 * N.brMPILPqFive * gb} fill={C.white} stroke={C.ink} strokeWidth={6} />
                <line x1={860} y1={740 - 780 * N.brMPHeuqFive} x2={1290} y2={740 - 780 * N.brMPHeuqFive} stroke={C.verm} strokeWidth={5} strokeDasharray="12 10" opacity={gb} />
              </svg>
              <Text id="c-q48" x={730} y={740 - 780 * N.brMPHeuqFive - 84} o={gq} size={62}>{`${Math.round(100 * N.brMPHeuqFive)}%`}</Text>
              <Text id="c-b7" x={1190} y={740 - 780 * N.brMPILPqFive - 84} o={gb} size={62}>{`${Math.round(100 * N.brMPILPqFive)}%`}</Text>
              <Text id="c-ql" x={730} y={756} o={gq} size={36}>quick planner</Text>
              <Text id="c-bl" x={1190} y={756} o={gb} size={36}>best planner</Text>
              <Text id="c-gap" x={960} y={196} o={gb} size={40} color={C.verm}>why is the quick planner so far behind?</Text>
            </AbsoluteFill>
          )}
          {/* the rule: a link whose weakest link has 4 pairs may give one request at most 2; the other 2 are padlocked */}
          {stack > 0.01 && (
            <AbsoluteFill style={{ opacity: stack }}>
              <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
                <Defs />
                <g transform={`translate(${sx},540) scale(1.35) translate(${-sx},-540)`}>
                {[0, 1, 2, 3].map((k) => {
                  const lockedPart = k >= 2;
                  const avail = !lockedPart || openL > 0.5;
                  return <Token key={k} x={sx} y={640 - k * 62} used={avail && half > 0.5} o={1} rx={110} />;
                })}
                {half > 0.01 && (
                  <rect x={sx - 150} y={430 - 34} width={300} height={136} rx={24} fill="none" stroke={C.ink} strokeWidth={6} strokeDasharray="14 10" opacity={half * (1 - openL)} />
                )}
                <Padlock x={sx + 210} y={460} s={1.05 * lockIn} open={openL} o={lockIn} />
                </g>
              </svg>
              <Text id="c-w" x={sx} y={738} o={stack} size={34}>this route's weakest link: 4 pairs</Text>
              <Text id="c-half" x={sx - 260} y={606} anchor="r" o={half * (1 - openL)} size={40} color={C.orange}>this request: at most 2</Text>
              <Text id="c-room" x={sx - 260} y={440} anchor="r" o={saving * (1 - openL)} size={40} color={C.grey}>locked: saved for others</Text>
              <Chip id="c-last" x={sx} y={240} o={last} bg={C.orange} size={40}>a request's last chance</Chip>
              <Text id="c-open" x={sx - 260} y={520} anchor="r" o={openL * (1 - env) * (1 - toRight)} size={40} color={C.teal}>our rule: all 4 available</Text>
            </AbsoluteFill>
          )}
          {/* the prediction, sealed, and the two dates */}
          {env > 0.01 && (
            <div style={{ position: "absolute", left: 968, top: 300, width: 740, boxSizing: "border-box", opacity: env, transform: `translateY(${(1 - env) * 30}px) rotate(${1.5 * env}deg)`,
              background: "#EFE7D6", border: `6px solid ${C.ink}`, borderRadius: 18, padding: "30px 38px", boxShadow: `0 12px 0 ${C.ink}` }}>
              <T id="c-pred-k" role="label" mono style={{ fontSize: 26, color: C.grey, whiteSpace: "nowrap" }}>PREDICTION · WRITTEN FIRST</T>
              <T id="c-pred" role="body" style={{ fontSize: 44, fontWeight: 800, marginTop: 14, lineHeight: 1.18 }}>
                at least 3 percentage points fewer requests turned away</T>
              <div style={{ display: "flex", gap: 22, marginTop: 26, opacity: dates }}>
                <T id="c-d1" role="label" mono style={{ fontSize: 28, whiteSpace: "nowrap", fontWeight: 700, color: C.white, background: C.ink, padding: "10px 18px", borderRadius: 10 }}>saved Nov 17</T>
                <T id="c-d2" role="label" mono style={{ fontSize: 28, whiteSpace: "nowrap", fontWeight: 700, color: C.ink, background: C.white, border: `4px solid ${C.ink}`, padding: "6px 16px", borderRadius: 10 }}>first result Nov 18</T>
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}

      {resO > 0.01 && (
        <AbsoluteFill style={{ opacity: resO }}>
          <Kicker id="k-cr" text="05 · REQUESTS TURNED AWAY (LOWER IS BETTER) · q = 1/2 · SAME 30 SEEDS" o={1} />
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            <line x1={280} y1={BASE} x2={1660} y2={BASE} stroke={C.ink} strokeWidth={6} />
            {BARS.map((b, i) => (
              <rect key={i} x={b.x} y={BASE - SC * N[b.k] * b.p} width={210} height={Math.max(0, SC * N[b.k] * b.p)} fill={b.col} stroke={C.ink} strokeWidth={6}
                opacity={b.p > 0.01 ? 1 : 0} />
            ))}
            {b25 > 0.3 && (
              <g opacity={b25}>
                <line x1={545} y1={BASE - SC * N.brMPHeuqFive} x2={680} y2={BASE - SC * N.brMPHeuDeadqFive} stroke={C.teal} strokeWidth={6} strokeDasharray="10 8" />
              </g>
            )}
          </svg>
          {BARS.map((b, i) => (
            <React.Fragment key={i}>
              <Text id={`cr-v${i}`} x={b.x + 105} y={BASE - SC * N[b.k] - 82} o={b.p} size={60} color={b.col === C.white ? C.ink : b.col === C.slate ? C.ink : b.col}>
                {`${Math.round(100 * N[b.k] * b.p)}%`}</Text>
              <Text id={`cr-l${i}`} x={b.x + 105} y={BASE + 14} o={b.p} size={32}>{b.lab[0]}</Text>
              {b.lab[1] && <Text id={`cr-m${i}`} x={b.x + 105} y={BASE + 54} o={b.p} size={28} color={C.grey}>{b.lab[1]}</Text>}
            </React.Fragment>
          ))}
          <Chip id="cr-23" x={640} y={236} o={b25 * (1 - b9)} bg={C.teal} size={38}>
            {`${Math.round(100 * (N.brMPHeuqFive - N.brMPHeuDeadqFive))} points fewer · prediction held`}</Chip>
          <Chip id="cr-surprise" x={1180} y={236} o={b9 * (1 - helped)} bg="#0E5E5A" size={38}>the surprise: no padlock at all</Chip>
          <Chip id="cr-cost" x={960} y={236} o={helped} bg={C.ink} size={40}>the exception helped · the padlock itself was the bigger cost</Chip>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
