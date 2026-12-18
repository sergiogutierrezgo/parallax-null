// Detects WebGL2, reduced motion and device tier; derives the render mode and tracks live changes.
import { useEffect, useState } from "react";

export interface Capabilities {
  webgl2: boolean;
  reducedMotion: boolean;
  tier: "desktop" | "mobile";
  finePointer: boolean;
  /** perf tier: mobile layout tier or 4 cores or fewer */
  low: boolean;
}
export type Mode = "gl" | "fallback";

const hasWebgl2 = (): boolean => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

export const detectCapabilities = (): Capabilities => {
  const tier = innerWidth < 768 || matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop";
  return {
    webgl2: hasWebgl2(),
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    tier,
    finePointer: matchMedia("(pointer: fine)").matches,
    low: tier === "mobile" || (navigator.hardwareConcurrency ?? 8) <= 4,
  };
};

export const modeOf = (c: Capabilities): Mode => (c.webgl2 && !c.reducedMotion ? "gl" : "fallback");

export const useCapabilities = (): { caps: Capabilities; mode: Mode } => {
  const [caps, setCaps] = useState(detectCapabilities);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (): void => setCaps(detectCapabilities());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return { caps, mode: modeOf(caps) };
};
