import React from "react";
import { Composition, Sequence, continueRender, delayRender, Audio, staticFile, AbsoluteFill } from "remotion";
import { fontsReady } from "./fonts";
import { FrameOffset } from "./qa";
import { ACTS, TOTAL_FRAMES, SCENES } from "./timeline";
import { FPS, C } from "./theme";
import { Chapter } from "./chapter";
import { ActOpen } from "./acts/ActOpen";
import { ActParts } from "./acts/ActParts";
import { ActSplit } from "./acts/ActSplit";
import { ActPartA } from "./acts/ActPartA";
import { ActPartB } from "./acts/ActPartB";
import { ActPartC } from "./acts/ActPartC";
import { ActHonest } from "./acts/ActHonest";
import { ActAgents } from "./acts/ActAgents";
import { ActEnd } from "./acts/ActEnd";

const h = delayRender("fonts");
fontsReady.then(() => continueRender(h));

const ACT_COMPONENTS: Record<string, React.FC<{ t0?: number }>> = {
  open: ActOpen, parts: ActParts, split: ActSplit, partA: ActPartA, partB: ActPartB, partC: ActPartC,
  honest: ActHonest, agents: ActAgents, end: ActEnd,
};

const f = (s: number) => Math.round(s * FPS);

// Narration for studio preview only (the final audio is mixed in ffmpeg; renders use --muted)
const Narration: React.FC<{ from?: number }> = ({ from = 0 }) => (
  <>{SCENES.map((s) => (
    <Sequence key={s.id} from={f(s.vo) - from} durationInFrames={f(s.dur) + 2}>
      <Audio src={staticFile(`vo/scene_${s.id}.wav`)} />
    </Sequence>
  ))}</>
);

const ActBody: React.FC<{ id: string; start: number }> = ({ id, start }) => {
  const Comp = ACT_COMPONENTS[id];
  return (
    <FrameOffset.Provider value={f(start)}>
      <AbsoluteFill style={{ background: C.dark }}>{Comp ? <Comp t0={start} /> : null}</AbsoluteFill>
      <Chapter act={id} t0={start} />
    </FrameOffset.Provider>
  );
};

const Film: React.FC = () => (
  <>
    {ACTS.map((a) => (
      <Sequence key={a.id} from={f(a.start)} durationInFrames={f(a.end) - f(a.start)}>
        <ActBody id={a.id} start={a.start} />
      </Sequence>
    ))}
    <Narration />
  </>
);

const ActComp: React.FC<{ act: string }> = ({ act }) => {
  const a = ACTS.find((x) => x.id === act)!;
  return (<><ActBody id={act} start={a.start} /><Narration from={f(a.start)} /></>);
};

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    {ACTS.map((a) => (
      <Composition key={a.id} id={`Act-${a.id}`} component={ActComp} defaultProps={{ act: a.id }}
        durationInFrames={f(a.end) - f(a.start)} fps={FPS} width={1920} height={1080} />
    ))}
  </>
);
