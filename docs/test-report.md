# Level 4 — Test report

Date: 2026-12-18. Production build (`npm run build`), Playwright 1.66 (Chromium, desktop 1440×900 + mobile 390×844), Lighthouse latest (headless Chrome, software WebGL).

## Playwright
`npx playwright test`: **35 passed, 7 skipped, 0 failed**. Skips are tests scoped to one form factor (keyboard flows and cold-load budget on desktop, mobile layout checks on mobile).

| Suite | Covers |
|---|---|
| tests/smoke.spec.ts | title, no console errors |
| tests/gl.spec.ts | gl/fallback mode switch, wordmark fit (#1), Tab to nav proxies, camera reversibility (#4), loader ≤ 3 s cold, ArrowRight card change, mailto proxy over GL email + hero out of frame at the end, dpr tier caps, render pause on hidden tab |
| tests/e2e/a11y.spec.ts | axe wcag2a/aa + 21a/aa: 0 violations in GL mode (4 scroll positions) and fallback mode (#6); skip link first |
| tests/e2e/flows.spec.ts | flows 1–5 from plan.md; #2 GL text inside the viewport at 390 at every scene; #3 glass moves ≥ 100 px over the first 700 px; #5 every hit proxy within ±4 px of its GL rect at 3 scroll positions |

## Lighthouse
| | Desktop | Target | Mobile | Target |
|---|---|---|---|---|
| Performance | 94 | ≥ 80 | 79 | ≥ 60 |
| Accessibility | 100 | ≥ 95 | 100 | ≥ 95 |
| Best Practices | 100 | ≥ 95 | 100 | ≥ 95 |
| SEO | 100 | ≥ 95 | 100 | ≥ 95 |
| LCP | 1.0 s | ≤ 2.5 s | 4.2 s | — |
| TBT | 160 ms | | 310 ms | |
| CLS | 0 | 0 | 0 | 0 |

Initial JS: 438.7 KB gzip (main 79 + Stage 318.5 + Effects 41.3), budget ≤ 450 KB.

## Fixes made in this level
- Nav jump never "arrived": the smoothed scroll lerp is asymptotic, so after a jump the scene index stayed on the previous scene for ~25 s. smoothProgress now snaps when within 0.0005 (≈ 2 px) of the target (src/core/scroll.ts).
- Performance: shader warm-up switched from `gl.compile` to `gl.compileAsync` (parallel shader compile). Desktop TBT 1,040 → 160 ms, Perf 64 → 94; mobile Perf 61 → 79.
- CLS 0.01 → 0: hidden hit proxies are now `position: fixed` before they go live, so activation only changes transform/size (src/dom/a11y.css).
- SEO 91 → 100: added public/robots.txt (the SPA fallback was serving index.html for /robots.txt).
- Test fixes: camera-reversibility test timeout 30 → 60 s (two smoothing waits under software GL); checklist #2 checks each block sits inside the viewport with a 4% inset (the hero wordmark is fitted to 0.92·vw by design, the watermark is full-bleed by design).

## Not verified (needs real hardware)
- #10: ≥ 55 fps at 1440×900 over a 10 s scroll — headless uses software WebGL.
- #9: loader ≤ 3 s on fast-4G throttle on a real GPU; returning visit ≤ 0.6 s is tested only with the headless allowance (exit on the first frame after the scene is ready).
- Review L5/L6 (mobile glass darkness, manifesto unlit text) need a look on a phone.
- Mobile LCP 4.2 s has no budget in plan.md; LCP element is the prerendered DOM hero in fallback/before the canvas.
