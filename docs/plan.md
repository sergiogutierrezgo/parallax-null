# Parallax Null — Plan

## Scope
Portfolio demo: landing page for a fictional creative studio, **Parallax Null**, inspired by (never copying) the all-WebGL approach of activetheory.net.
- One full-screen WebGL2 canvas draws everything: type, nav, work cards, glass object, particles.
- Navigation is scroll by scenes: Loader → Hero → Work → Manifesto → Contact. The camera travels on a path driven by scroll.
- Hero centerpiece: a refractive glass **∅ (null sign)** object that refracts the GL wordmark behind it.
- A real, semantic DOM layer under the canvas supplies SEO, screen-reader content, scroll height, keyboard focus and click targets ("hit proxies" synced to GL positions every frame). The same DOM layer, styled, is the full fallback page when WebGL is missing or reduced motion is on.
- Content is in English. Every client and project is fictional and labeled "Concept work — fictional clients".

Out of scope (skipped on purpose): audio, WebXR, CMS, project detail pages, contact form (the CTA is a mailto), i18n, analytics.

## Stack (pinned)
| Package | Version |
|---|---|
| vite | 8.4.4 |
| react / react-dom | 19.3.1 |
| typescript | 7.0.2 |
| three | 0.187.0 |
| @react-three/fiber | 9.8.2 |
| @react-three/drei | 10.7.9 (Text = troika-three-text, MeshTransmissionMaterial, Lightformer) |
| @react-three/postprocessing / postprocessing | 3.2.2 / 6.39.6 |
| lenis | 1.3.31 |
| gsap | 3.15.1 (timelines for the loader and the entrances only) |
| @playwright/test | 1.66.0 |

Fonts: Unbounded, Geist and Geist Mono, self-hosted. GL text needs **.woff** files, because troika does not read woff2. The DOM layer uses woff2. Details are in design-system.md §3.
No shadcn and no component library: no visible DOM UI exists outside the fallback.
Deploy target: static build (Vercel). Deployment needs the user's approval.

## Architecture
```
src/
  main.tsx, App.tsx          mode switch: "gl" | "fallback"
  core/
    capabilities.ts          WebGL2 + reduced-motion + device tier detection
    scroll.ts                Lenis instance, progress 0..1, velocity, section progress
    pointer.ts               normalized pointer, lerped 0.05 per frame
    store.ts                 tiny zustand-free store (useSyncExternalStore) for shared values
  dom/
    A11yLayer.tsx            semantic content; scroll height; hit proxies; fallback styles
    HitProxy.tsx             DOM <a>/<button> positioned over a GL element each frame
  gl/
    Stage.tsx                <Canvas>, DPR cap, frameloop, offscreen pause
    CameraRig.tsx            camera on a CatmullRom path by scroll; pointer parallax
    Environment.tsx          Lightformer-only environment (no HDR download)
    GLText.tsx               drei Text wrapper using design tokens; word-split reveal
    GlassNull.tsx            ∅ geometry + MeshTransmissionMaterial
    Dust.tsx                 3-plane instanced particles
    Effects.tsx              bloom, noise, vignette, chromatic aberration by scroll velocity
    scenes/ Loader.tsx, Hero.tsx, Work.tsx, Manifesto.tsx, Contact.tsx, Nav.tsx
    shaders/ cardArt.glsl.ts (6 procedural card variants), cardBend.glsl.ts
  content.ts                 every string on the page (single source for GL and DOM)
```
Rule: all copy lives in `content.ts`, and the GL scenes and the DOM layer both read from it, so SEO text and visible text can never drift apart.

## Tasks
Each task names one module, and each ends with the checks listed under it. They are ordered by dependency.

**T0 Scaffold**: Vite React TS, pinned deps, ESLint, Playwright config, fonts in `public/fonts`, `content.ts`.
- `npm run build` passes; `npm run dev` serves a blank dark page; fonts load as woff and woff2.

**T1 Core**: capabilities, scroll (Lenis), pointer, store, mode switch.
- No WebGL2, or `prefers-reduced-motion: reduce` → mode `fallback`, and no canvas is created.
- Progress is 0 at the top and 1 at the bottom. Velocity decays to 0 within 1 s of the last input.

**T2 A11y/SEO layer**: semantic HTML for all content, skip link, meta, OG and description tags, and fallback styling.
- With JS disabled, the built `index.html` still contains every heading and the email. This needs prerendered static HTML in `index.html`; React then hydrates or replaces it.
- In fallback mode the page passes axe with 0 violations and reads like a styled dark page.

**T3 GLText**: token-based text component with a word-split entrance reveal.
- Font sizes come from tokens in world units scaled by viewport width. A wordmark never overflows at 390 px.

**T4 Hit proxies**: GL element bounds are projected to screen rects each frame and placed over DOM proxies.
- When tabbing, the focus outline (accent, 2 px) surrounds the GL element within ±4 px. Clicking the GL email opens mailto.

**T5 Camera rig + environment**: path by scroll, pointer parallax, Lightformers.

**T6 GlassNull**: the ∅ object, transmission material, tilt, ambient rotation, and a pose per scene.

**T7 Loader**: counter 000→100 driven by real asset progress; waits for fonts, SDF glyph preload and shader warm-up; failsafe at 8 s.

**T8 Hero**: wordmark, subline, corner metadata, staggered entrance.

**T9 Dust**: particles on 3 depth planes, at half count on mobile.

**T10 Work**: 6 procedural shader cards on an arc. Scroll moves the arc; the active card shows title and meta; hover bends the card; arrow keys and buttons move it.

**T11 Manifesto**: lit paragraph, with characters going 0.2→1 as the scene scrolls, plus the capability list.

**T12 Contact + footer**: statement, email CTA in the accent, and a giant watermark wordmark.

**T13 Nav + progress**: GL nav (wordmark, Work, Studio, Contact) that jumps to each scene, and a mono "02/04" index.

**T14 Effects**: bloom, grain, vignette, and chromatic aberration tied to scroll velocity.

**T15 Perf + mobile pass**: tiering, offscreen and hidden-tab pause, shader warm-up, DPR caps, bundle budget.

## User flows
1. First visit: loader (≤3 s) → hero entrance → scroll through Work → Manifesto → Contact → click the email (mailto).
2. Nav jump: click "Work" in the GL nav → smooth scroll to the Work scene, with the camera following.
3. Keyboard: Tab reaches the skip link, then the nav, then work cards (←/→ also move them), then the email. Focus is always visible.
4. Reduced motion or no WebGL: a static, styled HTML page with the same content and working links. No loader.
5. Returning visitor: the loader runs at 1/5 duration (localStorage flag).

## Lighthouse targets (production build)
| | Desktop | Mobile |
|---|---|---|
| Performance | ≥ 80 | ≥ 60 |
| Accessibility | ≥ 95 | ≥ 95 |
| Best Practices | ≥ 95 | ≥ 95 |
| SEO | ≥ 95 | ≥ 95 |
Budgets: initial JS ≤ 450 KB gzip; LCP ≤ 2.5 s desktop (LCP is the prerendered DOM h1); CLS 0; ≥ 55 fps at 1440×900 on an M-series laptop.

## Known deviation from the style rules
The style guide says "keep text selection". GL type cannot be selected. Selection stays available in the fallback page, and all copy is in the DOM for assistive tech and search engines. This was accepted when the user chose the all-WebGL architecture.

## Missing material
None. All imagery is procedural (shaders) and all clients are fictional. The email `hello@parallaxnull.studio` is a placeholder and is labeled as one in the footer.
