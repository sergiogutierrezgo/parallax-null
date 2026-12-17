// Lenis smooth scroll (gl mode only) plus progress, velocity and per-section progress in the store.
import Lenis from "lenis";
import { state } from "./store";

/** Lenis is advanced by tickScroll from the R3F useFrame loop. */
export const useAutoRaf = false;

const SECTIONS = ["hero", "work", "manifesto", "contact"] as const;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const outExpo = (t: number): number => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

let lenis: Lenis | null = null;
let last = 0;
let ranges: { start: number; end: number }[] = [];

const measure = (): void => {
  const vh = innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  ranges = SECTIONS.map((id) => {
    const el = document.getElementById(id);
    if (!el) return { start: 0, end: 1 };
    const end = Math.min(el.offsetTop + el.offsetHeight, max);
    // the last section starts at max scroll, so its range is the final viewport of travel
    return { start: end > el.offsetTop ? el.offsetTop : el.offsetTop - vh, end };
  });
};

const update = (): void => {
  const y = lenis?.scroll ?? scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  state.progress = max > 0 ? clamp01(y / max) : 0;
  SECTIONS.forEach((id, i) => {
    const r = ranges[i];
    if (r) state.sectionProgress[id] = clamp01((y - r.start) / Math.max(1, r.end - r.start));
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
  state.smoothProgress += (state.progress - state.smoothProgress) * (1 - Math.pow(1 - 0.025, dt * 60));
};

export const scrollToSection = (id: string): void => {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.2, easing: outExpo });
  else el.scrollIntoView();
};

export const initScroll = (): (() => void) => {
  lenis = new Lenis({ lerp: 0.1, autoRaf: useAutoRaf });
  measure();
  update();
  lenis.on("scroll", update);
  const onResize = (): void => {
    measure();
    update();
  };
  addEventListener("resize", onResize);
  return () => {
    removeEventListener("resize", onResize);
    lenis?.destroy();
    lenis = null;
    last = 0;
  };
};
