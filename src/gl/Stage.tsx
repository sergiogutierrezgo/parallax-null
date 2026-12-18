// Fixed full-screen R3F canvas: one loop (Ticker), camera rig, environment, glass and the scenes.
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import { ACESFilmicToneMapping, type PerspectiveCamera } from "three";
import type { Capabilities } from "../core/capabilities";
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
  useFrame(({ camera, size }) => syncProxies(camera as PerspectiveCamera, size.width, size.height));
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
  return (
    <div className="stage" aria-hidden="true">
      <Canvas
        frameloop={hidden ? "never" : "always"}
        dpr={[1, mobile ? 1.5 : 2]}
        camera={{ fov: 35, position: [0, 0, 10], near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
        }}
      >
        <color attach="background" args={[colors.bg]} />
        <fog attach="fog" args={[colors.bg, 8, 22]} />
        <Ticker />
        <CameraRig finePointer={caps.finePointer} />
        <Suspense fallback={null}>
          <Environment />
          <GlassNull mobile={mobile} finePointer={caps.finePointer} />
          <Dust mobile={mobile} />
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
        <ProxySync />
      </Canvas>
    </div>
  );
}
