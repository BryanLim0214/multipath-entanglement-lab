// Chapter 04, "Does it survive a quantum simulator?" (Part B, QuNetSim): the three simulated steps, splitting wins when
// tries are scarce (98% vs 31%), then the reversal when messages get lost (28% vs 39%) and the likely reason.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E, clamp01 } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Stage2D, cam2d, Station, Link, Pair, Defs, Kicker, Logo, mixN } from "../kit2d";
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

/** A flat envelope (one message); lost = falls and fades with a cross. */
const Envelope: React.FC<{ x: number; y: number; s?: number; lost?: number }> = ({ x, y, s = 1, lost = 0 }) => (
  <g transform={`translate(${x},${y + 160 * lost}) rotate(${40 * lost}) scale(${s})`} opacity={1 - 0.6 * lost}>
    <rect x={-34} y={-22} width={68} height={44} rx={6} fill={C.white} stroke={C.ink} strokeWidth={5} />
    <path d="M-34,-20 L0,6 L34,-20" fill="none" stroke={C.ink} strokeWidth={5} />
    {lost > 0.05 && (
      <g stroke={C.verm} strokeWidth={8} strokeLinecap="round"><line x1={-18} y1={-18} x2={18} y2={18} /><line x1={-18} y1={18} x2={18} y2={-18} /></g>
    )}
  </g>
);

/** Two bars (one route, split) with values, built in steps. */
const Bars: React.FC<{ x: number; base: number; scale: number; sp: number; mp: number; pSp: number; pMp: number; idp: string; higherBetter?: boolean }> =
  ({ x, base, scale, sp, mp, pSp, pMp, idp }) => (
    <>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <line x1={x - 40} y1={base} x2={x + 520} y2={base} stroke={C.ink} strokeWidth={6} />
        <rect x={x} y={base - scale * sp * pSp} width={200} height={scale * sp * pSp} fill={C.slate} stroke={C.ink} strokeWidth={6} />
        <rect x={x + 280} y={base - scale * mp * pMp} width={200} height={scale * mp * pMp} fill={C.orange} stroke={C.ink} strokeWidth={6} />
      </svg>
      <div style={{ position: "absolute", left: x, top: base - scale * sp - 84, width: 200, textAlign: "center", opacity: pSp }}>
        <T id={`${idp}-sp`} role="title" mono style={{ fontSize: 62, fontWeight: 800 }}>{`${Math.round(100 * sp * pSp)}%`}</T></div>
      <div style={{ position: "absolute", left: x + 280, top: base - scale * mp - 84, width: 200, textAlign: "center", opacity: pMp }}>
        <T id={`${idp}-mp`} role="title" mono style={{ fontSize: 62, fontWeight: 800, color: C.orange }}>{`${Math.round(100 * mp * pMp)}%`}</T></div>
      <div style={{ position: "absolute", left: x - 30, top: base + 14, width: 260, textAlign: "center", opacity: pSp }}>
        <T id={`${idp}-spl`} role="label" style={{ fontSize: 34, fontWeight: 700 }}>one route</T></div>
      <div style={{ position: "absolute", left: x + 250, top: base + 14, width: 260, textAlign: "center", opacity: pMp }}>
        <T id={`${idp}-mpl`} role="label" style={{ fontSize: 34, fontWeight: 700, color: C.orange }}>split</T></div>
    </>
  );

