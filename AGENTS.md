# AGENTS.md — Parallax Null

All-WebGL landing page for a fictional creative studio. Read `docs/plan.md` (architecture, tasks) and `docs/design-system.md` (every visual and motion rule) before coding. Follow the design system exactly: its tokens, sizes, durations and easings are requirements, not suggestions.

## Stack
Vite 8 + React 19 + TypeScript, three 0.187, @react-three/fiber 9, @react-three/drei 10, @react-three/postprocessing 3, lenis, gsap. Versions are pinned in package.json; do not change them or add packages unless the brief says so.

## Conventions
- One module per effect, each file starting with a one-line header comment saying what it does.
- All copy comes from `src/content.ts`. Never hardcode strings in scenes or the DOM layer.
- One animation loop: R3F `useFrame`. No extra `requestAnimationFrame` loops (Lenis is driven from `useFrame` or its own raf only in fallback mode).
- Shared values (scroll progress, velocity, pointer, active card) live in `src/core/store.ts`. Read them in `useFrame` through refs, not React state, so frames do not re-render React.
- Frame-rate independent lerp: `1 - Math.pow(1 - k, dt * 60)`.
- GL text uses `.woff` fonts (troika cannot read woff2). DOM uses woff2.
- Every interactive GL element has a DOM hit proxy (`src/dom/HitProxy.tsx`). Never use raycasting for clicks or focus.
- Respect `src/core/capabilities.ts`: no canvas in fallback mode; mobile tier values per design-system §7.
- Dispose geometries, materials and render targets you create manually.
- No `any`. No commented-out code. No console.log left behind.

## Don't
- Don't commit (Opus commits after review).
- Don't touch `docs/`.
- Don't add features not in the brief.
