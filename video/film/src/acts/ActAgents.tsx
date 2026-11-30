// Chapter 07, "How did two students build this?": the honest part (AI agents wrote the code), the agent team as
// printed cards (Blender shot "cards"), the rules quoted from builder.md, the loop with the real counts, and one
// rejection checked against QuNetSim's own code, then the real code that replaced it and the rerun commands.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E, clamp01 } from "../anim";
import { cue, scene } from "../timeline";
import { Paper, Shot, Tag, anchorAt, Kicker, Logo, Stamp, Coin } from "../kit2d";
import cardsJson from "../shots/cards.json";

type ShotData = { t0: number; fps: number; pos: Record<string, number[][]> };
const CARDS = cardsJson as ShotData;
const nCards = CARDS.pos.lead.length;
const AI_LOG_ROWS = 35, AI_LOG_REJECTED = 9;   // AI_LOG.md: 35 rows, 9 record a rejection (checked 2026-11-30)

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

// builder.md, quoted exactly (lines 11, 19, 20, 21, 13)
const RULES: [string, string, string][] = [
  ["Touch only", "Scope:", "touch only the files your task names."],
  ["Never weaken", "Tests:", "Never weaken a test to make it pass."],
  ["Never guess", "Library facts:", "Never guess a function name."],
  ["Never type", "No fabrication:", "never type numbers into results, figures, or docs by hand."],
  ["And if a choice", "Assumptions:", "If you need a choice that has no A-number, stop and report it."],
];

// partB_qunetsim/budget.py lines 28 to 33, exactly
const CODE = [
  ["28", "k = self.key(a, b)"],
  ["29", "if self.left[k] == 0:"],
  ["30", "    return None"],
  ["31", "self.left[k] -= 1"],
  ["32", "self.used += 1"],
  ["33", "return bool(self.rngs[k].random() < self.q)"],
];

