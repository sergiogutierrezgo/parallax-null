// The refractive glass null sign: torus + 45° bar merged, transmission material, per-scene pose, tilt and intro.
import { MeshTransmissionMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CapsuleGeometry, TorusGeometry, type Group } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { debugEnabled, pn } from "../core/debug";
import { state } from "../core/store";
import { clamp01, easeOut } from "./ease";
import { ANCHORS, poseAt, STOP_SCENE } from "./stops";
import { useTypeScale } from "./typeScale";

interface Pose {
  /** offset from the scene anchor, in vw / vh fractions (z in units) */
  x: number;
  y: number;
  z: number;
  s: number;
  tumble: number;
}
const D = Math.PI / 180;
/** Diameter of the glass at scale 1. */
const DIAMETER = 2.56;

const poses = (mobile: boolean): Pose[] => [
  { x: 0, y: mobile ? 0.2 : 0, z: 0, s: 1, tumble: 0 }, // hero (mobile: above the wordmark so it reads)
  { x: mobile ? 0.25 : 0.36, y: -0.3, z: -3, s: 0.45, tumble: 0 }, // work, both stops: low right, clear of the cards
  { x: mobile ? 0.25 : 0.36, y: -0.3, z: -3, s: 0.45, tumble: 0 },
  { x: mobile ? 0 : -0.32, y: mobile ? 0.3 : 0, z: 0, s: 0.6, tumble: 1 }, // manifesto, both stops
  { x: mobile ? 0 : -0.32, y: mobile ? 0.3 : 0, z: 0, s: 0.6, tumble: 1 },
  { x: 0, y: 0, z: -1, s: 1.25, tumble: 0 }, // contact
];

export function GlassNull({ mobile, low, finePointer }: { mobile: boolean; low: boolean; finePointer: boolean }) {
  const { vw, vh } = useTypeScale();
  const pose = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const cols = useMemo(() => {
    const list = poses(mobile);
    const col = (f: (p: Pose, a: readonly [number, number, number]) => number): number[] => list.map((p, i) => f(p, ANCHORS[STOP_SCENE[i] ?? "hero"]));
    return {
      x: col((p, a) => a[0] + p.x * vw),
      y: col((p, a) => a[1] + p.y * vh),
      z: col((p, a) => a[2] + p.z),
      s: col((p) => p.s),
      tumble: col((p) => p.tumble),
    };
  }, [mobile, vw, vh]);
  const geometry = useMemo(() => {
    const torus = new TorusGeometry(1, 0.28, 64, 192);
    // total length 2.4 stays inside the ring's outer diameter (2.56)
    const bar = new CapsuleGeometry(0.2, 2.0, 16, 32);
    bar.rotateZ(-Math.PI / 4);
    const merged = mergeGeometries([torus, bar]);
    torus.dispose();
    bar.dispose();
    return merged;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    if (!debugEnabled) return;
    pn.glassObj = pose.current;
    return () => {
      pn.glassObj = null;
    };
  }, []);

  useFrame(({ clock }) => {
    const g = pose.current;
    const r = spin.current;
    if (!g || !r) return;
    const t = clock.elapsedTime;
    const p = state.smoothProgress;
    const intro = state.introStarted ? easeOut(clamp01((performance.now() - state.introStartedAt) / 1400)) : 0;
    // the glass stays visible at a tiny scale so the loader's shader warm-up compiles it
    const fit = Math.min(1, (0.5 * vw) / DIAMETER);
    g.position.set(poseAt(p, cols.x), poseAt(p, cols.y) + Math.sin((t / 7) * Math.PI * 2) * 0.06, poseAt(p, cols.z));
    g.scale.setScalar(Math.max(1e-4, poseAt(p, cols.s) * fit * intro));
    const tilt = finePointer && !mobile;
    const tumble = poseAt(p, cols.tumble);
    r.rotation.set(
      (tilt ? -state.pointerLerp.y * 12 * D : 0) + Math.sin(t * 0.21) * 0.35 * tumble,
      -Math.PI * (1 - intro) + (tilt ? state.pointerLerp.x * 20 * D : 0) + Math.sin(t * 0.17) * 0.6 * tumble,
      t * 0.08,
    );
  });

  return (
    <group ref={pose}>
      <group ref={spin}>
        <mesh geometry={geometry}>
          <MeshTransmissionMaterial
            thickness={1.2}
            envMapIntensity={low ? 3 : 1.8}
            roughness={0.05}
            ior={1.45}
            chromaticAberration={0.35}
            anisotropicBlur={0.1}
            distortion={0.25}
            distortionScale={0.4}
            temporalDistortion={0.08}
            samples={low ? 4 : 8}
            resolution={low ? 512 : 1024}
            backside={!mobile}
          />
        </mesh>
      </group>
    </group>
  );
}
