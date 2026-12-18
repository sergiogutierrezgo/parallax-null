// Type scale and layout units derived from the R3F viewport at z = 0 (design-system §2, §3).
import { useThree } from "@react-three/fiber";
import { Color } from "three";

export const colors = { ink: "#EEF0F6", muted: "#8A90A2", accent: "#D4FF3A", bg: "#05060A" } as const;
/** Accent pushed above 1 so only accent shapes cross the bloom threshold. */
export const accentHdr = new Color(colors.accent).multiplyScalar(2.2);
export type ColorToken = "ink" | "muted" | "accent";

export const CAMERA_FOV = 35;
export const CAMERA_Z = 10;

export interface TypeScale {
  s: number;
  vw: number;
  vh: number;
  margin: number;
}

/** Viewport at z = 0 for the hero camera pose; independent of where the camera currently is. */
export const useTypeScale = (): TypeScale => {
  const width = useThree((st) => st.size.width);
  const height = useThree((st) => st.size.height);
  const vh = 2 * Math.tan((CAMERA_FOV * Math.PI) / 360) * CAMERA_Z;
  const vw = (vh * width) / height;
  const mobile = width < 768;
  return { s: mobile ? vw / 11 : vw / 20, vw, vh, margin: (mobile ? 0.06 : 0.04) * vw };
};
