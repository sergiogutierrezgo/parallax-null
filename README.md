# Parallax Null

A concept landing page for a fictional creative studio, rendered almost entirely in WebGL: type, glass, particles and project cards all live in one canvas, and the page scrolls like a camera moving through four scenes.

![Hero: the PARALLAX NULL wordmark seen through a refractive glass ∅](docs/media/hero.jpg)

| Work | Studio | Contact |
|---|---|---|
| ![Work: six procedural shader cards on an arc](docs/media/work.jpg) | ![Studio: the manifesto lights up letter by letter as you scroll](docs/media/manifesto.jpg) | ![Contact: statement, email and cropped watermark](docs/media/contact.jpg) |

> The studio, its clients and the email address are fictional. This is a portfolio piece, not a real business.

## What's inside
- **One canvas, one loop.** Every visible element is drawn by React Three Fiber; all animation runs in a single `useFrame` loop.
- **GPU type.** Headlines are SDF text (troika-three-text), fitted to the viewport and revealed word by word.
- **Refractive glass.** The ∅ hero object uses `MeshTransmissionMaterial` and refracts the type behind it as it travels between scenes.
- **Scroll as a camera.** Lenis drives a CatmullRom camera path through four scene anchors: hero → work → studio → contact. It is fully reversible.
- **Procedural work cards.** Six shader variants (domain-warped fbm, moiré, voronoi, flow lines, dithered gradient, ring interference), so there are no image assets.
- **Post-processing.** Bloom only on the accent, film grain, vignette, and chromatic aberration driven by scroll velocity.
- **Accessible underneath.** A semantic DOM layer (one h1, h2s, landmarks, skip link) sits over the canvas. Its links and buttons are invisible "hit proxies" positioned on the GL elements every frame, so keyboard, screen readers and search engines get the real content.
- **Fallback.** With `prefers-reduced-motion` or no WebGL2 the canvas is never created, and a styled static page with the same content is shown. The HTML is prerendered, so the content is there without JavaScript.
- **Tiering.** DPR caps, lighter glass and fewer particles on mobile and low-core devices. A performance monitor steps quality down if fps drops, and rendering pauses in hidden tabs.

## Stack
| | |
|---|---|
| Build | Vite 8, TypeScript 7 |
| UI | React 19 |
| 3D | three 0.187, @react-three/fiber 9, @react-three/drei 10 |
| Effects | @react-three/postprocessing 3 (postprocessing 6) |
| Motion | Lenis (smooth scroll), GSAP |
| Type | Unbounded, Geist, Geist Mono (self-hosted via Fontsource) |
| Tests | Playwright, @axe-core/playwright |

## Run it locally
Requires Node 20.19+ or 22.12+ (Vite 8) and a browser with WebGL2.

```bash
npm install
npm run dev
```

Open the URL Vite prints (default http://localhost:5173). Add `?debug` to expose `window.__pn` (scroll, camera and scene state).

Production build and preview:

```bash
npm run build
npm run preview
```

Tests (Playwright builds and serves the production bundle itself; desktop 1440×900 and mobile 390×844):

```bash
npx playwright install chromium
npm test
```

To see the fallback page, turn on "reduce motion" in your OS accessibility settings.

## Quality
Measured on the production build in headless Chrome with software WebGL. On a real GPU it should run faster.

| Lighthouse | Desktop | Mobile |
|---|---|---|
| Performance | 94 | 79 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

- CLS 0. Initial JS ≈ 439 KB gzip.
- axe reports 0 WCAG 2.1 AA violations, in both WebGL and fallback mode.
- A strict Content-Security-Policy. `public/_headers` carries the full header set for Netlify / Cloudflare Pages.

Design rules, test results and the security audit are in [`docs/`](docs/).

## Project layout
```
src/
  core/      scroll (Lenis), pointer, capabilities, shared store, debug
  dom/       semantic a11y layer, hit proxies, prerendered fallback HTML
  gl/        stage, camera rig, GL text, glass, dust, effects
    scenes/  loader, hero, work, manifesto, contact, nav
    shaders/ procedural card art
  content.ts all copy
tests/       Playwright: smoke, GL behaviour, e2e flows, axe, CSP
```
