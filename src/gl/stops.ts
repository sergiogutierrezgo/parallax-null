// Scroll-progress stops shared by camera path, glass pose and scene windows, plus the world anchor of each scene.
import { smoothstep } from "./ease";

/** hero, work start, work end (arc done), manifesto start, manifesto end (lit), contact. Travel happens between scenes. */
export const STOPS = [0, 0.22, 0.58, 0.7, 0.9, 1] as const;

export type SceneId = "hero" | "work" | "manifesto" | "contact";
export const SCENE_IDS: readonly SceneId[] = ["hero", "work", "manifesto", "contact"];

/** World position of each scene; the camera keyframe is the anchor + (0, 0, 10). */
export const ANCHORS: Record<SceneId, readonly [number, number, number]> = {
  hero: [0, 0, 0],
  work: [0, -14, -4],
  manifesto: [-10, -26, -2],
  contact: [0, -40, 0],
};
/** Scene each stop belongs to. */
export const STOP_SCENE: readonly SceneId[] = ["hero", "work", "work", "manifesto", "manifesto", "contact"];

/** Progress window in which each scene's own progress runs 0..1. */
export const WINDOWS: Record<SceneId, readonly [number, number]> = {
  hero: [STOPS[0], STOPS[1]],
  work: [STOPS[1], STOPS[2]],
  manifesto: [STOPS[3], STOPS[4]],
  contact: [STOPS[4], STOPS[5]],
};

/** 0..1 visibility of the work scene's content: in just before the camera arrives, out right after it leaves. */
export const workFade = (p: number): number => smoothstep((p - 0.14) / 0.08) * (1 - smoothstep((p - 0.58) / 0.05));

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
