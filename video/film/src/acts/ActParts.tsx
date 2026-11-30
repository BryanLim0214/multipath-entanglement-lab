// Chapter 01, "What is a quantum network made of?". Each idea gets its own full-frame layout:
// the pair (two big stations), the grid (zoomed to fill), time and tries (one big link, six coins, the odds bar),
// the swap (route 6-5-2 straightened, with a map inset), and the two rules (big window panels).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E, clamp01 } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Stage2D, cam2d, Station, Link, Pair, Coin, Defs, mixN, Kicker } from "../kit2d";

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

// grid geometry (world coordinates of the grid layout)
const GX = (k: number) => 660 + ((k - 1) % 3) * 300;
const GY = (k: number) => 250 + Math.floor((k - 1) / 3) * 250;
const LINKS: [number, number][] = [[1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [1, 4], [4, 7], [2, 5], [5, 8], [3, 6], [6, 9]];

export const ActParts: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sP = scene("parts"), sT = scene("tries"), sS = scene("swap"), sR = scene("rules");
  const tGrid = cue("parts", "Our network");

  // ---------------- A. the pair (parts, until "Our network")
  const pairO = vis(t, sP.vo - 0.6, tGrid + 0.3, 0.5, 0.35);
  const pairIn = prog(t, cue("parts", "Entangled pairs"), 0.7);
  const meters = prog(t, cue("parts", "measurements are linked"), 0.5);
  const flip = Math.floor(clamp01((t - cue("parts", "measurements are linked") - 0.4) / 3.0) * 4) % 2;
  const pairCam = cam2d([{ t: sP.vo - 1, x: 960, y: 520, z: 0.94 }, { t: cue("parts", "one particle held"), x: 960, y: 520, z: 1.04, d: 3 }], t);

  // ---------------- B. the grid (parts, from "Our network")
  const gridO = vis(t, tGrid - 0.1, sP.end + 0.25, 0.45, 0.35);
  const gridCam = cam2d([{ t: tGrid, x: 960, y: 540, z: 1.06 }, { t: cue("parts", "links between"), x: 960, y: 560, z: 1.14, d: 2.2 },
    { t: cue("parts", "A link can only"), x: 1080, y: 440, z: 1.62, d: 1.4 }], t);
  const gridIn = (k: number) => prog(t, cue("parts", "nine stations") + 0.06 * k, 0.45);
  const linksIn = (i: number) => prog(t, cue("parts", "links between") + 0.05 * i, 0.5);
  const hl56 = prog(t, cue("parts", "A link can only"), 0.5);
  const short = prog(t, cue("parts", "make a pair"), 0.45);

  // ---------------- C. time and tries (tries)
  const triesO = vis(t, sT.vo - 0.3, sT.end + 0.25, 0.4, 0.35);
  const slotsIn = prog(t, cue("tries", "ticks in slots"), 1.1, E.linear);
  const winIn = prog(t, cue("tries", "every ten slots"), 0.6);
  const linkIn = prog(t, cue("tries", "In each window"), 0.7);
  const coinIn = (i: number) => prog(t, cue("tries", "six tries") + 0.08 * i, 0.35);
  const qChip = vis(t, cue("tries", "is called q"), sT.end + 0.25, 0.35, 0.3);
  const half = prog(t, cue("tries", "fair coin") - 0.3, 0.8);
  const nine = prog(t, cue("tries", "nine tenths"), 0.8);
  const qVal = 0.5 + 0.4 * nine;
  // the strip starts centred in frame, then the camera rises to make room for the link and its coins
  const triesCam = cam2d([{ t: sT.vo - 0.5, x: 960, y: 290, z: 1.06 }, { t: cue("tries", "In each window") - 0.3, x: 960, y: 520, z: 1.0, d: 1.3 }], t);
  // the six results: at q = 1/2 three heads; at q = 9/10 five heads (illustrative tosses)
  const headsAtHalf = [true, false, true, false, false, true];
  const headsAtNine = [true, true, true, false, true, true];
  const flipT = (i: number) => {
    const a = cue("tries", "fair coin") - 0.5 + 0.12 * i, b = cue("tries", "nine tenths") + 0.2 + 0.12 * i;
    return { s1: prog(t, a, 0.7), s2: prog(t, b, 0.7) };
  };

  // ---------------- D. the swap (swap): route 6 - 5 - 2 straightened
  const swapO = vis(t, sS.vo - 0.3, sS.end + 0.25, 0.4, 0.35);
  const sx = { 6: 420, 5: 960, 2: 1500 } as Record<number, number>;
  const SY = 600;
  const notNb = prog(t, cue("swap", "not neighbours"), 0.5);
  const routeIn = prog(t, cue("swap", "So the network"), 0.7);
  const p65 = prog(t, cue("swap", "a short pair"), 0.45), p52 = prog(t, cue("swap", "of a route"), 0.45);
  const join = prog(t, cue("swap", "each station in between"), 0.4);
  const measure = prog(t, cue("swap", "measures its two"), 0.9, E.camera);
  const used = prog(t, cue("swap", "Both short pairs"), 0.6);
  const longP = prog(t, cue("swap", "share one longer"), 0.8);
  const swapLbl = vis(t, cue("swap", "called a swap"), sS.end + 0.25, 0.3, 0.3);
  const swapCam = cam2d([{ t: sS.vo - 0.5, x: 960, y: 520, z: 0.96 }, { t: cue("swap", "each station in between"), x: 960, y: 520, z: 1.12, d: 1.6 },
    { t: cue("swap", "Both short pairs"), x: 960, y: 500, z: 1.0, d: 1.6 }], t);

  // ---------------- E. the two rules (rules)
  const rulesO = vis(t, sR.vo - 0.3, sR.end + 0.4, 0.4, 0.35);
  const r1 = prog(t, cue("rules", "When a window ends"), 0.5), r2 = prog(t, cue("rules", "every request is"), 0.5);
  const head = prog(t, cue("rules", "When a window ends") - 0.5, 1.4, E.linear);
  const thrown = prog(t, cue("rules", "thrown away"), 0.7);
  const waits = prog(t, cue("rules", "Requests can wait"), 1.0, E.camera);
  const pairsCant = prog(t, cue("rules", "Pairs can't"), 0.4);
  const oneOnly = prog(t, cue("rules", "For request nine"), 0.5);
  const twoOk = prog(t, cue("rules", "two pairs, in the same"), 0.5);
  const rulesCam = cam2d([{ t: sR.vo - 0.5, x: 960, y: 520, z: 1.0 }, { t: cue("rules", "every request is"), x: 960, y: 530, z: 1.03, d: 1.6 }], t);

  return (
    <AbsoluteFill>
      <Paper />
      <Kicker id="k-parts" text="01 · WHAT A QUANTUM NETWORK IS MADE OF" o={vis(t, sP.vo, sR.end, 0.4, 0.4) * (1 - triesO)} />

      {/* A. the pair */}
      {pairO > 0.01 && (
        <AbsoluteFill style={{ opacity: pairO }}>
          <Stage2D cam={pairCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <Station x={470} y={470} r={110} s={pairIn} />
              <Station x={1450} y={470} r={110} s={pairIn} />
              {pairIn > 0.05 && (
                <g>
                  <path d="M470,320 Q960,90 1450,320" fill="none" stroke={C.orange} strokeWidth={8} strokeDasharray="18 18" opacity={pairIn} />
                  {[470, 1450].map((x, i) => (
                    <g key={i} transform={`translate(${x},310) scale(${pairIn})`}>
                      <circle r={70} fill={C.orange} opacity={0.2} /><circle cy={8} r={40} fill={C.ink} />
                      <circle r={40} fill={C.orange} stroke={C.ink} strokeWidth={8} /><circle cx={-12} cy={-14} r={11} fill="#FFF" opacity={0.7} />
                    </g>
                  ))}
                </g>
              )}
              {meters > 0.01 && [470, 1450].map((x, i) => (
                <g key={i} transform={`translate(${x},680)`} opacity={meters}>
                  <rect x={-110} y={-70} width={220} height={140} rx={22} fill={C.white} stroke={C.ink} strokeWidth={8} />
                  <line x1={0} y1={44} x2={flip ? 50 : -50} y2={-40} stroke={C.orange} strokeWidth={14} strokeLinecap="round" />
                  <circle cy={44} r={13} fill={C.ink} />
                </g>
              ))}
            </svg>
            <Text id="p-two" x={960} y={272} o={vis(t, cue("parts", "two particles"), tGrid, 0.35, 0.3)} size={54}>two particles, linked</Text>
            <Text id="p-meas" x={960} y={664} o={meters * vis(t, cue("parts", "measurements are linked"), tGrid, 0.35, 0.3)} size={36} color={C.grey}>
              measure one, and the other agrees</Text>
            <Text id="p-each" x={960} y={445} o={vis(t, cue("parts", "one particle held"), tGrid, 0.35, 0.3)} size={44} color={C.orange}>
              one at each station</Text>
          </Stage2D>
        </AbsoluteFill>
      )}

      {/* B. the grid */}
      {gridO > 0.01 && (
        <AbsoluteFill style={{ opacity: gridO }}>
          <Stage2D cam={gridCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              {LINKS.map(([a, b], i) => <Link key={i} a={[GX(a), GY(a)]} b={[GX(b), GY(b)]} p={linksIn(i)} hl={a === 5 && b === 6 ? hl56 : 0} />)}
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <Station key={k} x={GX(k)} y={GY(k)} n={k} s={gridIn(k)} />)}
              <Pair a={[GX(5), GY(5) - 66]} b={[GX(6), GY(6) - 66]} s={short} arc={40} />
            </svg>
            <Text id="g-nine" x={1360} y={GY(2) - 15} anchor="l" o={vis(t, cue("parts", "nine stations"), cue("parts", "A link can only"), 0.35, 0.3)} size={46}>
              9 stations</Text>
            <Text id="g-links" x={1360} y={GY(5) - 15} anchor="l" o={vis(t, cue("parts", "links between"), cue("parts", "A link can only"), 0.35, 0.3)} size={46} color={C.slate}>
              12 links</Text>
            <Chip id="g-short" x={(GX(5) + GX(6)) / 2} y={GY(5) - 160} o={vis(t, cue("parts", "short pair") - 0.2, sP.end + 0.3, 0.3, 0.3)} bg={C.orange} size={34}>
              a short pair</Chip>
            <Text id="g-nb" x={(GX(5) + GX(6)) / 2} y={GY(5) + 54} o={vis(t, cue("parts", "between its two"), sP.end + 0.3, 0.3, 0.3)} size={30} color={C.grey}>
              neighbours only</Text>
          </Stage2D>
        </AbsoluteFill>
      )}

      {/* C. time and tries */}
      {triesO > 0.01 && (
        <AbsoluteFill style={{ opacity: triesO }}>
          <Stage2D cam={triesCam}>
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs />
            {/* slots, grouped in windows of ten */}
            {Array.from({ length: 30 }, (_, i) => {
              const w = Math.floor(i / 10);
              const on = clamp01(slotsIn * 30 - i);
              return <rect key={i} x={192 + i * 49 + w * 24} y={190} width={40} height={52} rx={8} fill={w === 0 ? C.orangeSoft : C.white} stroke={C.ink} strokeWidth={5} opacity={on} />;
            })}
            {[0, 1, 2].map((w) => <path key={w} d={`M${192 + w * 514},258 v16 h${485} v-16`} fill="none" stroke={C.ink} strokeWidth={5} opacity={winIn} />)}
            {/* one big link: station 5 to station 6 */}
            {linkIn > 0.02 && <Link a={[360, 640]} b={[mixN(360, 1560, linkIn), 640]} w={20} hl={1} />}
            <Station x={360} y={640} r={78} n={5} s={linkIn} />
            <Station x={1560} y={640} r={78} n={6} s={linkIn} />
            {/* six coins: flip to their results at q = 1/2, then again at q = 9/10 */}
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const { s1, s2 } = flipT(i);
              const heads = s2 > 0.5 ? headsAtNine[i] : s1 > 0.5 ? headsAtHalf[i] : true;
              const spin = s2 > 0 && s2 < 1 ? s2 * 2 : s1 > 0 && s1 < 1 ? s1 * 2 : 0;
              return <Coin key={i} x={610 + i * 140} y={500} r={54} s={coinIn(i)} heads={heads} spin={spin % 1} />;
            })}
            {/* the odds bar under the link: heads share fills to q */}
            {qChip > 0.01 && (
              <g transform="translate(560,760)" opacity={qChip}>
                <rect width={800} height={56} rx={12} fill={C.white} stroke={C.ink} strokeWidth={6} />
                <rect width={800 * qVal * Math.max(half, nine)} height={56} rx={12} fill={C.orange} stroke={C.ink} strokeWidth={6} />
                <line x1={400} y1={-10} x2={400} y2={66} stroke={C.ink} strokeWidth={4} strokeDasharray="6 6" opacity={half * (1 - nine)} />
              </g>
            )}
          </svg>
          <div style={{ position: "absolute", left: 192, top: 286, width: 1536, display: "flex", opacity: winIn }}>
            {[0, 1, 2].map((w) => (
              <div key={w} style={{ width: 514, textAlign: "center" }}>
                <T id={`t-win${w}`} role="label" mono style={{ fontSize: 32, fontWeight: 700, color: w === 0 ? C.orange : C.grey }}>{`window ${w + 1}`}</T>
              </div>
            ))}
          </div>
          <Text id="t-slot" x={960} y={104} o={vis(t, cue("tries", "ticks in slots"), cue("tries", "every ten slots"), 0.3, 0.3)} size={36} color={C.grey}>
            each box is one slot, one tick of the clock</Text>
          <Text id="t-ten" x={960} y={104} o={vis(t, cue("tries", "every ten slots"), sT.end, 0.3, 0.3)} size={36} color={C.grey}>
            10 slots = 1 window</Text>
          <Chip id="t-six" x={960} y={394} o={vis(t, cue("tries", "six tries"), cue("tries", "is called q") + 0.4, 0.3, 0.3)} size={38}>6 tries per window</Chip>
          <Chip id="t-q" x={960} y={394} o={vis(t, cue("tries", "is called q") + 0.4, sT.end + 0.25, 0.3, 0.3)} bg={C.orange} size={38}>
            q = the chance a try comes up heads</Chip>
          <Text id="t-half" x={960} y={830} o={vis(t, cue("tries", "When q is one half"), cue("tries", "When q is nine"), 0.35, 0.25)} size={40}>
            q = 1/2 · a fair coin</Text>
          <Text id="t-nine" x={960} y={830} o={vis(t, cue("tries", "When q is nine"), sT.end + 0.25, 0.35, 0.25)} size={40}>
            q = 9/10 · loaded in our favour</Text>
          </Stage2D>
        </AbsoluteFill>
      )}

      {/* D. the swap */}
      {swapO > 0.01 && (
        <AbsoluteFill style={{ opacity: swapO }}>
          <Stage2D cam={swapCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              {/* not neighbours: a dashed arc 6 to 2 with a cross, then the route appears */}
              <g opacity={notNb * (1 - routeIn)}>
                <path d={`M${sx[6]},${SY - 90} Q960,180 ${sx[2]},${SY - 90}`} fill="none" stroke={C.verm} strokeWidth={8} strokeDasharray="18 14" />
                <g transform="translate(960,288)" stroke={C.verm} strokeWidth={14} strokeLinecap="round">
                  <line x1={-30} y1={-30} x2={30} y2={30} /><line x1={-30} y1={30} x2={30} y2={-30} />
                </g>
              </g>
              {routeIn > 0.02 && <Link a={[sx[6], SY]} b={[mixN(sx[6], sx[5], routeIn), SY]} w={20} hl={1} />}
              {prog(t, cue("swap", "So the network") + 0.3, 0.7) > 0.02 && <Link a={[sx[5], SY]} b={[mixN(sx[5], sx[2], prog(t, cue("swap", "So the network") + 0.3, 0.7)), SY]} w={20} hl={1} />}
              {/* short pairs: beads on each end of each link; at 5 the two beads meet and are used up */}
              <Pair a={[sx[6], SY - 120]} b={[sx[5] - 34 + 34 * measure, SY - 120 - 40 * measure]} s={p65 * (1 - used)} arc={70} />
              <Pair a={[sx[5] + 34 - 34 * measure, SY - 120 - 40 * measure]} b={[sx[2], SY - 120]} s={p52 * (1 - used)} arc={70} />
              {measure > 0.5 && used < 1 && <circle cx={sx[5]} cy={SY - 160} r={60 + 60 * used} fill="none" stroke={C.orange} strokeWidth={8} opacity={1 - used} />}
              {/* the long pair, 6 to 2 */}
              {longP > 0.01 && (
                <g>
                  <path d={`M${sx[6]},${SY - 130} Q960,160 ${sx[2]},${SY - 130}`} fill="none" stroke={C.orange} strokeWidth={12} strokeLinecap="round"
                    strokeDasharray="1600" strokeDashoffset={1600 * (1 - longP)} />
                  <Pair a={[sx[6], SY - 120]} b={[sx[2], SY - 120]} s={longP} arc={0} />
                </g>
              )}
              <Station x={sx[6]} y={SY} r={90} n={6} glow={notNb} />
              <Station x={sx[5]} y={SY} r={90} n={5} s={routeIn} glow={join * (1 - used)} />
              <Station x={sx[2]} y={SY} r={90} n={2} glow={notNb} />
              {/* map inset: where this route sits in the grid */}
              <g transform="translate(1530,170) scale(0.36)" opacity={routeIn}>
                <rect x={-120} y={-110} width={840} height={760} rx={40} fill={C.white} stroke={C.ink} strokeWidth={10} />
                {LINKS.map(([a, b], i) => {
                  const on = (a === 5 && b === 6) || (a === 2 && b === 5);
                  return <line key={i} x1={GX(a) - 660} y1={GY(a) - 250} x2={GX(b) - 660} y2={GY(b) - 250} stroke={on ? C.orange : C.slate} strokeWidth={on ? 26 : 14} />;
                })}
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <circle key={k} cx={GX(k) - 660} cy={GY(k) - 250} r={40} fill={[2, 5, 6].includes(k) ? C.brass : "#D8CFBF"} stroke={C.ink} strokeWidth={8} />)}
              </g>
            </svg>
            <Text id="s-nn" x={960} y={330} o={notNb * (1 - routeIn)} size={46} color={C.verm}>6 and 2 are not neighbours</Text>
            <Text id="s-join" x={sx[5]} y={SY + 120} o={join * (1 - longP)} size={42} color={C.orange}>5 joins them</Text>
            <Text id="s-used" x={sx[5]} y={SY + 120} o={longP * vis(t, cue("swap", "share one longer"), cue("swap", "called a swap"), 0.3, 0.3)} size={42} color={C.grey}>
              both short pairs used up</Text>
            <Chip id="s-swap" x={960} y={SY + 150} o={swapLbl} bg={C.orange} size={46}>this join is a swap</Chip>
          </Stage2D>
        </AbsoluteFill>
      )}

      {/* E. the two rules */}
      {rulesO > 0.01 && (
        <AbsoluteFill style={{ opacity: rulesO }}>
          <Paper />
          <Stage2D cam={rulesCam}>
            <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <Defs />
              {[0, 1].map((w) => (
                <g key={w} transform={`translate(${192 + w * 800},290)`}>
                  <rect width={736} height={380} rx={30} fill={w === 0 ? C.white : "#F7F3EA"} stroke={C.ink} strokeWidth={8} />
                  <text x={34} y={62} fontFamily="Martian Mono" fontWeight={800} fontSize={36} fill={C.grey}>{`WINDOW ${w + 1}`}</text>
                </g>
              ))}
              <line x1={192 + 736 * head} y1={265} x2={192 + 736 * head} y2={695} stroke={C.orange} strokeWidth={8} />
              {[0, 1, 2].map((i) => (
                <g key={i} transform={`translate(${300 + i * 130},${590 + 220 * thrown}) rotate(${60 * thrown * (i - 1)})`} opacity={1 - thrown}>
                  <circle cy={6} r={32} fill={C.ink} /><circle r={32} fill={C.orange} stroke={C.ink} strokeWidth={7} />
                </g>
              ))}
              {/* request 9's ticket waits for window 2 */}
              <g transform={`translate(${mixN(690, 1440, waits)},${450})`}>
                <rect x={-190} y={-80} width={380} height={160} rx={16} fill="#EFE7D6" stroke={C.ink} strokeWidth={7} />
                <rect x={-190} y={-80} width={380} height={42} rx={12} fill={C.orange} />
                <text x={0} y={-48} textAnchor="middle" fontFamily="Martian Mono" fontWeight={800} fontSize={28} fill={C.white}>REQUEST 9</text>
                <text x={0} y={52} textAnchor="middle" fontFamily="Martian Mono" fontWeight={800} fontSize={64} fill={C.ink}>6 → 2</text>
              </g>
              {pairsCant > 0.01 && (
                <g transform="translate(560,500)" opacity={pairsCant * (1 - oneOnly)} stroke={C.verm} strokeWidth={14} strokeLinecap="round">
                  <line x1={-30} y1={-30} x2={30} y2={30} /><line x1={-30} y1={30} x2={30} y2={-30} />
                </g>
              )}
              {oneOnly > 0.01 && (
                <g transform="translate(1300,610)" opacity={oneOnly}>
                  {[0, 1].map((i) => (
                    <g key={i} transform={`translate(${i * 130},0)`}>
                      <circle cy={6} r={42} fill={i === 0 || twoOk > 0.5 ? C.ink : "none"} />
                      <circle r={42} fill={i === 0 || twoOk > 0.5 ? C.orange : C.white} stroke={C.ink} strokeWidth={8} strokeDasharray={i === 1 && twoOk < 0.5 ? "12 10" : undefined} />
                    </g>
                  ))}
                </g>
              )}
            </svg>
            <Chip id="r-1" x={560} y={238} o={r1} size={38}>1 · unused pairs are thrown away</Chip>
            <Chip id="r-2" x={1360} y={238} o={r2} size={38}>2 · all or nothing</Chip>
            <Text id="r-cant" x={560} y={548} o={pairsCant * (1 - oneOnly)} size={42} color={C.verm}>pairs can't wait</Text>
            <Text id="r-wait" x={mixN(690, 1440, waits)} y={548} o={prog(t, cue("rules", "Requests can wait"), 0.4) * (1 - oneOnly)} size={42} color={C.teal}>requests can</Text>
            <Text id="r-one" x={1365} y={700} o={oneOnly * (1 - twoOk)} size={42} color={C.verm}>1 pair: doesn't count</Text>
            <Text id="r-two" x={1365} y={700} o={twoOk} size={42} color={C.teal}>2 pairs, same window: served</Text>
          </Stage2D>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
