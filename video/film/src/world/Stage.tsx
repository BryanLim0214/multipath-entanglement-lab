// 3D stage: frame-driven camera, studio HDRI, post FX, and a projector so HTML labels can sit on 3D points.
import React, { Suspense, useLayoutEffect, useState, useEffect } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Environment, ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom, DepthOfField, Vignette, Noise } from "@react-three/postprocessing";
import { staticFile, useVideoConfig, delayRender, continueRender, getInputProps } from "remotion";
const DBG = getInputProps() as { nofx?: boolean; noenv?: boolean };

export type Cam = { pos: [number, number, number]; target: [number, number, number]; fov: number };

export const lerpCam = (a: Cam, b: Cam, t: number): Cam => {
  const l = (x: number, y: number) => x + (y - x) * t;
  return {
    pos: [l(a.pos[0], b.pos[0]), l(a.pos[1], b.pos[1]), l(a.pos[2], b.pos[2])],
    target: [l(a.target[0], b.target[0]), l(a.target[1], b.target[1]), l(a.target[2], b.target[2])],
    fov: l(a.fov, b.fov),
  };
};

// Orbit helper: camera at angle around the y axis
export const orbitCam = (angle: number, radius: number, height: number, target: [number, number, number] = [0, 0.8, 0], fov = 35): Cam => ({
  pos: [Math.cos(angle) * radius + target[0], height, Math.sin(angle) * radius + target[2]], target, fov,
});

// Holds the frame until every suspended 3D asset (HDRI, textures) has loaded.
const Loader: React.FC = () => {
  const [h] = useState(() => delayRender("3d-assets"));
  useEffect(() => () => continueRender(h), [h]);
  return null;
};

// On mount, renders a few extra passes so PMREM (HDRI) and the effect composer are initialized
// before Remotion captures the first frame of each render tab (otherwise frame 1 of a tab is blank).
const WarmUp: React.FC = () => {
  const { advance } = useThree();
  useLayoutEffect(() => {
    const h = delayRender("3d-warmup");
    let n = 0;
    const tick = () => {
      advance(performance.now());
      n += 1;
      if (n < 4) requestAnimationFrame(tick); else continueRender(h);
    };
    requestAnimationFrame(tick);
  }, [advance]);
  return null;
};

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(...cam.pos);
    c.fov = cam.fov;
    c.near = 0.1; c.far = 200;
    c.updateProjectionMatrix();
    c.lookAt(...cam.target);
    c.updateMatrixWorld();
  });
  return null;
};

// Project a world point to screen pixels with the same camera math (for HTML labels)
export const project = (cam: Cam, p: [number, number, number], w = 1920, h = 1080) => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.1, 200);
  c.position.set(...cam.pos); c.lookAt(...cam.target); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 };
};

export const Stage: React.FC<{
  cam: Cam; children: React.ReactNode; bg?: string; dark?: number; focus?: [number, number, number] | null;
  bloom?: number; dof?: number;
}> = ({ cam, children, bg = "#0E0F12", dark = 1, focus = null, bloom = 0.85, dof = 1 }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      camera={{ position: cam.pos, fov: cam.fov }} style={{ background: bg }}>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 24, 62]} />
      <CameraRig cam={cam} />
      <Suspense fallback={<Loader />}>
        {!DBG.noenv && <Environment files={staticFile("hdri/studio_small_09_2k.hdr")} environmentIntensity={0.28} />}
        <spotLight position={[10, 16, 12]} angle={0.55} penumbra={0.8} intensity={260} color="#FFE7C8" distance={60} decay={1.6} />
        <spotLight position={[-14, 10, -12]} angle={0.6} penumbra={1} intensity={140} color="#9DB8E0" distance={60} decay={1.6} />
        {children}
        <WarmUp />
      </Suspense>
      {!DBG.nofx && <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={bloom} luminanceThreshold={0.7} luminanceSmoothing={0.25} radius={0.7} />
        {focus && dof > 0 ? <DepthOfField target={focus} focalLength={0.04 * dof} bokehScale={2.2 * dof} /> : <></>}
        <Vignette eskil={false} offset={0.22} darkness={0.62} />
        <Noise opacity={0.025} />
      </EffectComposer>}
    </ThreeCanvas>
  );
};
