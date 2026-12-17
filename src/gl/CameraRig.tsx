// Camera on a CatmullRom path driven by smoothed scroll progress, plus fine-pointer parallax.
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CatmullRomCurve3, Vector3 } from "three";
import { pn } from "../core/debug";
import { state } from "../core/store";
import { STOPS, stopIndex } from "./stops";
import { useTypeScale } from "./typeScale";

const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

export function CameraRig({ finePointer }: { finePointer: boolean }) {
  const { vw, vh } = useTypeScale();
  const { path, look } = useMemo(
    () => ({
      path: new CatmullRomCurve3([v(0, 0, 10), v(1.2, 0.15, 6.5), v(2.2, 0.2, 6), v(-1.4, -0.1, 9), v(0, 0, 8.5)]),
      look: new CatmullRomCurve3([v(0, 0, 0), v(0, 0, -2), v(0.4, 0, -2), v(-0.6, 0, 0), v(0, 0, 0)]),
    }),
    [],
  );
  const pos = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);

  useFrame(({ camera }) => {
    const t = stopIndex(state.smoothProgress) / (STOPS.length - 1);
    path.getPoint(t, pos);
    look.getPoint(t, target);
    if (finePointer) {
      pos.x += state.pointerLerp.x * 0.08 * vw;
      pos.y += state.pointerLerp.y * 0.05 * vh;
    }
    camera.position.copy(pos);
    camera.lookAt(target);
    pn.camera = [pos.x, pos.y, pos.z];
  }, -1);

  return <group name="work-arc" position={[0, 0, -2]} />;
}
