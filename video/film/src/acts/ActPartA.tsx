// Chapter 03, "Did the paper's claim hold up?" (Part A): the rebuild and the two planners, the seed (Blender shot "die"
// then identical tosses for every planner), the checks, the results chart, and the honest gap with the paper.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E, clamp01 } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Stage2D, cam2d, Station, Link, Coin, Defs, Shot, Tag, anchorAt, Kicker, Logo, mixN } from "../kit2d";
import NUM from "../numbers.json";
import dieJson from "../shots/die.json";

const N = NUM as Record<string, number>;
type ShotData = { t0: number; fps: number; pos: Record<string, number[][]> };
const DIE = dieJson as ShotData;
const nDie = DIE.pos.die.length;
const pct = (k: string) => Math.round(100 * N[k]);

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

/** A planner card: a title, and a small animated mechanism drawn inside. */
const Card: React.FC<{ x: number; y: number; w: number; h: number; o: number; accent: string; children: React.ReactNode }> = ({ x, y, w, h, o, accent, children }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `translateY(${(1 - o) * 24}px)`, background: C.white,
      border: `6px solid ${C.ink}`, borderRadius: 26, boxShadow: `0 12px 0 ${C.ink}`, overflow: "hidden" }}>
      <div style={{ height: 14, background: accent }} />
      {children}
    </div>
  ) : null;

const TOSSES = [true, false, false, true, false, true, true, false];   // one illustrative sequence, shared by every planner

