// Group that follows the camera at the hero viewing distance, so children use the z = 0 layout units on every scene.
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";
import { CAMERA_Z } from "./typeScale";

export function CameraAttached({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ camera }) => {
    const g = ref.current;
    if (!g) return;
    g.position.copy(camera.position);
    g.quaternion.copy(camera.quaternion);
    g.translateZ(-CAMERA_Z);
  });
  return <group ref={ref}>{children}</group>;
}