export const ActAgents: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sT = scene("ai_team"), sR = scene("ai_rules"), sL = scene("ai_loop"), sX = scene("ai_reject");

  // ---------------- the honest part, then the cards (3D)
  const honest = vis(t, sT.vo - 0.4, CARDS.t0 + 0.3, 0.4, 0.3);
  const didnt = prog(t, cue("ai_team", "we didn't type"), 0.5), agents = prog(t, cue("ai_team", "agents did"), 0.5);
  const inCards = t >= CARDS.t0 && t < CARDS.t0 + nCards / FPS;
  const helperNote = vis(t, cue("ai_team", "each helper is"), cue("ai_team", "A builder") - 0.1, 0.3, 0.3);

  // ---------------- the rules from builder.md
  const rulesO = vis(t, sR.vo - 0.3, sR.end + 0.2, 0.4, 0.3);
  const ruleOn = RULES.map(([c]) => prog(t, cue("ai_rules", c), 0.35));
  const cur = ruleOn.reduce((k, p, i) => (p > 0.5 ? i : k), -1);

  // ---------------- the loop
  const loopO = vis(t, sL.vo - 0.3, sL.end + 0.2, 0.4, 0.3);
  const NODES: [string, string, string][] = [["We asked", "we ask", C.ink], ["A builder built", "a builder builds", C.teal], ["The reviewer attacked", "the reviewer attacks", C.verm],
    ["Programs judged", "programs judge", C.slate], ["we decided", "we keep, change or reject", C.orange]];
  const nodeOn = NODES.map(([c]) => prog(t, cue("ai_loop", c), 0.4));
  const lit = nodeOn.reduce((k, p, i) => (p > 0.5 ? i : k), -1);
  const counts = prog(t, cue("ai_loop", "Our log holds"), 1.0);
  const rej = prog(t, cue("ai_loop", "nine are rejections"), 0.6);
  const LY = 420;
  const LX = (i: number) => 300 + i * 330;
  // a token rides the loop: along the steps, then the way back
  const tokenAt = (u: number): [number, number] => {
    const f = ((u % 1) + 1) % 1;
    if (f < 0.7) return [LX(0) + (LX(4) - LX(0)) * (f / 0.7), LY];
    const s = (f - 0.7) / 0.3, x0 = LX(4), x1 = LX(0);
    const bx = (1 - s) ** 3 * x0 + 3 * (1 - s) ** 2 * s * x0 + 3 * (1 - s) * s ** 2 * x1 + s ** 3 * x1;
    const by = (1 - s) ** 3 * (LY + 70) + 3 * (1 - s) ** 2 * s * (LY + 230) + 3 * (1 - s) * s ** 2 * (LY + 230) + s ** 3 * (LY + 70);
    return [bx, by];
  };
  // before the last step lights, the token walks to the current step; after, it loops
  const token: [number, number] = nodeOn[4] < 1 ? [LX(Math.max(0, lit)), LY - 92 + 7 * Math.sin(t * 5)] : tokenAt((t - cue("ai_loop", "we decided") - 0.6) * 0.32);

  // ---------------- one rejection, the replacement, rerun
  const rejO = vis(t, sX.vo - 0.3, sX.end + 0.3, 0.4, 0.35);
  const plan = prog(t, cue("ai_reject", "planned to make"), 0.6);
  const read = prog(t, cue("ai_reject", "We read"), 0.6);
  const never = prog(t, cue("ai_reject", "never touches"), 0.4);
  const stampAt = cue("ai_reject", "rejected the plan");
  const own = prog(t, cue("ai_reject", "built our own"), 0.6);
  const rerun = prog(t, cue("ai_reject", "anyone can rerun"), 0.6);
  const codeLine = clamp01((t - cue("ai_reject", "built our own")) / 2.2) * CODE.length;

  return (
    <AbsoluteFill>
      <Paper />
      {honest > 0.01 && (
        <AbsoluteFill style={{ opacity: honest }}>
          <Kicker id="k-ag" text="07 · HOW WE BUILT IT" o={1} />
          <Text id="ag-honest" x={960} y={260} o={prog(t, sT.vo, 0.5)} size={46} color={C.grey}>the honest part</Text>
          <Text id="ag-didnt" x={960} y={360} o={didnt} size={88} weight={850}>we didn't type the code</Text>
          <div style={{ position: "absolute", left: 960, top: 520, transform: "translateX(-50%)", opacity: agents, display: "flex", alignItems: "center", gap: 26 }}>
            <T id="ag-did" role="title" style={{ fontSize: 88, fontWeight: 850, color: C.orange }}>AI agents did</T>
          </div>
          <Text id="ag-we" x={960} y={680} o={agents} size={40} color={C.ink}>we set the goals, made the decisions, and checked</Text>
        </AbsoluteFill>
      )}
      {inCards && (
        <AbsoluteFill>
          <Shot name="cards" t={t} t0={CARDS.t0} frames={nCards} />
          <Tag id="ag-lead" x={anchorAt(CARDS, "lead", t).x} y={anchorAt(CARDS, "lead", t).y - 20} o={vis(t, cue("ai_team", "Claude Code"), cue("ai_team", "It split"), 0.3, 0.3)}
            text={<span style={{ display: "inline-flex", alignItems: "center", gap: 14 }}><Logo src="anthropic.png" h={30} style={{ filter: "invert(1)" }} />the lead agent</span>} />
          <Chip id="ag-helper" x={960} y={190} o={helperNote} bg={C.ink} size={38}>each helper = a written set of instructions</Chip>
          <Tag id="ag-codex" x={anchorAt(CARDS, "codex", t).x} y={anchorAt(CARDS, "codex", t).y - 20} o={vis(t, cue("ai_team", "And Codex"), CARDS.t0 + nCards / FPS, 0.3, 0.2)}
            text="outside critic · OpenAI" />
        </AbsoluteFill>
      )}

      {rulesO > 0.01 && (
        <AbsoluteFill style={{ opacity: rulesO }}>
          <Kicker id="k-ar" text="07 · OUR RULES, QUOTED FROM THE BUILDER'S INSTRUCTIONS" o={1} />
          <div style={{ position: "absolute", left: 192, top: 160, width: 1536, paddingBottom: 18, background: C.ink, borderRadius: 26, boxShadow: "0 14px 0 #000", overflow: "hidden" }}>
            <div style={{ height: 64, background: "#22262E", display: "flex", alignItems: "center", gap: 12, padding: "0 26px" }}>
              {["#E35205", "#C8963E", "#1F8A84"].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
              <T id="ar-file" role="label" mono style={{ fontSize: 30, color: "#B9B2A5", marginLeft: 16 }}>.claude/agents/builder.md</T>
            </div>
            {RULES.map(([, key, text], i) => (
              <div key={i} style={{ display: "flex", gap: 20, alignItems: "baseline", padding: "16px 34px", margin: "8px 18px", borderRadius: 14,
                background: i === cur ? "rgba(227,82,5,0.22)" : "transparent", opacity: ruleOn[i] > 0.01 ? 0.35 + 0.65 * ruleOn[i] : 0.3 }}>
                <T id={`ar-k${i}`} role="label" mono style={{ fontSize: 27, fontWeight: 700, color: i === cur ? C.orange : "#8E96A3", width: 350, flex: "none", whiteSpace: "nowrap" }}>{`- ${key}`}</T>
                <T id={`ar-t${i}`} role="body" style={{ fontSize: 36, fontWeight: 700, color: C.white, lineHeight: 1.2 }}>{text}</T>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      )}

      {loopO > 0.01 && (
        <AbsoluteFill style={{ opacity: loopO }}>
          <Kicker id="k-al" text="07 · EVERY TASK, THE SAME LOOP" o={1} />
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            {/* five steps left to right, and the way back to the start for the next task */}
            <line x1={LX(0)} y1={LY} x2={LX(4)} y2={LY} stroke={C.ink} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
            <path d={`M${LX(4)},${LY + 70} C${LX(4)},${LY + 230} ${LX(0)},${LY + 230} ${LX(0)},${LY + 70}`} fill="none" stroke={C.ink} strokeWidth={6}
              strokeDasharray="4 14" strokeLinecap="round" opacity={nodeOn[4]} />
            <path d={`M${LX(0) - 16},${LY + 92} L${LX(0)},${LY + 70} L${LX(0) + 16},${LY + 92}`} fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" opacity={nodeOn[4]} />
            {lit >= 0 && (() => {
              const [x, y] = token;
              return <circle cx={x} cy={y} r={16} fill={C.orange} stroke={C.ink} strokeWidth={5} />;
            })()}
            {NODES.map(([, , col], i) => (
              <g key={i} transform={`translate(${LX(i)},${LY}) scale(${0.8 + 0.2 * nodeOn[i]})`} opacity={0.25 + 0.75 * nodeOn[i]}>
                <circle r={64} fill={i === lit ? col : C.white} stroke={C.ink} strokeWidth={7} />
                <text y={22} textAnchor="middle" fontFamily="Martian Mono" fontWeight={800} fontSize={58} fill={i === lit ? C.white : C.ink}>{i + 1}</text>
              </g>
            ))}
          </svg>
          {/* what "programs judge" means, under step 4, until we decide */}
          <div style={{ position: "absolute", left: LX(3), top: LY + 96, transform: "translateX(-50%)", textAlign: "center",
            opacity: vis(t, cue("ai_loop", "tests that know"), cue("ai_loop", "And we decided"), 0.35, 0.3) }}>
            <T id="al-tests" role="label" style={{ fontSize: 30, fontWeight: 700, color: C.slate, whiteSpace: "nowrap" }}>tests with known answers</T>
            <T id="al-check" role="label" style={{ fontSize: 30, fontWeight: 700, color: C.slate, whiteSpace: "nowrap", marginTop: 6,
              opacity: prog(t, cue("ai_loop", "rule checker"), 0.35) }}>+ a rule checker for every plan</T>
          </div>
          {NODES.map(([, label], i) => (
            <div key={i} style={{ position: "absolute", left: LX(i) - 150, top: LY - 200, width: 300, textAlign: "center", opacity: nodeOn[i] }}>
              <T id={`al-${i}`} role="body" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1, color: i === lit ? C.ink : C.grey }}>{label}</T>
            </div>
          ))}
          <div style={{ position: "absolute", left: 960, top: 690, transform: "translateX(-50%)", display: "flex", alignItems: "baseline", gap: 26, opacity: counts }}>
            <T id="al-n" role="title" mono style={{ fontSize: 96, fontWeight: 800, lineHeight: 1 }}>{`${Math.round(AI_LOG_ROWS * counts)}`}</T>
            <T id="al-n-l" role="body" style={{ fontSize: 40, fontWeight: 700 }}>decisions in our AI log</T>
            <T id="al-r" role="title" mono style={{ fontSize: 96, fontWeight: 800, color: C.verm, marginLeft: 30, lineHeight: 1, opacity: rej }}>{`${Math.round(AI_LOG_REJECTED * rej)}`}</T>
            <T id="al-r-l" role="body" style={{ fontSize: 40, fontWeight: 700, color: C.verm, opacity: rej }}>rejected</T>
          </div>
        </AbsoluteFill>
      )}

      {rejO > 0.01 && (
        <AbsoluteFill style={{ opacity: rejO }}>
          <Kicker id="k-ax" text="07 · ONE AI PLAN WE REJECTED" o={1} />
          <div style={{ position: "absolute", left: 192, top: 190, width: 700, opacity: plan * (1 - own), transform: `translateY(${(1 - plan) * 24}px) rotate(-1.5deg)`,
            background: C.white, border: `6px solid ${C.ink}`, borderRadius: 22, padding: "30px 36px", boxShadow: `0 12px 0 ${C.ink}` }}>
            <T id="ax-k" role="label" mono style={{ fontSize: 30, color: C.grey }}>THE AI'S PLAN</T>
            <T id="ax-plan" role="body" style={{ fontSize: 46, fontWeight: 800, marginTop: 12, lineHeight: 1.15 }}>make links fail with QuNetSim's built-in link loss</T>
          </div>
          <div style={{ position: "absolute", left: 980, top: 190, width: 748, opacity: read * (1 - own), transform: `translateY(${(1 - read) * 24}px)`,
            background: C.ink, borderRadius: 22, padding: "30px 36px", boxShadow: "0 12px 0 #000" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Logo src="qunetsim.png" h={52} />
              <T id="ax-src" role="label" mono style={{ fontSize: 26, color: "#B9B2A5", whiteSpace: "nowrap" }}>QuNetSim's own code, installed</T>
            </div>
            <T id="ax-find" role="body" style={{ fontSize: 44, fontWeight: 800, color: C.white, marginTop: 18, lineHeight: 1.18, opacity: never }}>
              link loss acts on qubits sent over a link, never on entangled pairs</T>
          </div>
          <Stamp t={t} a={stampAt} x={540} y={500} text="REJECTED" id="ax-stamp" size={96} rot={-7} />
          {/* the replacement: our own coin tosses (budget.py) */}
          {own > 0.01 && (
            <div style={{ position: "absolute", left: 192, top: 190, width: 1536, opacity: own, display: "flex", gap: 40 }}>
              <div style={{ flex: "none", width: 1060, boxSizing: "border-box", background: C.ink, borderRadius: 22, padding: "26px 32px", boxShadow: "0 12px 0 #000" }}>
                <T id="ax-file" role="label" mono style={{ fontSize: 24, color: "#B9B2A5", whiteSpace: "nowrap" }}>partB_qunetsim/budget.py · one try on a link</T>
                {CODE.map(([n, line], i) => (
                  <div key={i} style={{ display: "flex", gap: 24, marginTop: 12, opacity: clamp01(codeLine - i) }}>
                    <T id={`ax-n${i}`} role="code" mono style={{ fontSize: 28, color: "#6E7684", width: 46 }}>{n}</T>
                    <T id={`ax-l${i}`} role="code" mono style={{ fontSize: 28, color: i === 5 ? C.orangeSoft : C.white, whiteSpace: "pre" }}>{line}</T>
                  </div>
                ))}
              </div>
              <svg width="436" height="460">
                {[0, 1, 2, 3, 4, 5].map((i) => <Coin key={i} x={70 + (i % 3) * 148} y={110 + Math.floor(i / 3) * 160} r={58}
                  heads={[true, false, true, true, false, true][i]} spin={((t - cue("ai_reject", "coin tosses")) * 1.2 + i * 0.13) % 1} s={own} />)}
              </svg>
            </div>
          )}
          {rerun > 0.01 && (
            <div style={{ position: "absolute", left: 192, top: 660, width: 1536, boxSizing: "border-box", opacity: rerun, background: "#22262E", borderRadius: 18, padding: "20px 30px",
              boxShadow: "0 10px 0 #000" }}>
              <T id="ax-run" role="code" mono style={{ fontSize: 34, color: C.white }}>{"> python run_all.py --quick      # anyone can rerun the study"}</T>
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
