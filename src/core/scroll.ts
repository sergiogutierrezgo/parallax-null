// Lenis smooth scroll (gl mode only) plus progress, velocity and per-scene progress (windows from STOPS) in the store.
import Lenis from "lenis";
import { easeOut } from "../gl/ease";
import { SCENE_IDS, STOPS, WINDOWS } from "../gl/stops";
import { state } from "./store";

/** Lenis is advanced by tickScroll from the R3F useFrame loop. */
export const useAutoRaf = false;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Scroll target of each nav jump: the scene start. */
const JUMP: Record<string, number> = { hero: 0, work: STOPS[1], manifesto: STOPS[3], contact: 1 };

let lenis: Lenis | null = null;
let last = 0;

const maxScroll = (): number => document.documentElement.scrollHeight - innerHeight;

const update = (): void => {
  const y = lenis?.scroll ?? scrollY;
  const max = maxScroll();
  state.progress = max > 0 ? clamp01(y / max) : 0;
  SCENE_IDS.forEach((id) => {
    const [a, b] = WINDOWS[id];
    state.sectionProgress[id] = clamp01((state.progress - a) / (b - a));
  });
};

/** Advances Lenis (unless auto-raf) and the smoothed progress; call once per frame. */
export const tickScroll = (timeMs: number): void => {
  if (!lenis) return;
  if (!useAutoRaf) lenis.raf(timeMs);
  const dt = last ? Math.min((timeMs - last) / 1000, 0.1) : 1 / 60;
  last = timeMs;
  update();
  if (lenis.isScrolling) state.velocity = lenis.velocity;
  else state.velocity = Math.abs(state.velocity) < 1e-3 ? 0 : state.velocity * Math.exp(-14 * dt);
  state.velocityN = clamp01(Math.abs(state.velocity) / 50);
  state.smoothProgress += (state.progress - state.smoothProgress) * (1 - Math.pow(1 - 0.025, dt * 60));
  // the lerp is asymptotic: snap the last ~2 px so scenes, nav index and the hero pose actually arrive
  if (Math.abs(state.progress - state.smoothProgress) < 0.0005) state.smoothProgress = state.progress;
  SCENE_IDS.forEach((id) => {
    const [a, b] = WINDOWS[id];
    state.smoothSection[id] = clamp01((state.smoothProgress - a) / (b - a));
  });
};

/** Scrolls so that global progress equals p (0..1). */
export const scrollToProgress = (p: number): void => {
  const y = clamp01(p) * maxScroll();
  if (lenis) lenis.scrollTo(y, { duration: 1.2, easing: easeOut });
  else scrollTo({ top: y });
};

/** Scrolls so that work card i (0..5) is centered. */
export const scrollToCard = (i: number): void => {
  const [a, b] = WINDOWS.work;
  scrollToProgress(a + ((b - a) * i) / 5);
};

export const scrollToSection = (id: string): void => scrollToProgress(JUMP[id] ?? 0);

/** Locks or releases user scrolling (the loader holds it). */
export const lockScroll = (locked: boolean): void => {
  if (locked) lenis?.stop();
  else lenis?.start();
};

export const initScroll = (): (() => void) => {
  lenis = new Lenis({ lerp: 0.1, autoRaf: useAutoRaf });
  update();
  lenis.on("scroll", update);
  addEventListener("resize", update);
  return () => {
    removeEventListener("resize", update);
    lenis?.destroy();
    lenis = null;
    last = 0;
  };
};
