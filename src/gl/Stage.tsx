// Fixed full-screen R3F canvas: one loop (Ticker), camera rig, environment, glass and the scenes.
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { lazy, Suspense, useEffect, useState } from "react";
import { ACESFilmicToneMapping, type PerspectiveCamera } from "three";
import type { Capabilities } from "../core/capabilities";
import { pn } from "../core/debug";
import { tickPointer } from "../core/pointer";
import { tickScroll } from "../core/scroll";
import { setSceneIndex, state } from "../core/store";
import { CameraRig } from "./CameraRig";
import { Environment } from "./Environment";
import { GlassNull } from "./GlassNull";
import { Dust } from "./Dust";
import { Contact } from "./scenes/Contact";
import { Hero } from "./scenes/Hero";
import { Loader } from "./scenes/Loader";
import { Manifesto } from "./scenes/Manifesto";
import { Nav } from "./scenes/Nav";
import { Work } from "./scenes/Work";
import { colors } from "./typeScale";
import { syncProxies } from "./useHitProxy";

const Effects = lazy(() => import("./Effects").then((m) => ({ default: m.Effects })));

const SECTIONS = ["hero", "work", "manifesto", "contact"] as const;

function Ticker() {
  useFrame((_, delta) => {
    tickScroll(performance.now());
    tickPointer(Math.min(delta, 0.1));
    const i = SECTIONS.findIndex((id) => state.sectionProgress[id] < 1);
    setSceneIndex(i < 0 ? SECTIONS.length - 1 : i);
  }, -2);
  return null;
}

/** Last subscriber: runs after every scene transform of the frame is final. */
function ProxySync() {
  useFrame(({ camera, size, gl }) => {
    syncProxies(camera as PerspectiveCamera, size.width, size.height);
    pn.frames++;
    pn.dpr = gl.getPixelRatio();
  });
  return null;
}

/** Mounts after every scene resolved its Suspense: tells the loader the scene is built. */
function Ready() {
  useEffect(() => {
    state.sceneReady = true;
  }, []);
  return null;
}

export function Stage({ caps }: { caps: Capabilities }) {
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const on = (): void => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  const mobile = caps.tier === "mobile";
  const low = caps.low;
  const maxDpr = low ? 1.5 : 2;
  const [dpr, setDpr] = useState(maxDpr);
  // design-system §7: below 40 fps for ~2 s the tier drops (transmission samples 4, bloom off)
  const [degraded, setDegraded] = useState(false);
  return (
    <div className="stage" aria-hidden="true">
      <Canvas
        frameloop={hidden ? "never" : "always"}
        dpr={dpr}
        camera={{ fov: 35, position: [0, 0, 10], near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
        }}
      >
        <color attach="background" args={[colors.bg]} />
        <fog attach="fog" args={[colors.bg, 8, 22]} />
        <PerformanceMonitor
          bounds={() => [40, 200]}
          onChange={({ factor }) => setDpr(Math.round((1 + (maxDpr - 1) * factor) * 100) / 100)}
          onDecline={() => setDegraded(true)}
        />
        <Ticker />
        <CameraRig finePointer={caps.finePointer} />
        <Suspense fallback={null}>
          <Environment />
          <GlassNull mobile={mobile} low={low || degraded} finePointer={caps.finePointer} />
          <Dust mobile={low} />
          <Hero />
          <Work mobile={mobile} finePointer={caps.finePointer} />
          <Manifesto mobile={mobile} />
          <Contact />
          <Nav />
          <Ready />
        </Suspense>
        <Suspense fallback={null}>
          <Loader />
        </Suspense>
        <Suspense fallback={null}>
          <Effects low={low} bloom={!degraded} />
        </Suspense>
        <ProxySync />
      </Canvas>
    </div>
  );
}
