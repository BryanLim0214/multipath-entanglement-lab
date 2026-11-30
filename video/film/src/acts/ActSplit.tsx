// Chapter 02, "Why would anyone split a request?": the chain (Blender shots chain_a, chain_b around the 2D stacks),
// Toy 1 (three routes, weakest links 2, 2, 1; split 2 + 2), and the paper's claim (27% vs 42%).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Stage2D, cam2d, Station, Link, Pair, Defs, Token, Shot, Tag, anchorAt, Kicker, Logo, mixN } from "../kit2d";
import chainA from "../shots/chain_a.json";
import chainB from "../shots/chain_b.json";

type ShotData = { t0: number; fps: number; pos: Record<string, number[][]> };
const CA = chainA as ShotData, CB = chainB as ShotData;
const nA = CA.pos.LinkA.length, nB = CB.pos.LinkA.length;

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

// Toy 1 layout: station 1 left, 5 right; 2 top, 3 bottom, 4 middle
const TP: Record<number, [number, number]> = { 1: [520, 520], 2: [960, 300], 3: [960, 740], 4: [960, 520], 5: [1400, 520] };

export const ActSplit: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sC = scene("chain"), sY = scene("toy"), sK = scene("claim");

  // ---------------- the chain: 3D A, then the 2D stacks, then 3D B
  const aEnd = CA.t0 + nA / FPS, bStart = CB.t0;
  const in3dA = t < aEnd, in3dB = t >= bStart && t < sC.end + 0.1;
  const stacksO = vis(t, aEnd - 0.25, bStart + 0.25, 0.3, 0.3);
  const stackIn = [prog(t, cue("chain", "five"), 0.5), prog(t, cue("chain", "two", 0), 0.5), prog(t, cue("chain", "four short pairs"), 0.5)];
  const used1 = prog(t, cue("chain", "After two long pairs"), 0.5), used2 = prog(t, cue("chain", "long pairs") + 0.3, 0.5);
  const empty = prog(t, cue("chain", "the middle link"), 0.4);
  const two = prog(t, cue("chain", "deliver two"), 0.6);
  const stackCam = cam2d([{ t: aEnd - 0.3, x: 900, y: 560, z: 0.88 }, { t: cue("chain", "the middle link"), x: 950, y: 540, z: 0.96, d: 1.6 }], t);
  const counts = [5, 2, 4];
  // "every long pair needs one short pair from every link": an arc 6 to 2, and one short pair taken from each link
  const needO = vis(t, cue("chain", "Every long pair"), cue("chain", "five") - 0.1, 0.4, 0.35);
  const needArc = prog(t, cue("chain", "Every long pair"), 0.9, E.enter);
  const needTake = [0, 1, 2].map((i) => prog(t, cue("chain", "one short pair") + 0.25 * i, 0.45, E.enter));
  const SX = [520, 900, 1280];

  // ---------------- Toy 1
  const toyO = vis(t, sY.vo - 0.3, sY.end + 0.3, 0.4, 0.35);
  const routeIn = [prog(t, cue("toy", "Three routes"), 0.5), prog(t, cue("toy", "Three routes") + 0.25, 0.5), prog(t, cue("toy", "Three routes") + 0.5, 0.5)];
  const wl = [prog(t, cue("toy", "two,", 0), 0.4), prog(t, cue("toy", "two,", 1), 0.4), prog(t, cue("toy", "one."), 0.4)];
  const noOne = vis(t, cue("toy", "No single route"), cue("toy", "But two of them"), 0.3, 0.3);
  const split = prog(t, cue("toy", "split the request"), 0.7);
  const fits = prog(t, cue("toy", "it fits"), 0.4);
  const toyCam = cam2d([{ t: sY.vo - 0.5, x: 960, y: 520, z: 1.0 }, { t: cue("toy", "split the request"), x: 960, y: 520, z: 1.06, d: 1.6 }], t);
  const routes: [number, number, number, number, number][] = [[2, 2, 2, 0, 0], [3, 2, 2, 0, 0], [4, 1, 1, 0, 0]];   // middle, cap1, cap2

  // ---------------- the paper's claim
  const claimO = vis(t, sK.vo - 0.3, sK.end + 0.3, 0.4, 0.35);
  const card = prog(t, cue("claim", "twenty twenty-four paper"), 0.7);
  const planner = vis(t, cue("claim", "A planner decides"), sK.end + 0.3, 0.35, 0.3);
  const bar27 = prog(t, cue("claim", "twenty-seven percent"), 0.9), bar42 = prog(t, cue("claim", "forty-two percent"), 0.9);
  const check = prog(t, cue("claim", "We set out"), 0.5);

  return (
    <AbsoluteFill>
      <Paper />
      {/* 3D chain, part A */}
      {in3dA && t >= sC.vo - 2 && (
        <AbsoluteFill>
          <Shot name="chain_a" t={t} t0={CA.t0} frames={nA} />
          <Tag id="ch-route" x={anchorAt(CA, "LinkB", t).x} y={anchorAt(CA, "LinkB", t).y - 90} o={vis(t, cue("chain", "works like a chain") - 0.2, aEnd, 0.3, 0.2)}
            text="one route = one chain" />
        </AbsoluteFill>
      )}
      {/* 2D stacks */}
      {stacksO > 0.01 && (
        <AbsoluteFill style={{ opacity: stacksO }}>
          <Paper />
          <Kicker id="k-split" text="02 · ONE ROUTE · THREE LINKS · ILLUSTRATIVE NUMBERS" o={1} />
          <Stage2D cam={stackCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <Defs />
              {needO > 0.01 && (
                <g opacity={needO}>
                  <path d={`M${SX[0] - 120},640 Q${SX[1]},${640 - 420} ${SX[2] + 120},640`} fill="none" stroke={C.orange} strokeWidth={10} strokeLinecap="round"
                    strokeDasharray="1700" strokeDashoffset={1700 * (1 - needArc)} />
                  {[0, 1, 2].map((i) => (
                    <g key={i} transform={`translate(${SX[i]},${mixN(640, 470, needTake[i])})`} opacity={needTake[i]}>
                      <circle r={30} fill={C.orange} stroke={C.ink} strokeWidth={6} />
                      <path d={`M0,40 v ${60 * needTake[i]}`} stroke={C.ink} strokeWidth={5} strokeDasharray="6 8" />
                    </g>
                  ))}
                </g>
              )}
              {/* the chain: two heavy links and a thin one, looped around stations 6 and 2 */}
              {[SX[0], SX[2]].map((x, i) => (
                <g key={i} transform={`translate(${x},700)`}>
                  <rect x={-180} y={-52} width={360} height={104} rx={52} fill="none" stroke={C.ink} strokeWidth={40} />
                  <rect x={-180} y={-52} width={360} height={104} rx={52} fill="none" stroke={C.slate} strokeWidth={26} />
                </g>
              ))}
              <rect x={SX[1] - 250} y={687} width={500} height={26} rx={13} fill={C.ink} />
              <rect x={SX[1] - 244} y={693} width={488} height={14} rx={7} fill={C.verm} />
              <Station x={SX[0] - 120} y={700} r={52} n={6} />
              <Station x={SX[2] + 120} y={700} r={52} n={2} />
              {/* long pairs: a band through the two bottom rows */}
              <rect x={SX[0] - 110} y={540} width={SX[2] - SX[0] + 220} height={108} rx={22} fill={C.teal} opacity={0.18 * Math.max(used1, used2)} />
              {[0, 1, 2].map((s) => Array.from({ length: counts[s] }, (_, k) => {
                const appear = Math.min(1, Math.max(0, stackIn[s] * counts[s] - k));
                const isUsed = (k === 0 && used1 > 0.5) || (k === 1 && used2 > 0.5);
                return appear > 0.01 ? <Token key={`${s}-${k}`} x={SX[s]} y={610 - k * 46} used={isUsed} o={appear} rx={74} /> : null;
              }))}
              {empty > 0.01 && (
                <rect x={SX[1] - 74} y={420} width={148} height={96} rx={18} fill="url(#hatchV)" stroke={C.verm} strokeWidth={5} strokeDasharray="12 9" opacity={empty} />
              )}
            </svg>
            {[0, 1, 2].map((s) => (
              <Text key={s} id={`st-n${s}`} x={SX[s]} y={770} o={stackIn[s]} size={46} color={s === 1 ? C.verm : C.ink}>{`${counts[s]} made`}</Text>
            ))}
            <Text id="st-need" x={SX[1]} y={300} o={needO} size={40} color={C.orange}>1 long pair = 1 short pair from every link</Text>
            <Chip id="st-empty" x={SX[1]} y={372} o={empty} size={36}>empty after two</Chip>
            <Text id="st-lp" x={SX[0] - 130} y={575} anchor="r" o={Math.max(used1, used2)} size={36} color={C.teal}>2 long pairs</Text>
            {two > 0.01 && (
              <div style={{ position: "absolute", left: 1500, top: 430, width: 230, textAlign: "center", opacity: two, transform: `scale(${0.85 + 0.15 * two})` }}>
                <T id="st-two" role="title" mono style={{ fontSize: 200, fontWeight: 800, color: C.teal, lineHeight: 1 }}>2</T>
                <T id="st-two-l" role="label" style={{ fontSize: 36, fontWeight: 700, marginTop: 8, lineHeight: 1.15 }}>long pairs<br />at most</T>
              </div>
            )}
          </Stage2D>
        </AbsoluteFill>
      )}
      {/* 3D chain, part B: not the sum, not the average, its weakest link */}
      {in3dB && (
        <AbsoluteFill>
          <Shot name="chain_b" t={t} t0={CB.t0} frames={nB} />
          <Tag id="ch-sum" x={430} y={300} o={vis(t, cue("chain", "Not the sum"), cue("chain", "Not the average"), 0.25, 0.2)} text="not 5 + 2 + 4" />
          <Tag id="ch-avg" x={430} y={300} o={vis(t, cue("chain", "Not the average"), cue("chain", "Its weakest link"), 0.25, 0.2)} text="not the average" />
          <Tag id="ch-weak" x={anchorAt(CB, "LinkB", t).x} y={anchorAt(CB, "LinkB", t).y - 70} o={vis(t, cue("chain", "Its weakest link"), sC.end + 0.1, 0.25, 0.2)}
            text="its weakest link" accent={C.verm} lead={40} size={44} />
        </AbsoluteFill>
      )}
      {/* Toy 1 */}
      {toyO > 0.01 && (
        <AbsoluteFill style={{ opacity: toyO }}>
          <Paper />
          <Kicker id="k-toy" text="02 · A REQUEST FOR 4 PAIRS · TOY NETWORK" o={1} />
          <Stage2D cam={toyCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              {routes.map(([m, c], i) => {
                const blue = split > 0.5 && i < 2;
                const col = blue ? (i === 0 ? C.orange : C.teal) : undefined;
                return (
                  <g key={i} opacity={routeIn[i] * (split > 0.5 && i === 2 ? 0.35 : 1)}>
                    <Link a={TP[1]} b={TP[m]} w={18} color={col} />
                    <Link a={TP[m]} b={TP[5]} w={18} color={col} />
                    {[[TP[1], TP[m]], [TP[m], TP[5]]].map(([a, b], j) => (
                      <g key={j} transform={`translate(${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2})`}>
                        <rect x={-30} y={-28} width={60} height={56} rx={12} fill={C.white} stroke={C.ink} strokeWidth={5} />
                        <text y={14} textAnchor="middle" fontFamily="Martian Mono" fontWeight={800} fontSize={36} fill={C.ink}>{c}</text>
                      </g>
                    ))}
                  </g>
                );
              })}
              {[1, 2, 3, 4, 5].map((k) => <Station key={k} x={TP[k][0]} y={TP[k][1]} r={64} n={k} s={k === 1 || k === 5 ? 1 : routeIn[{ 2: 0, 3: 1, 4: 2 }[k as 2 | 3 | 4]]} />)}
              {split > 0.01 && (
                <g opacity={split}>
                  <Pair a={[TP[1][0] - 10, TP[1][1] - 110]} b={[TP[5][0] + 10, TP[5][1] - 110]} s={split} arc={300} />
                </g>
              )}
            </svg>
            {routes.map(([m], i) => (
              <Chip key={i} id={`toy-w${i}`} x={i === 2 ? TP[m][0] : TP[m][0] - 200} y={i === 2 ? TP[m][1] - 96 : TP[m][1]} o={wl[i]}
                bg={i === 2 ? C.slate : C.ink} size={i === 2 ? 28 : 32}>{`weakest: ${routes[i][1]}`}</Chip>
            ))}
            <Text id="toy-need" x={TP[1][0] - 84} y={TP[1][1] - 52} anchor="r" o={prog(t, cue("toy", "needs four pairs"), 0.4)} size={38} color={C.orange}><span style={{ display: "block", textAlign: "right" }}>1 → 5</span>needs 4 pairs</Text>
            <Text id="toy-no" x={1400} y={700} o={noOne} size={40} color={C.verm}>no single route carries 4</Text>
            <Text id="toy-fit" x={1400} y={700} o={fits} size={44} color={C.teal}>2 + 2 = 4 · it fits</Text>
          </Stage2D>
        </AbsoluteFill>
      )}
      {/* the paper's claim */}
      {claimO > 0.01 && (
        <AbsoluteFill style={{ opacity: claimO, transform: `scale(${1 + 0.035 * Math.min(1, Math.max(0, (t - sK.vo) / sK.dur))})` }}>
          <Paper />
          <Kicker id="k-claim" text="02 · THE PAPER'S CLAIM · REQUESTS TURNED AWAY (LOWER IS BETTER)" o={1} />
          <div style={{ position: "absolute", left: 192, top: 200, width: 760, opacity: card, transform: `translateY(${(1 - card) * 30}px) rotate(${-1.5 * card}deg)`,
            background: C.white, border: `6px solid ${C.ink}`, borderRadius: 22, padding: "34px 40px", boxShadow: `0 12px 0 ${C.ink}` }}>
            <Logo src="ieee.png" h={54} />
            <T id="cl-venue" role="label" mono style={{ fontSize: 30, color: C.grey, marginTop: 18 }}>IEEE GLOBECOM 2024</T>
            <T id="cl-title" role="body" style={{ fontSize: 42, fontWeight: 800, marginTop: 10, lineHeight: 1.12 }}>
              On the Concurrent Multipath Entanglement Distribution in Quantum Networks</T>
            <T id="cl-auth" role="label" style={{ fontSize: 32, color: C.grey, marginTop: 16 }}>J. Halder, E. Matus, G. Fettweis</T>
          </div>
          <Chip id="cl-planner" x={572} y={720} o={planner} bg={C.slate} size={34}>planner = decides who is served, and how</Chip>
          {/* the claim as two bars: share of requests turned away */}
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            <Defs />
            <line x1={1060} y1={760} x2={1728} y2={760} stroke={C.ink} strokeWidth={6} />
            <rect x={1120} y={760 - 900 * 0.42 * bar42} width={230} height={900 * 0.42 * bar42} fill={C.slate} stroke={C.ink} strokeWidth={6} />
            <rect x={1440} y={760 - 900 * 0.27 * bar27} width={230} height={900 * 0.27 * bar27} fill={C.orange} stroke={C.ink} strokeWidth={6} />
          </svg>
          <div style={{ position: "absolute", left: 1120, top: 760 - 900 * 0.42 - 96, width: 230, textAlign: "center", opacity: bar42 }}>
            <T id="cl-42" role="title" mono style={{ fontSize: 76, fontWeight: 800 }}>42%</T></div>
          <div style={{ position: "absolute", left: 1440, top: 760 - 900 * 0.27 - 96, width: 230, textAlign: "center", opacity: bar27 }}>
            <T id="cl-27" role="title" mono style={{ fontSize: 76, fontWeight: 800, color: C.orange }}>27%</T></div>
          <div style={{ position: "absolute", left: 1085, top: 776, width: 300, textAlign: "center", opacity: prog(t, cue("claim", "A planner decides"), 0.4) }}>
            <T id="cl-one" role="label" style={{ fontSize: 34, fontWeight: 700 }}>one route</T></div>
          {[[1120, bar42], [1440, bar27]].map(([x, p], i) => (
            <Text key={i} id={`cl-q${i}`} x={(x as number) + 115} y={640} o={prog(t, cue("claim", "A planner decides"), 0.4) * (1 - (p as number))} size={84} color="#C9C0B0">?</Text>
          ))}
          <div style={{ position: "absolute", left: 1405, top: 776, width: 300, textAlign: "center", opacity: prog(t, cue("claim", "A planner decides"), 0.4) }}>
            <T id="cl-split" role="label" style={{ fontSize: 34, fontWeight: 700, color: C.orange }}>split</T></div>
          <Text id="cl-axis" x={1728} y={196} anchor="r" o={prog(t, cue("claim", "A planner decides"), 0.4) * (1 - check)} size={32} color={C.grey}>best planner · good links</Text>
          <Text id="cl-check" x={1728} y={196} anchor="r" o={check} size={36} color={C.ink}>the paper says splitting helps. we checked.</Text>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
