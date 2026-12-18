// Easing helpers: the design-system `out` cubic-bezier, smoothstep and clamp.
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const smoothstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  const c = (a: number, b: number, t: number): number => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 24; i++) {
      const cx = c(x1, x2, t);
      if (Math.abs(cx - x) < 1e-5) break;
      if (cx < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return c(y1, y2, t);
  };
};

/** cubic-bezier(0.16, 1, 0.3, 1) */
export const easeOut = bezier(0.16, 1, 0.3, 1);

/** cubic-bezier(0.2, 0.8, 0.2, 1) */
export const easeHover = bezier(0.2, 0.8, 0.2, 1);
