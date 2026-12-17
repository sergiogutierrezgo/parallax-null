// Scroll-progress stops shared by the camera path and the glass pose (scene anchors on the 400vh travel).
import { smoothstep } from "./ease";

// hero 0, work start .25, work end .6 (arc drift), manifesto .75, contact 1
export const STOPS = [0, 0.25, 0.6, 0.75, 1] as const;

/** Maps progress to a continuous keyframe index in [0, STOPS.length - 1], linear between stops. */
export const stopIndex = (p: number): number => {
  const last = STOPS.length - 1;
  for (let i = 0; i < last; i++) {
    const a = STOPS[i] ?? 0;
    const b = STOPS[i + 1] ?? 1;
    if (p <= b) return i + Math.min(1, Math.max(0, (p - a) / (b - a)));
  }
  return last;
};

/** Interpolates per-stop values with smoothstep between stops. */
export const poseAt = (p: number, values: readonly number[]): number => {
  const k = stopIndex(p);
  const i = Math.min(Math.floor(k), values.length - 2);
  const a = values[i] ?? 0;
  const b = values[i + 1] ?? a;
  return a + (b - a) * smoothstep(k - i);
};
