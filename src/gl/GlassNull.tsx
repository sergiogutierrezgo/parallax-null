// The refractive glass null sign: torus + 45° bar merged, transmission material, per-scene pose, tilt and intro.
import { MeshTransmissionMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CapsuleGeometry, TorusGeometry, type Group } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { state } from "../core/store";
import { clamp01, easeOut } from "./ease";
import { poseAt } from "./stops";

interface Pose {
  x: number;
  y: number;
  z: number;
  s: number;
}
// per stop: hero, work start, work end, manifesto, contact
const POSES: Pose[] = [
  { x: 0, y: 0, z: 0, s: 1 },
  { x: 3.4, y: 0.3, z: -3, s: 0.45 },
  { x: 3.4, y: 0.3, z: -3, s: 0.45 },
  { x: -3, y: 0, z: 0, s: 0.6 },
  { x: 0, y: 0, z: -1, s: 1.25 },
];
const col = (k: keyof Pose): number[] => POSES.map((p) => p[k]);
const COLS = { x: col("x"), y: col("y"), z: col("z"), s: col("s") };
const D = Math.PI / 180;

export function GlassNull({ mobile, finePointer }: { mobile: boolean; finePointer: boolean }) {
  const pose = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const geometry = useMemo(() => {
    const torus = new TorusGeometry(1, 0.28, 64, 192);
    const bar = new CapsuleGeometry(0.2, 2.6, 16, 32);
    bar.rotateZ(-Math.PI / 4);
    const merged = mergeGeometries([torus, bar]);
    torus.dispose();
    bar.dispose();
    return merged;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    const g = pose.current;
    const r = spin.current;
    if (!g || !r) return;
    const t = clock.elapsedTime;
    const p = state.smoothProgress;
    const intro = state.introStarted ? easeOut(clamp01((performance.now() - state.introStartedAt) / 1400)) : 0;
    g.visible = intro > 0;
    g.position.set(poseAt(p, COLS.x), poseAt(p, COLS.y) + Math.sin((t / 7) * Math.PI * 2) * 0.06, poseAt(p, COLS.z));
    g.scale.setScalar(poseAt(p, COLS.s) * intro);
    const tilt = finePointer && !mobile;
    r.rotation.set(tilt ? -state.pointerLerp.y * 12 * D : 0, -Math.PI * (1 - intro) + (tilt ? state.pointerLerp.x * 20 * D : 0), t * 0.08);
  });

  return (
    <group ref={pose} visible={false}>
      <group ref={spin}>
        <mesh geometry={geometry}>
          <MeshTransmissionMaterial
            thickness={1.2}
            roughness={0.05}
            ior={1.45}
            chromaticAberration={0.35}
            anisotropicBlur={0.1}
            distortion={0.25}
            distortionScale={0.4}
            temporalDistortion={0.08}
            samples={mobile ? 4 : 8}
            resolution={mobile ? 512 : 1024}
            backside={!mobile}
          />
        </mesh>
      </group>
    </group>
  );
}
