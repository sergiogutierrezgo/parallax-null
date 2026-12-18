// Loader: camera-attached mono counter + growing hairline driven by real progress (fonts, scene mount, text layout, shader warm-up).
import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { preloadFont } from "troika-three-text";
import { allGlyphs } from "../../content";
import { lockScroll } from "../../core/scroll";
import { state } from "../../core/store";
import { CameraAttached } from "../CameraAttached";
import { clamp01, easeOut } from "../ease";
import { useTypeScale } from "../typeScale";

const FONTS = ["/fonts/Unbounded-800.woff", "/fonts/Unbounded-400.woff", "/fonts/Geist-400.woff", "/fonts/GeistMono-400.woff"];
const KEY = "pn-visited";
const EXIT = 0.7;
/** Items counted in the real progress: the fonts plus scene mount, text layout and shader warm-up. */
const ITEMS = FONTS.length + 3;

type TroikaText = Mesh & { text: string; fillOpacity: number; sync: () => void };

export function Loader() {
  const { s, vw, vh } = useTypeScale();
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);
  const height = useThree((st) => st.size.height);
  const counter = useRef<Mesh>(null);
  const line = useRef<Mesh>(null);
  const lineMat = useRef<MeshBasicMaterial>(null);
  const fonts = useRef(0);
  const compiled = useRef(false);
  const t0 = useRef(performance.now());
  const compiling = useRef(false);
  const shown = useRef(0);
  const label = useRef("");
  const exitAt = useRef(0);
  const finished = useRef(false);
  const returning = useRef(
    (() => {
      try {
        return localStorage.getItem(KEY) !== null;
      } catch {
        return false; // storage blocked: treat as first visit
      }
    })(),
  );

  useEffect(() => {
    lockScroll(true);
    FONTS.forEach((font) => preloadFont({ font, characters: allGlyphs }, () => fonts.current++));
    return () => lockScroll(false);
  }, []);

  useFrame((_, delta) => {
    if (finished.current) return;
    const k = returning.current ? 0.2 : 1;
    const min = 1.3 * k;
    const max = 3 * k;
    const failsafe = 8 * k;
    const now = performance.now();
    const t = (now - t0.current) / 1000;

    if (!exitAt.current) {
      if (!compiling.current && state.sceneReady) {
        compiling.current = true;
        state.sceneReadyMs = now - t0.current;
        // async (KHR_parallel_shader_compile where available): no long main-thread task
        gl.compileAsync(scene, camera).then(() => { compiled.current = true; }, () => { compiled.current = true; });
      }
      const real = (fonts.current + (state.sceneReady ? 1 : 0) + (state.sceneReady && state.textPending === 0 ? 1 : 0) + (compiled.current ? 1 : 0)) / ITEMS;
      // the counter can never outrun the minimum duration
      const target = Math.min(real, t / min);
      shown.current += (target - shown.current) * (1 - Math.pow(1 - 0.1, Math.min(delta, 0.1) * 60));
      const done = t >= min && real >= 1 && shown.current > 0.98;
      if (done || t >= failsafe || (t >= max && state.sceneReady)) {
        shown.current = 1;
        exitAt.current = now;
        state.loaderMs = now - t0.current;
        state.loaderExitFrameMs = delta * 1000;
        try {
          localStorage.setItem(KEY, "1");
        } catch {
          /* storage blocked: ignore */
        }
        lockScroll(false);
        state.introStarted = true;
        state.introStartedAt = now;
      }
    }

    const c = counter.current as TroikaText | null;
    if (c) {
      const text = String(Math.round(shown.current * 100)).padStart(3, "0");
      if (text !== label.current) {
        label.current = text;
        c.text = text;
        c.sync();
      }
    }
    const e = exitAt.current ? easeOut(clamp01((now - exitAt.current) / (EXIT * 1000))) : 0;
    if (c) {
      c.position.y = e * 0.2 * vh;
      c.fillOpacity = 1 - e;
    }
    if (line.current) line.current.scale.x = Math.max(1e-4, shown.current * (1 - e));
    if (lineMat.current) lineMat.current.opacity = 1 - e;
    if (e >= 1) {
      finished.current = true;
      if (c) c.visible = false;
      if (line.current) line.current.visible = false;
    }
  });

  const fs = 0.17 * s * 2;
  return (
    <CameraAttached>
      <Text ref={counter} font={FONTS[3]} fontSize={fs} letterSpacing={0.14} anchorX="center" anchorY="middle" color="#EEF0F6" renderOrder={20}>
        000
        <meshBasicMaterial attach="material" fog={false} transparent depthWrite={false} depthTest={false} toneMapped={false} />
      </Text>
      <mesh ref={line} position={[0, -fs * 1.4, 0]} renderOrder={20}>
        <planeGeometry args={[0.3 * vw, vh / height]} />
        <meshBasicMaterial ref={lineMat} color="#EEF0F6" transparent opacity={1} fog={false} depthWrite={false} depthTest={false} toneMapped={false} />
      </mesh>
    </CameraAttached>
  );
}
