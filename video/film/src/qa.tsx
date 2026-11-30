// QA instrumentation (RULES J1): every on-screen text registers its bounds each frame.
// With QA mode on (env REMOTION_QA=1 via inputProps.qa), bounds are printed as "QA|..." console lines,
// which the render log captures; tools/qa_text.py parses them and fails unsafe/overlapping/small text.
import React, { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useCurrentFrame, getInputProps } from "remotion";
import { FONT, MIN_PX } from "./theme";

const QA_ON = Boolean((getInputProps() as { qa?: boolean }).qa);
const QA_EVERY = 5; // sample every 5th frame
export const FrameOffset = createContext(0);

type Role = "title" | "body" | "label" | "caption" | "code" | "ref";

export const T: React.FC<{
  id: string; role?: Role; style?: React.CSSProperties; children: React.ReactNode; mono?: boolean; className?: string;
}> = ({ id, role = "body", style, children, mono }) => {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useCurrentFrame() + useContext(FrameOffset);
  useLayoutEffect(() => {
    if (!QA_ON || frame % QA_EVERY !== 0 || !ref.current) return;
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const op = Number(cs.opacity);
    // effective opacity through ancestors
    let eff = op, p: HTMLElement | null = el.parentElement;
    while (p) { eff *= Number(getComputedStyle(p).opacity || 1); p = p.parentElement; }
    if (eff < 0.5 || r.width === 0) return;
    const fs = parseFloat(cs.fontSize);
    const scale = r.height / Math.max(el.offsetHeight, 1);
    const words = (el.innerText || "").trim().split(/\s+/).filter(Boolean).length;
    const clipped = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    // eslint-disable-next-line no-console
    console.log(`QA|${frame}|${id}|${role}|${r.x.toFixed(0)}|${r.y.toFixed(0)}|${r.width.toFixed(0)}|${r.height.toFixed(0)}|${(fs * scale).toFixed(1)}|${words}|${clipped ? 1 : 0}|${eff.toFixed(2)}`);
  });
  const base: React.CSSProperties = {
    fontFamily: mono ? FONT.mono : FONT.sans,
    fontSize: MIN_PX[role === "code" || role === "ref" ? "label" : role],
    lineHeight: 1.18,
    whiteSpace: "pre-wrap",
  };
  return <div ref={ref} data-qa={id} style={{ ...base, ...style }}>{children}</div>;
};
