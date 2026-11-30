// Cold open (Blender shot "open", film 0-36 s) with 2D labels pinned to the real objects, then the title and promise.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS } from "../theme";
import { T } from "../qa";
import { prog, vis, E } from "../anim";
import { cue, scene } from "../timeline";
import { Shot, Tag, anchorAt } from "../kit2d";
import openJson from "../shots/open.json";

const OPEN = openJson as { t0: number; fps: number; pos: Record<string, number[][]> };
const OPEN_FRAMES = OPEN.pos.ticket.length;

export const ActOpen: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const t = useCurrentFrame() / FPS + t0;
  const hookEnd = OPEN_FRAMES / FPS;
  const title = scene("title");

  // labels pinned to the 3D objects
  const tk = anchorAt(OPEN, "ticket", t), s6 = anchorAt(OPEN, "s6", t), s5 = anchorAt(OPEN, "s5", t), st = anchorAt(OPEN, "stack", t);
  const realO = vis(t, 2.2, cue("hook", "Along the way") - 0.3, 0.4, 0.3);
  const linkO = vis(t, cue("hook", "sits a link"), cue("hook", "Think of each try") - 0.2, 0.3, 0.3);
  const triesO = vis(t, cue("hook", "six tries") + 0.2, cue("hook", "pair is made") - 0.1, 0.3, 0.25);
  const pairO = vis(t, cue("hook", "pair is made") + 0.2, cue("hook", "Kept to one route") - 0.1, 0.3, 0.25);
  const lm = { x: (s6.x + s5.x) / 2, y: (s6.y + s5.y) / 2 };

  // title: the last frame of the shot, darkened, with the title and the promise
  const tIn = prog(t, title.vo - 0.6, 0.9, E.enter);
  const promise = prog(t, cue("title", "Stick around"), 0.6, E.enter);
  const twoRoutes = prog(t, cue("title", "two weak routes"), 0.8, E.enter);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <Shot name="open" t={Math.min(t, hookEnd - 1 / FPS)} t0={0} frames={OPEN_FRAMES}
        style={{ filter: `blur(${10 * tIn}px) brightness(${1 - 0.55 * tIn})`, transform: `scale(${1 + 0.04 * tIn})` }} />
      {t < title.vo - 0.2 && (
        <>
          <Tag id="open-real" x={Math.min(1500, tk.x)} y={tk.y - 170} o={realO} text="a real request from our runs" accent={C.orange} />
          <Tag id="open-link" x={lm.x} y={lm.y - 90} o={linkO} text="a link" lead={50} />
          <Tag id="open-tries" x={st.x + 10} y={st.y - 120} o={triesO} text="6 tries this window" lead={60} />
          <Tag id="open-pair" x={(s6.x + s5.x) / 2} y={Math.max(230, Math.min(s6.y, s5.y) - 160)} o={pairO} text="heads: a pair" accent={C.orange} />
        </>
      )}
      {tIn > 0.01 && (
        <AbsoluteFill style={{ opacity: tIn }}>
          <div style={{ position: "absolute", left: 192, top: 200, width: 1536 }}>
            <T id="title-kicker" role="label" mono style={{ color: C.orange, letterSpacing: 3, fontSize: 32 }}>A QUANTUM NETWORKS FINAL PROJECT</T>
            <T id="title-main" role="title" style={{ color: C.white, fontWeight: 850, fontStretch: "88%", fontSize: 122, lineHeight: 1.0, marginTop: 18 }}>
              Does splitting the load help?</T>
            <T id="title-cite" role="label" style={{ color: "#D9D3C7", marginTop: 26, fontSize: 32, maxWidth: 1400 }}>
              Rechecking Halder, Matus and Fettweis, "On the Concurrent Multipath Entanglement Distribution in Quantum Networks", IEEE GLOBECOM 2024</T>
            <T id="title-names" role="label" mono style={{ color: "#B9B2A5", marginTop: 18, fontSize: 30 }}>Panhapiseth Lim · Victor Akinmade · UTPB</T>
          </div>
          {/* the promise: two thin routes against one thick one */}
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, opacity: promise }}>
            <g transform="translate(192,640)">
              <line x1={0} y1={40} x2={520 * twoRoutes} y2={40} stroke={C.slate} strokeWidth={26} strokeLinecap="round" />
              <line x1={760} y1={16} x2={760 + 520 * twoRoutes} y2={16} stroke={C.orange} strokeWidth={12} strokeLinecap="round" />
              <line x1={760} y1={64} x2={760 + 520 * twoRoutes} y2={64} stroke={C.orange} strokeWidth={12} strokeLinecap="round" />
              <text x={600} y={56} fontFamily="Mona Sans" fontWeight={800} fontSize={44} fill={C.white} opacity={twoRoutes}>vs</text>
            </g>
          </svg>
          <div style={{ position: "absolute", left: 192, top: 730, width: 520, textAlign: "center", opacity: twoRoutes }}>
            <T id="title-one" role="label" style={{ color: "#D9D3C7", fontSize: 38, fontWeight: 700 }}>one route</T></div>
          <div style={{ position: "absolute", left: 952, top: 730, width: 520, textAlign: "center", opacity: twoRoutes }}>
            <T id="title-two" role="label" style={{ color: C.orangeSoft, fontSize: 38, fontWeight: 700 }}>two weak routes</T></div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