export const ActPartA: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sB = scene("rebuild"), sS = scene("seed"), sC = scene("checks"), sR = scene("resultA"), sG = scene("gap");

  // ---------------- rebuild
  const rbO = vis(t, sB.vo - 0.3, sB.end + 0.2, 0.4, 0.3);
  const flow = [prog(t, cue("rebuild", "Our A I agents"), 0.5), prog(t, cue("rebuild", "directed by us"), 0.5), prog(t, cue("rebuild", "rebuilt its model"), 0.5)];
  const twoP = prog(t, cue("rebuild", "Two planners"), 0.6);
  const qUp = prog(t, cue("rebuild", "Our A I agents") - 0.75, 0.6, E.camera);   // the question rises before the flow arrives
  // both cards arrive on "Two planners"; each mechanism runs on its own line
  const best = prog(t, cue("rebuild", "Two planners") + 0.1, 0.5), quick = prog(t, cue("rebuild", "Two planners") + 0.35, 0.5);
  const scan = clamp01((t - cue("rebuild", "finds the best")) / 1.8);
  const queue = clamp01((t - cue("rebuild", "one request at a time")) / 2.2);

  // ---------------- seed
  const seedQ = vis(t, sS.vo - 0.3, DIE.t0 + 0.2, 0.35, 0.25);
  const in3d = t >= DIE.t0 && t < DIE.t0 + nDie / FPS;
  const sameO = vis(t, DIE.t0 + nDie / FPS - 0.25, sS.end + 0.2, 0.3, 0.3);
  const rowsIn = (i: number) => prog(t, cue("seed", "same tosses") - 0.6 + 0.12 * i, 0.4);
  const tossIn = (k: number) => prog(t, cue("seed", "Same seed") + 0.18 * k, 0.3);
  const thirty = prog(t, cue("seed", "thirty seeds"), 1.4, E.linear);

  // ---------------- checks
  const ckO = vis(t, sC.vo - 0.3, sC.end + 0.2, 0.4, 0.3);
  const toyIn = prog(t, cue("checks", "tiny networks"), 0.6);
  const req4 = prog(t, cue("checks", "wants four pairs"), 0.4), req1 = prog(t, cue("checks", "another wants one"), 0.4);
  const served = prog(t, cue("checks", "serves both"), 0.5);
  const brute = prog(t, cue("checks", "a separate program"), 0.5);
  const bruteScan = clamp01((t - cue("checks", "tries every possible")) / 1.6);
  const agrees = prog(t, cue("checks", "agrees"), 0.4);
  const count = prog(t, cue("checks", "in one thousand"), 1.4);
  const never = prog(t, cue("checks", "never beat"), 0.5);
  const ckCam = cam2d([{ t: sC.vo - 0.5, x: 960, y: 520, z: 1.0 }, { t: cue("checks", "And in one thousand"), x: 1080, y: 520, z: 1.05, d: 1.4 }], t);

  // ---------------- resultA chart
  const raO = vis(t, sR.vo - 0.3, sR.end + 0.2, 0.4, 0.3);
  const axes = prog(t, sR.vo, 0.6);
  const b1 = prog(t, cue("resultA", "sixty-nine"), 0.9), b2 = prog(t, cue("resultA", "forty-eight"), 0.9);
  const b3 = prog(t, cue("resultA", "eleven"), 0.9), b4 = prog(t, cue("resultA", "down to seven"), 0.9);
  const every = prog(t, cue("resultA", "Splitting helped"), 0.8);
  const BARS = [
    { k: "brSPHeuqFive", p: b1, x: 420, col: C.slate, lab: "one route" },
    { k: "brMPHeuqFive", p: b2, x: 640, col: C.orange, lab: "split" },
    { k: "brSPILPqFive", p: b3, x: 1000, col: C.slate, lab: "one route" },
    { k: "brMPILPqFive", p: b4, x: 1220, col: C.orange, lab: "split" },
  ];
  const BASE = 720, SCALE = 560;
  const qs = ["Five", "Six", "Seven", "Eight", "Nine"];

  // ---------------- gap
  const gpO = vis(t, sG.vo - 0.3, sG.end + 0.3, 0.4, 0.35);
  const paperB = prog(t, cue("gap", "it reports"), 0.8), oursB = prog(t, cue("gap", "almost zero"), 0.8);
  const why = vis(t, cue("gap", "The paper doesn't say"), cue("gap", "When we tried"), 0.35, 0.3);
  const readB = prog(t, cue("gap", "other readings"), 0.9);
  const held = prog(t, cue("gap", "direction held"), 0.4), notN = prog(t, cue("gap", "numbers did not"), 0.4);
  const GROUPS = [
    { lab: "the paper", sp: N.paperBRSPILPqNine, mp: N.paperBRMPILPqNine, p: paperB, x: 300 },
    { lab: "our rebuild", sp: N.brSPILPqNine, mp: N.brMPILPqNine, p: oursB, x: 820 },
    { lab: "another reading", sp: N.sensBRPerSlotSPILPqNine, mp: N.sensBRPerSlotMPILPqNine, p: readB, x: 1340 },
  ];

  return (
    <AbsoluteFill>
      <Paper />

      {/* rebuild: we direct -> AI agents build -> a Python model; then the two planners */}
      {rbO > 0.01 && (
        <AbsoluteFill style={{ opacity: rbO }}>
          <Kicker id="k-a" text="03 · PART A · OUR REBUILD OF THE MODEL" o={1} />
          <Text id="rb-how" x={960} y={mixN(430, 230, qUp)} o={1 - twoP} size={mixN(76, 52, qUp)}>how do you check a paper?</Text>
          <div style={{ position: "absolute", left: 960, top: 420, display: "flex", gap: 30, alignItems: "center", opacity: 1 - twoP,
            transform: `translateX(-50%) translateY(${-40 * twoP}px)` }}>
            {[["we direct", C.ink], ["AI agents build", C.orange], ["a Python model", C.teal]].map(([s, col], i) => (
              <React.Fragment key={i}>
                <div style={{ opacity: flow[i], transform: `translateY(${(1 - flow[i]) * 16}px)` }}>
                  <T id={`rb-${i}`} role="body" style={{ fontSize: 48, fontWeight: 800, color: C.white, background: col as string, padding: "16px 30px 18px", borderRadius: 18,
                    boxShadow: `0 8px 0 ${C.ink}`, whiteSpace: "nowrap" }}>{s}</T>
                </div>
                {i < 2 && <div style={{ fontSize: 60, fontWeight: 800, opacity: flow[i + 1], fontFamily: "Mona Sans" }}>→</div>}
              </React.Fragment>
            ))}
          </div>
          <div style={{ position: "absolute", left: 960, top: 580, transform: "translateX(-50%)", display: "flex", gap: 56, alignItems: "center", opacity: flow[2] * (1 - twoP) }}>
            {["python.png", "networkx.png", "numpy.png", "pulp_coinor.png", "highs.png"].map((s) => <Logo key={s} src={s} h={84} />)}
          </div>
          {/* best planner: checks every plan, one wins; quick planner: a queue, one at a time, most urgent first */}
          <Card x={192} y={300} w={740} h={460} o={best} accent={C.teal}>
            <T id="rb-best" role="title" style={{ fontSize: 56, fontWeight: 850, margin: "26px 34px 0" }}>Best planner</T>
            <T id="rb-best-d" role="body" style={{ fontSize: 36, fontWeight: 600, color: C.grey, margin: "6px 34px 0" }}>the best possible plan, each window</T>
            <svg width="740" height="280" style={{ position: "absolute", left: 0, top: 170 }}>
              {Array.from({ length: 24 }, (_, i) => {
                const lit = scan * 24 > i;
                const win = i === 17 && scan >= 1;
                return <rect key={i} x={40 + (i % 8) * 84} y={20 + Math.floor(i / 8) * 80} width={66} height={62} rx={10}
                  fill={win ? C.teal : lit ? C.tealSoft : C.paper} stroke={C.ink} strokeWidth={win ? 7 : 4} />;
              })}
            </svg>
          </Card>
          <Card x={988} y={300} w={740} h={460} o={quick} accent={C.orange}>
            <T id="rb-quick" role="title" style={{ fontSize: 56, fontWeight: 850, margin: "26px 34px 0" }}>Quick planner</T>
            <T id="rb-quick-d" role="body" style={{ fontSize: 36, fontWeight: 600, color: C.grey, margin: "6px 34px 0" }}>one at a time, most urgent first</T>
            <svg width="740" height="280" style={{ position: "absolute", left: 0, top: 170 }}>
              {[0, 1, 2, 3, 4].map((i) => {
                const x = 80 + i * 130 - 130 * queue * 4;
                const done = x < 60;
                return (
                  <g key={i} transform={`translate(${Math.max(x, -200)},90)`} opacity={done ? 0.25 : 1}>
                    <rect x={0} y={0} width={110} height={80} rx={12} fill={i === 0 ? C.orange : C.paper} stroke={C.ink} strokeWidth={5} />
                    <rect x={0} y={0} width={110} height={18} rx={8} fill={i < 2 ? C.verm : C.slate} />
                    <text x={55} y={64} textAnchor="middle" fontFamily="Martian Mono" fontWeight={800} fontSize={28} fill={C.ink}>{`#${i + 1}`}</text>
                  </g>
                );
              })}
              <line x1={40} y1={60} x2={40} y2={200} stroke={C.orange} strokeWidth={8} />
            </svg>
          </Card>
        </AbsoluteFill>
      )}

      {/* seed: the question, then the die (3D), then identical tosses for every planner */}
      {seedQ > 0.01 && (
        <AbsoluteFill style={{ opacity: seedQ }}>
          <Text id="sd-q" x={960} y={420} o={1} size={70}>could one planner just get luckier?</Text>
          <Text id="sd-no" x={960} y={530} o={prog(t, cue("seed", "Not here"), 0.4)} size={56} color={C.teal}>not here</Text>
        </AbsoluteFill>
      )}
      {in3d && (
        <AbsoluteFill>
          <Shot name="die" t={t} t0={DIE.t0} frames={nDie} />
          <Tag id="sd-seed" x={anchorAt(DIE, "die", t).x} y={anchorAt(DIE, "die", t).y - 110} o={vis(t, cue("seed", "seed:"), DIE.t0 + nDie / FPS, 0.3, 0.2)}
            text="the seed: fixes every coin toss" accent={C.orange} lead={40} />
        </AbsoluteFill>
      )}
      {sameO > 0.01 && (
        <AbsoluteFill style={{ opacity: sameO }}>
          <Kicker id="k-seed" text="03 · SAME SEED: SAME REQUESTS, SAME TOSSES, FOR EVERY PLANNER" o={1} />
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            {[0, 1, 2, 3, 4].map((r) => (
              <g key={r} opacity={rowsIn(r)}>
                {TOSSES.map((h, k) => <Coin key={k} x={760 + k * 118} y={250 + r * 104} r={40} heads={h} s={tossIn(k)} />)}
              </g>
            ))}
          </svg>
          {["best planner", "quick planner", "quick, one route", "best, one route", "fewest stops"].map((s, r) => (
            <Text key={r} id={`sd-row${r}`} x={700} y={226 + r * 104} anchor="r" o={rowsIn(r)} size={34} color={C.grey}>{s}</Text>
          ))}
          <div style={{ position: "absolute", left: 192, top: 760, display: "flex", gap: 14, flexWrap: "nowrap", opacity: prog(t, cue("seed", "thirty seeds") - 0.2, 0.3) }}>
            {Array.from({ length: 30 }, (_, i) => (
              <div key={i} style={{ width: 38, height: 38, borderRadius: 8, background: C.white, border: `4px solid ${C.ink}`, opacity: clamp01(thirty * 30 - i),
                boxShadow: `0 4px 0 ${C.ink}` }} />
            ))}
          </div>
          <Text id="sd-30" x={1728} y={824} anchor="r" o={prog(t, cue("seed", "every setting"), 0.4)} size={40}>30 seeds for every setting</Text>
        </AbsoluteFill>
      )}

      {/* checks: the toy, the brute-force program, the 1,372-window audit */}
      {ckO > 0.01 && (
        <AbsoluteFill style={{ opacity: ckO }}>
          <Kicker id="k-ck" text="03 · CHECKS BEFORE ANY RESULT" o={1} />
          <AbsoluteFill style={{ opacity: 1 - count }}><Stage2D cam={ckCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <Defs />
              {/* toy network (left) */}
              <g opacity={toyIn} transform="translate(-60,40) scale(0.82)">
                {([[2, 2], [3, 2], [4, 1]] as [number, number][]).map(([m], i) => {
                  const P: Record<number, [number, number]> = { 1: [400, 520], 2: [700, 330], 3: [700, 710], 4: [700, 520], 5: [1000, 520] };
                  const col = served > 0.5 ? (i === 0 ? C.orange : i === 1 ? C.orange : C.teal) : undefined;
                  return (<g key={i}><Link a={P[1]} b={P[m]} w={16} color={col} /><Link a={P[m]} b={P[5]} w={16} color={col} /></g>);
                })}
                {([[1, 400, 520], [2, 700, 330], [3, 700, 710], [4, 700, 520], [5, 1000, 520]] as [number, number, number][]).map(([k, x, y]) => <Station key={k} x={x} y={y} r={52} n={k} />)}
              </g>
              {/* brute force: a grid of every plan, scanned */}
              <g opacity={brute} transform="translate(1000,250)">
                {Array.from({ length: 40 }, (_, i) => (
                  <rect key={i} x={(i % 8) * 76} y={Math.floor(i / 8) * 76} width={60} height={60} rx={8}
                    fill={bruteScan * 40 > i ? (i === 21 && agrees > 0.5 ? C.teal : C.tealSoft) : C.paper} stroke={C.ink} strokeWidth={i === 21 && agrees > 0.5 ? 6 : 3} />
                ))}
              </g>
            </svg>
            <Chip id="ck-4" x={330} y={300} o={req4} bg={C.orange} size={34}>wants 4 pairs</Chip>
            <Chip id="ck-1" x={330} y={380} o={req1} bg={C.slate} size={34}>wants 1</Chip>
            <Chip id="ck-served" x={500} y={760} o={served} bg={C.teal} size={36}>best planner: both served</Chip>
            <Text id="ck-brute" x={1300} y={175} o={brute} size={36} color={C.grey}>a program that tries every plan</Text>
            <Chip id="ck-agree" x={1300} y={680} o={agrees} bg={C.teal} size={36}>same answer</Chip>
          </Stage2D></AbsoluteFill>
          {count > 0.01 && (
            <div style={{ position: "absolute", left: 192, top: 300, width: 1536, height: 470, background: C.ink, borderRadius: 30, opacity: count,
              transform: `scale(${1 + 0.04 * clamp01((t - cue("checks", "in one thousand")) / 7)})`,
              boxShadow: `0 14px 0 #000`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <T id="ck-n" role="title" mono style={{ fontSize: 170, fontWeight: 800, color: C.white, lineHeight: 1 }}>
                {Math.round(N.auditWindows * prog(t, cue("checks", "in one thousand"), 1.2)).toLocaleString("en-US")}</T>
              <T id="ck-n-l" role="body" style={{ fontSize: 44, fontWeight: 700, color: "#D9D3C7", marginTop: 14 }}>windows checked, one by one</T>
              <T id="ck-never" role="body" style={{ fontSize: 54, fontWeight: 850, color: C.teal, marginTop: 28, opacity: never }}>
                {`the quick planner beat the best: ${N.auditViolations} times`}</T>
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* results: requests turned away at q = 1/2, built in steps */}
      {raO > 0.01 && (
        <AbsoluteFill style={{ opacity: raO }}>
          <Kicker id="k-ra" text="03 · REQUESTS TURNED AWAY (LOWER IS BETTER) · q = 1/2 · 30 SEEDS" o={1} />
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            <Defs />
            <line x1={300} y1={BASE} x2={1460} y2={BASE} stroke={C.ink} strokeWidth={7} opacity={axes} />
            {BARS.map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={BASE - SCALE * N[b.k] * b.p} width={190} height={SCALE * N[b.k] * b.p} fill={b.col} stroke={C.ink} strokeWidth={6} />
              </g>
            ))}
            {/* every setting: mini lines across q, split always below one route */}
            <g transform="translate(1480,300)" opacity={every}>
              <rect width={248} height={300} rx={18} fill={C.white} stroke={C.ink} strokeWidth={5} />
              {[["brSPHeuq", C.slate], ["brMPHeuq", C.orange]].map(([k, col], j) => (
                <polyline key={j} fill="none" stroke={col as string} strokeWidth={8} strokeLinejoin="round"
                  points={qs.map((q, i) => `${30 + i * 50},${270 - 330 * N[`${k}${q}`] * Math.min(1, every * 1.4)}`).join(" ")} />
              ))}
            </g>
          </svg>
          {BARS.map((b, i) => (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: b.x, top: BASE - SCALE * N[b.k] - 84, width: 190, textAlign: "center", opacity: b.p }}>
                <T id={`ra-v${i}`} role="title" mono style={{ fontSize: 60, fontWeight: 800, color: b.col === C.orange ? C.orange : C.ink }}>{`${Math.round(pct(b.k) * b.p)}%`}</T>
              </div>
              <div style={{ position: "absolute", left: b.x - 20, top: BASE + 14, width: 230, textAlign: "center", opacity: axes }}>
                <T id={`ra-l${i}`} role="label" style={{ fontSize: 32, fontWeight: 700 }}>{b.lab}</T>
              </div>
            </React.Fragment>
          ))}
          <Text id="ra-quick" x={625} y={790} o={axes} size={40}>quick planner</Text>
          <Text id="ra-best" x={1205} y={790} o={axes} size={40}>best planner</Text>
          {BARS.map((b, i) => <Text key={`q${i}`} id={`ra-q${i}`} x={b.x + 95} y={BASE - 130} o={axes * (1 - b.p)} size={84} color="#C9C0B0">?</Text>)}
          <Text id="ra-ask" x={960} y={196} o={vis(t, sR.vo, cue("resultA", "sixty-nine"), 0.4, 0.4)} size={52}>so, does splitting help?</Text>
                    <Text id="ra-every" x={1604} y={616} o={every} size={30} color={C.grey}>every setting</Text>
          <Chip id="ra-ok" x={1190} y={226} o={every} bg={C.teal} size={40}>splitting helped at every setting we tried</Chip>
        </AbsoluteFill>
      )}

      {/* the gap: the paper's numbers, ours, another reading */}
      {gpO > 0.01 && (
        <AbsoluteFill style={{ opacity: gpO }}>
          <Kicker id="k-gap" text="03 · GOOD LINKS (q = 9/10) · BEST PLANNER · REQUESTS TURNED AWAY" o={1} />
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            <line x1={240} y1={760} x2={1700} y2={760} stroke={C.ink} strokeWidth={6} />
            {GROUPS.map((g, i) => (
              <g key={i} opacity={g.p > 0.01 ? 1 : 0}>
                <rect x={g.x} y={760 - 1000 * g.sp * g.p} width={150} height={Math.max(4, 1000 * g.sp * g.p)} fill={C.slate} stroke={C.ink} strokeWidth={6} />
                <rect x={g.x + 170} y={760 - 1000 * g.mp * g.p} width={150} height={Math.max(4, 1000 * g.mp * g.p)} fill={C.orange} stroke={C.ink} strokeWidth={6} />
              </g>
            ))}
          </svg>
          {GROUPS.map((g, i) => (
            <React.Fragment key={i}>
              {[[g.sp, 0, C.ink], [g.mp, 170, C.orange]].map(([v, dx, col], j) => (
                <div key={j} style={{ position: "absolute", left: g.x + (dx as number), top: 760 - 1000 * (v as number) - 70, width: 150, textAlign: "center", opacity: g.p }}>
                  <T id={`gp-v${i}${j}`} role="label" mono style={{ fontSize: 44, fontWeight: 800, color: col as string }}>{(v as number) < 0.005 ? "≈0%" : `${Math.round(100 * (v as number))}%`}</T>
                </div>
              ))}
              <div style={{ position: "absolute", left: g.x - 20, top: 778, width: 360, textAlign: "center", opacity: g.p }}>
                <T id={`gp-l${i}`} role="body" style={{ fontSize: 40, fontWeight: 800 }}>{g.lab}</T>
              </div>
            </React.Fragment>
          ))}
          <Text id="gp-key" x={1728} y={182} anchor="r" o={paperB} size={28} color={C.grey}>slate = one route · orange = split</Text>
          <Chip id="gp-why" x={960} y={250} o={why} bg={C.slate} size={36}>the paper never says what made its network so busy</Chip>
          <Chip id="gp-held" x={760} y={250} o={held * (1 - why)} bg={C.teal} size={38}>direction held</Chip>
          <Chip id="gp-not" x={1160} y={250} o={notN * (1 - why)} bg={C.verm} size={38}>numbers did not</Chip>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
