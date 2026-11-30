// Ending: the callback on the board (Blender shot "callback": request 9's two routes light up, a pair lands on each,
// the ticket is stamped SERVED), a three-tile recap, thank you, and the credits (sources, tools, AI and voice disclosure).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis } from "../anim";
import { cue, scene, TOTAL_S } from "../timeline";
import { Paper, Shot, Tag, anchorAt, Logo } from "../kit2d";
import cbJson from "../shots/callback.json";

type ShotData = { t0: number; fps: number; pos: Record<string, number[][]> };
const CB = cbJson as ShotData;
const nCB = CB.pos.ticket.length;

const Tile: React.FC<{ id: string; x: number; o: number; head: string; sub: string; col: string; mark: string }> = ({ id, x, o, head, sub, col, mark }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: 290, width: 480, height: 420, opacity: o, transform: `translateY(${(1 - o) * 26}px)`, background: C.white,
      border: `6px solid ${C.ink}`, borderRadius: 26, boxShadow: `0 12px 0 ${C.ink}`, padding: "30px 34px", boxSizing: "border-box" }}>
      <div style={{ width: 96, height: 96, borderRadius: 48, background: col, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <T id={`${id}-m`} role="title" style={{ fontSize: 60, fontWeight: 900, color: C.white }}>{mark}</T>
      </div>
      <T id={`${id}-h`} role="body" style={{ fontSize: 48, fontWeight: 850, marginTop: 26, lineHeight: 1.1 }}>{head}</T>
      <T id={`${id}-s`} role="label" style={{ fontSize: 34, fontWeight: 600, color: C.grey, marginTop: 14, lineHeight: 1.2 }}>{sub}</T>
    </div>
  ) : null;

export const ActEnd: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const sC = scene("callback"), sT = scene("thanks");
  const cbEnd = CB.t0 + nCB / FPS;
  const in3d = t < cbEnd;
  const recap = vis(t, cbEnd - 0.3, sT.vo + 0.2, 0.35, 0.3);
  const thanks = vis(t, sT.vo - 0.2, sT.end + 0.4, 0.4, 0.4);
  const credits = vis(t, sT.end + 0.3, TOTAL_S + 1, 0.5, 0.5);
  const s6 = anchorAt(CB, "s6", t), s2 = anchorAt(CB, "s2", t), s5 = anchorAt(CB, "s5", t), s3 = anchorAt(CB, "s3", t), tk = anchorAt(CB, "ticket", t);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      {in3d && (
        <AbsoluteFill>
          <Shot name="callback" t={t} t0={CB.t0} frames={nCB} />
          <Tag id="cb-r1" x={(s6.x + s5.x) / 2} y={Math.min(800, Math.max(s6.y, s5.y) + 180)} o={vis(t, cue("callback", "Allowed to split") + 0.4, cbEnd, 0.3, 0.2)} text="route 6-5-2" accent={C.orange} size={32} />
          <Tag id="cb-r2" x={Math.min(1560, (s6.x + s3.x) / 2 + 210)} y={Math.max(230, (s6.y + s3.y) / 2 + 30)} o={vis(t, cue("callback", "Allowed to split") + 0.6, cbEnd, 0.3, 0.2)} text="route 6-3-2" accent={C.orange} size={32} />
          <Tag id="cb-last" x={Math.min(1500, tk.x)} y={tk.y - 130} o={vis(t, cue("callback", "very last"), cbEnd, 0.3, 0.2)} text="window 5 · its last chance" size={32} />
          <Tag id="cb-yes" x={420} y={250} o={vis(t, cue("callback", "yes"), cue("callback", "Allowed to split"), 0.3, 0.3)} text="yes · same run, same luck" accent={C.teal} />
        </AbsoluteFill>
      )}
      {recap > 0.01 && (
        <AbsoluteFill style={{ opacity: recap }}>
          <Paper />
          <Tile id="rc1" x={192} o={prog(t, cue("callback", "Splitting helped"), 0.5)} head="splitting helps" sub="when pairs are scarce" col={C.teal} mark="+" />
          <Tile id="rc2" x={720} o={prog(t, cue("callback", "and hurt"), 0.5)} head="splitting hurts" sub="when messages get lost" col={C.verm} mark="−" />
          <Tile id="rc3" x={1248} o={prog(t, cue("callback", "And the rule"), 0.5)} head="the padlock" sub="the rule meant to save room was the biggest cost" col={C.slate} mark="!" />
        </AbsoluteFill>
      )}
      {thanks > 0.01 && (
        <AbsoluteFill style={{ opacity: thanks, background: C.ink }}>
          <div style={{ position: "absolute", left: 192, top: 300 }}>
            <T id="th-t" role="title" style={{ fontSize: 130, fontWeight: 880, color: C.white, lineHeight: 1 }}>Thank you</T>
            <T id="th-n" role="body" style={{ fontSize: 44, fontWeight: 700, color: C.orange, marginTop: 34, opacity: prog(t, cue("thanks", "Now we'll"), 0.5) }}>
              next: our checks, the gap with the paper, and our change</T>
            <T id="th-who" role="label" mono style={{ fontSize: 32, color: "#B9B2A5", marginTop: 26 }}>Panhapiseth Lim · Victor Akinmade · UTPB</T>
          </div>
        </AbsoluteFill>
      )}
      {credits > 0.01 && (
        <AbsoluteFill style={{ opacity: credits, background: C.ink }}>
          <div style={{ position: "absolute", left: 192, top: 120, transformOrigin: "50% 40%", transform: `scale(${1 + 0.025 * Math.min(1, Math.max(0, (t - sT.end) / 16))})`, width: 1536, display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 70, rowGap: 34 }}>
            <div>
              <T id="cr-src-h" role="label" mono style={{ fontSize: 32, color: C.orange }}>SOURCES</T>
              <T id="cr-src" role="label" style={{ fontSize: 32, color: C.white, marginTop: 10, lineHeight: 1.3 }}>
                J. Halder, E. Matus, G. Fettweis. On the Concurrent Multipath Entanglement Distribution in Quantum Networks. IEEE GLOBECOM 2024.</T>
              <T id="cr-src2" role="label" style={{ fontSize: 32, color: C.white, marginTop: 10, lineHeight: 1.3 }}>
                S. DiAdamo et al. QuNetSim. IEEE Transactions on Quantum Engineering, 2021.</T>
            </div>
            <div>
              <T id="cr-ai-h" role="label" mono style={{ fontSize: 32, color: C.orange }}>AI AND VOICE</T>
              <T id="cr-ai" role="label" style={{ fontSize: 32, color: C.white, marginTop: 10, lineHeight: 1.3 }}>
                AI agents wrote the code, tests and first drafts (Claude Code by Anthropic; Codex by OpenAI for critiques). We directed the work, made the decisions and checked every result.</T>
              <T id="cr-voice" role="label" style={{ fontSize: 32, color: C.white, marginTop: 10, lineHeight: 1.3 }}>
                Narration: a synthetic voice clone of Panhapiseth Lim (Fish Audio). Music: original, made in code.</T>
            </div>
            <div>
              <T id="cr-tools-h" role="label" mono style={{ fontSize: 32, color: C.orange }}>MADE WITH</T>
              <div style={{ display: "flex", gap: 30, alignItems: "center", marginTop: 16, flexWrap: "wrap" }}>
                {["python.png", "networkx.png", "numpy.png", "highs.png", "qunetsim.png", "github.png"].map((s) => <div key={s} style={{ background: C.paper, borderRadius: 12, padding: "8px 12px", display: "flex" }}><Logo src={s} h={44} /></div>)}
              </div>
              <T id="cr-tools" role="label" style={{ fontSize: 30, color: "#D9D3C7", marginTop: 14, lineHeight: 1.3 }}>
                Blender (3D), Remotion (animation), Poly Haven (CC0 textures and light), Lucide icons, Mona Sans and Martian Mono (SIL OFL).</T>
            </div>
            <div>
              <T id="cr-who-h" role="label" mono style={{ fontSize: 32, color: C.orange }}>A QUANTUM NETWORKS FINAL PROJECT</T>
              <T id="cr-who" role="body" style={{ fontSize: 38, fontWeight: 800, color: C.white, marginTop: 12, whiteSpace: "nowrap" }}>Panhapiseth Lim · Victor Akinmade</T>
              <div style={{ marginTop: 18 }}><Logo src="utpb_white.png" h={70} /></div>
              <T id="cr-repo" role="label" mono style={{ fontSize: 21, color: "#B9B2A5", marginTop: 14, whiteSpace: "nowrap" }}>github.com/BryanLim0214/multipath-entanglement-lab</T>
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
