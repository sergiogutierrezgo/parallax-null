// Camera on a CatmullRom path through the scene keyframes (anchor + (0,0,10)), driven by smoothed scroll, plus fine-pointer parallax.
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CatmullRomCurve3, Vector3 } from "three";
import { pn } from "../core/debug";
import { state } from "../core/store";
import { smoothstep } from "./ease";
import { ANCHORS, poseAt, SCENE_IDS, STOPS, stopIndex } from "./stops";
import { CAMERA_Z, useTypeScale } from "./typeScale";

const KEYS = SCENE_IDS.map((id) => ANCHORS[id]);
/** Curve parameter (in keyframe units) at each stop: the work stops share a keyframe, as do the manifesto stops. */
const U = [0, 1, 1, 2, 2, 3];
const DOLLY = 1.4;

export function CameraRig({ finePointer }: { finePointer: boolean }) {
  const { vw, vh } = useTypeScale();
  const { path, look } = useMemo(
    () => ({
      path: new CatmullRomCurve3(KEYS.map(([x, y, z]) => new Vector3(x, y, z + CAMERA_Z))),
      look: new CatmullRomCurve3(KEYS.map(([x, y, z]) => new Vector3(x, y, z))),
    }),
    [],
  );
  const pos = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);

  useFrame(({ camera }) => {
    const p = state.smoothProgress;
    const t = poseAt(p, U) / (KEYS.length - 1);
    path.getPoint(t, pos);
    look.getPoint(t, target);
    const k = stopIndex(p);
    const i = Math.min(Math.floor(k), STOPS.length - 2);
    if (U[i] !== U[i + 1]) pos.z += Math.sin(Math.PI * smoothstep(k - i)) * DOLLY;
    if (finePointer) {
      pos.x += state.pointerLerp.x * 0.08 * vw;
      pos.y += state.pointerLerp.y * 0.05 * vh;
    }
    camera.position.copy(pos);
    camera.lookAt(target);
    pn.camera = [pos.x, pos.y, pos.z];
  }, -1);

  return null;
}