export const ActPartB: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sM = scene("sim"), sW = scene("simwin"), sL = scene("simloss");

  // ---------------- the simulator and its three steps
  const simO = vis(t, sM.vo - 0.3, sM.end + 0.2, 0.4, 0.3);
  const model = vis(t, sM.vo - 0.3, cue("sim", "So does splitting"), 0.3, 0.4);
  const survive = vis(t, cue("sim", "So does splitting"), cue("sim", "Q-Net-Sim") + 0.2, 0.35, 0.35);
  const logo = prog(t, cue("sim", "Q-Net-Sim"), 0.6);
  const steps = [prog(t, cue("sim", "the short pairs"), 0.5), prog(t, cue("sim", "the swap that"), 0.5), prog(t, cue("sim", "the message that"), 0.5)];
  const stepAnim = (i: number) => clamp01((t - [cue("sim", "the short pairs"), cue("sim", "the swap that"), cue("sim", "the message that")][i]) / 1.2);

  // ---------------- tries scarce: two branches, splitting wins
  const winO = vis(t, sW.vo - 0.3, sW.end + 0.2, 0.4, 0.3);
  const served = prog(t, cue("simwin", "requests served"), 0.5);
  const branches = prog(t, cue("simwin", "two separate routes"), 0.8);
  const bMP = prog(t, cue("simwin", "ninety-eight"), 0.9), bSP = prog(t, cue("simwin", "thirty-one"), 0.9);
  const BR: Record<string, [number, number]> = { S: [300, 520], a1: [500, 360], a2: [760, 360], b1: [500, 680], b2: [760, 680], D: [960, 520] };

  // ---------------- lost messages: the reversal and the likely reason
  const lossO = vis(t, sL.vo - 0.3, sL.end + 0.3, 0.4, 0.35);
  const tenLost = prog(t, cue("simloss", "one message in ten"), 0.8);
  const lMP = prog(t, cue("simloss", "twenty-eight"), 0.9), lSP = prog(t, cue("simloss", "thirty-nine"), 0.9);
  const why = prog(t, cue("simloss", "Why the reversal"), 0.6);
  const swapMsg = prog(t, cue("simloss", "A swap only works"), 0.6);
  const longer = prog(t, cue("simloss", "The second route"), 0.8);
  const more = clamp01((t - cue("simloss", "sends more messages")) / 2.4);
  const ruined = prog(t, cue("simloss", "one ruined pair"), 0.5);
  const fails = prog(t, cue("simloss", "fails the whole"), 0.4);
  const guess = prog(t, cue("simloss", "That's our best"), 0.5);
  const lossCam = cam2d([{ t: sL.vo - 0.5, x: 960, y: 520, z: 1.0 }, { t: cue("simloss", "Why the reversal"), x: 960, y: 520, z: 1.0, d: 0.1 }], t);

  return (
    <AbsoluteFill>
      <Paper />

      {simO > 0.01 && (
        <AbsoluteFill style={{ opacity: simO }}>
          <Kicker id="k-b" text="04 · PART B · A QUANTUM NETWORK SIMULATOR" o={1} />
          <Text id="sm-model" x={960} y={430} o={model} size={64}>our model is a simplification</Text>
          <Text id="sm-survive" x={960} y={430} o={survive} size={58}>does splitting survive a quantum network simulator?</Text>
          <div style={{ position: "absolute", left: 960, top: 200, transform: `translateX(-50%) scale(${0.9 + 0.1 * logo})`, opacity: logo,
            display: "flex", alignItems: "center", gap: 26 }}>
            <Logo src="qunetsim.png" h={96} />
            <T id="sm-name" role="title" style={{ fontSize: 72, fontWeight: 850 }}>QuNetSim</T>
          </div>
          <Text id="sm-free" x={960} y={330} o={logo * (1 - steps[0] * 0.0)} size={38} color={C.grey}>free software that simulates every step</Text>
          {[["short pairs", 0], ["the swap", 1], ["a message", 2]].map(([label, i]) => (
            <div key={i as number} style={{ position: "absolute", left: 192 + (i as number) * 528, top: 420, width: 480, height: 360, opacity: steps[i as number],
              transform: `translateY(${(1 - steps[i as number]) * 24}px)`, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 26, boxShadow: `0 12px 0 ${C.ink}` }}>
              <T id={`sm-step${i}`} role="body" style={{ fontSize: 42, fontWeight: 800, margin: "22px 30px 0" }}>{`${(i as number) + 1} · ${label}`}</T>
              <svg width="480" height="250" style={{ position: "absolute", left: 0, top: 96 }}>
                {i === 0 && (<g><Station x={110} y={150} r={40} /><Station x={370} y={150} r={40} />
                  <Pair a={[110, 92]} b={[370, 92]} s={stepAnim(0)} arc={40} /></g>)}
                {i === 1 && (<g><Station x={70} y={170} r={34} /><Station x={240} y={170} r={34} /><Station x={410} y={170} r={34} />
                  <Pair a={[70, 120]} b={[240 - 20 * (1 - stepAnim(1)), 120]} s={1 - stepAnim(1)} arc={30} />
                  <Pair a={[240 + 20 * (1 - stepAnim(1)), 120]} b={[410, 120]} s={1 - stepAnim(1)} arc={30} />
                  <Pair a={[70, 120]} b={[410, 120]} s={stepAnim(1)} arc={70} /></g>)}
                {i === 2 && (<g><Station x={90} y={170} r={34} /><Station x={390} y={170} r={34} />
                  <Envelope x={mixN(120, 360, stepAnim(2))} y={110} s={1.1} /></g>)}
              </svg>
            </div>
          ))}
        </AbsoluteFill>
      )}

      {winO > 0.01 && (
        <AbsoluteFill style={{ opacity: winO }}>
          <Kicker id="k-bw" text="04 · TWO ROUTES · 4 TRIES PER LINK · 4 PAIRS · 20 SEEDS" o={1} />
          <Chip id="bw-served" x={960} y={210} o={served} bg={C.teal} size={40}>now we count requests served (higher is better)</Chip>
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            <g opacity={branches} transform="translate(-40,40)">
              {([["S", "a1"], ["a1", "a2"], ["a2", "D"], ["S", "b1"], ["b1", "b2"], ["b2", "D"]] as [string, string][]).map(([a, b], i) =>
                <Link key={i} a={BR[a]} b={BR[b]} w={16} color={i < 3 ? C.orange : C.teal} />)}
              {Object.entries(BR).map(([k, [x, y]]) => <Station key={k} x={x} y={y} r={k === "S" || k === "D" ? 54 : 40} n={k === "S" || k === "D" ? k : undefined} />)}
              {/* pairs travelling each route, S to D */}
              {branches > 0.5 && [["S", "a1", "a2", "D"], ["S", "b1", "b2", "D"]].map((route, r) => [0, 1, 2].map((k) => {
                const u = ((t - cue("simwin", "two separate routes")) * 0.42 + k / 3 + r * 0.17) % 1;
                const seg = Math.min(2, Math.floor(u * 3)), f = u * 3 - seg;
                const [x0, y0] = BR[route[seg]], [x1, y1] = BR[route[seg + 1]];
                return <circle key={`${r}-${k}`} cx={x0 + (x1 - x0) * f} cy={y0 + (y1 - y0) * f - 34} r={13}
                  fill={r === 0 ? C.orange : C.teal} stroke={C.ink} strokeWidth={4} opacity={Math.min(1, 4 * Math.min(u, 1 - u)) * branches} />;
              }))}
            </g>
          </svg>
          <Bars x={1150} base={720} scale={420} sp={N.pbTwoBranchSPnFourqNine} mp={N.pbTwoBranchMPnFourqNine} pSp={bSP} pMp={bMP} idp="bw" />
        </AbsoluteFill>
      )}

      {lossO > 0.01 && (
        <AbsoluteFill style={{ opacity: lossO }}>
          <Kicker id="k-bl" text={`04 · THE GRID · 1 MESSAGE IN 10 LOST · SERVED: ONE ROUTE ${Math.round(100 * N.pbFourGridSPnVardOne)}%, SPLIT ${Math.round(100 * N.pbFourGridMPnVardOne)}%`} o={1} />
          <Stage2D cam={lossCam}>
            {/* first: ten envelopes, one lost; and the reversed bars */}
            {why < 0.99 && (
              <AbsoluteFill style={{ opacity: 1 - why }}>
                <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
                  {Array.from({ length: 10 }, (_, i) => <Envelope key={i} x={260 + i * 84} y={330} s={prog(t, sL.vo + 0.08 * i, 0.3)} lost={i === 6 ? tenLost : 0} />)}
                </svg>
                <Text id="bl-ten" x={640} y={210} o={tenLost} size={40} color={C.verm}>1 message in 10 is lost</Text>
                <Bars x={1150} base={720} scale={700} sp={N.pbFourGridSPnVardOne} mp={N.pbFourGridMPnVardOne} pSp={lSP} pMp={lMP} idp="bl" />
                <Chip id="bl-rev" x={640} y={620} o={lSP * (1 - why)} bg={C.verm} size={40}>now splitting does worse</Chip>
              </AbsoluteFill>
            )}
            {/* then: why: a short route and a longer second route, and the messages each sends */}
            {why > 0.01 && (
              <AbsoluteFill style={{ opacity: why }}>
                <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
                  <Defs />
                  {/* route 1: 2 links */}
                  <Link a={[340, 360]} b={[1580, 360]} w={18} color={C.orange} />
                  {[340, 960, 1580].map((x, i) => <Station key={i} x={x} y={360} r={50} />)}
                  {[0, 1].map((i) => <Envelope key={i} x={650 + i * 620} y={296} s={swapMsg} />)}
                  {/* route 2: 4 links, longer */}
                  <Link a={[340, 640]} b={[mixN(340, 1580, longer), 640]} w={18} color={C.teal} />
                  {[340, 650, 960, 1270, 1580].map((x, i) => <Station key={i} x={x} y={640} r={50} s={i === 0 ? 1 : longer} />)}
                  {[0, 1, 2, 3].map((i) => <Envelope key={i} x={495 + i * 310} y={560} s={clamp01(more * 4 - i)} lost={i === 2 ? ruined : 0} />)}
                  {fails > 0.01 && (
                    <g transform="translate(1650,540)" opacity={fails}>
                      <rect x={-70} y={-50} width={140} height={100} rx={14} fill="#EFE7D6" stroke={C.ink} strokeWidth={6} />
                      <g stroke={C.verm} strokeWidth={14} strokeLinecap="round"><line x1={-28} y1={-28} x2={28} y2={28} /><line x1={-28} y1={28} x2={28} y2={-28} /></g>
                    </g>
                  )}
                </svg>
                <Text id="bl-short" x={192} y={196} anchor="l" o={swapMsg} size={38} color={C.orange}>route 1 · 2 links · fewer messages</Text>
                <Text id="bl-long" x={192} y={720} anchor="l" o={longer} size={38} color={C.teal}>route 2 · often longer · more messages</Text>
                <Text id="bl-fail" x={1728} y={436} anchor="r" o={fails} size={32} color={C.verm}>request fails</Text>
                <Chip id="bl-guess" x={1290} y={800} o={guess} bg={C.slate} size={36}>our best explanation · not tested separately</Chip>
              </AbsoluteFill>
            )}
          </Stage2D>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
