# Parallax Null — Design system

Style: **Impact — 3D & Motion**, hero variant **B. Cinematic scroll** (fixed WebGL stage, scroll drives the camera), color mood **Dark**.
Signature effect: the refractive glass ∅ object. Everything else stays quiet.

## 1. Color tokens
| Token | Value | Use |
|---|---|---|
| `bg` | #05060A | clear color, fog color |
| `bg-2` | #0D0F16 | card backs, fallback alternate sections |
| `ink` | #EEF0F6 | primary type |
| `ink-muted` | #8A90A2 | metadata, secondary type |
| `ink-dim` | #EEF0F6 at 20% | lit-paragraph unlit state |
| `hairline` | #EEF0F6 at 12% | rules, card outlines |
| `accent` | #D4FF3A (acid lime) | email CTA, focus ring, active index dot, wordmark trailing period. Never a large fill. |
Contrast: ink on bg is 17.8:1; ink-muted on bg is 6.4:1; accent on bg is 17.5:1. Text over the glass gets a radial scrim (bg at 0→55% from the edge toward the center) behind the hero subline.
Card art may use its own muted hues (saturation ≤ 45%). That is the "work" bringing its own color.

## 2. Space and layout (world units, camera fov 35, z = 10)
- The viewport width in world units (`vw`) is read from R3F `viewport` and recomputed on resize. Every GL layout value is a fraction of `vw` or `vh`.
- Edge margin: 0.04·vw (desktop) / 0.06·vw (< 768 px).
- Corner metadata sits at the 4 corners inside the margin, on a 1-line baseline.
- Fallback DOM: 8 px base grid; section padding clamp(64px, 12vh, 160px); max text width 62ch.

## 3. Typography
| Role | Font | Source / license | Files |
|---|---|---|---|
| Display | **Unbounded** (variable, 200–900) | Google Fonts / OFL | `Unbounded-800.woff`, `-400.woff` for GL; woff2 for the DOM |
| Text | **Geist** (100–900) | Google Fonts (Vercel) / OFL | `Geist-400.woff`, `-500.woff`; woff2 for the DOM |
| Mono | **Geist Mono** | Google Fonts (Vercel) / OFL | `GeistMono-400.woff`; woff2 for the DOM |
Rationale: the brief is technical, cold and precise. The wide futuristic display carries the brand; the neutral text and precise mono keep everything around it quiet.
All three cover á é í ó ú ñ ü ¿ ¡.

GL type scale (world units, `s = vw / 20` on desktop, `vw / 11` below 768 px):
| Step | Font | Size | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| wordmark | Unbounded | fit to 0.92·vw by measured width | 800 | 0.86 | −0.04em |
| display | Unbounded | 1.6·s | 800 | 0.9 | −0.03em |
| title | Unbounded | 0.7·s | 400 | 1.0 | −0.02em |
| body | Geist | 0.26·s | 400 | 1.45 | 0 |
| meta | Geist Mono | 0.17·s | 400 | 1.3 | +0.14em, uppercase |
Fitting the wordmark: render it, read `textRenderInfo.blockBounds`, scale `fontSize` so the width is 0.92·vw, and repeat on resize.

DOM / fallback: display clamp(3rem, 12vw, 11rem); body 16px/1.55 Geist; meta 11px Geist Mono, uppercase, +0.14em.

Loading:
- DOM fonts: woff2 with Latin and Latin Extended subsets, `font-display: swap`; preload the Unbounded 800 woff2 only. Fallback stack: `"Unbounded", "Arial Black", sans-serif` with `size-adjust: 112%` on a local fallback face.
- GL fonts: woff files preloaded with troika `preloadFont` during the loader, with the glyph set of `content.ts`.

## 4. Scenes and layout
Scroll height = 5 sections × 100vh (Hero 100, Work 200, Manifesto 100, Contact 100) = 500vh, plus Loader as an overlay. The camera follows a CatmullRom path, with one keyframe per scene.

| Scene | Content | Glass ∅ pose |
|---|---|---|
| Loader | mono counter `000`→`100` center, 1 hairline growing to 0.3·vw | hidden, scale 0 |
| Hero | wordmark "PARALLAX" / "NULL." (period in accent) in 2 lines at z = −2 behind the glass; subline "Real-time worlds / for curious brands." bottom left; meta: TL "PARALLAX NULL — CREATIVE STUDIO", TR "INDEX 01/04", BL "CONCEPT BUILD 2026", BR "SCROLL ↓" | center, scale 1, faces camera |
| Work | 6 cards (aspect 4:5, width 0.24·vw) on an arc of radius 1.4·vw. The active card is centered; its title (title step), meta and one line of description sit under it. Label "CONCEPT WORK — FICTIONAL CLIENTS" | moves right and back, scale 0.45 |
| Manifesto | lit paragraph (display step at 0.55×), capability list (meta) | left, scale 0.6, slow tumble |
| Contact | "Got a strange / idea? Good." (display), email CTA (title, accent), watermark "PARALLAX NULL" at the bottom, cropped by the edge, ink at 6% | center, scale 1.25, behind the statement |

Work items (all fictional):
01 Tidal Archive — interactive ocean data sculpture — WebGL · 2026
02 Vanta Runner — browser racing teaser — Three.js
03 Saltglass — configurator for a glass atelier — R3F
04 Night Garden — gallery you can walk through — WebXR
05 Signal/Noise — generative identity system — GLSL
06 Paper Moons — scroll story for a children's publisher — GSAP · WebGL
Card art: one procedural fragment shader with 6 variants (domain-warped fbm, moiré stripes, voronoi cells, flow lines, dithered gradient, ring interference). Time-animated, each with its own 2-color muted palette.

Manifesto copy: "We treat the browser as a stage. Light, glass and type, rendered sixty times a second, tuned until it feels physical."
Capabilities: Real-time 3D · Shader art · WebXR · Creative development · Motion systems.
Banned words in copy: experience, excellence, unique, cutting-edge, seamless, elevate.

## 5. Materials and lighting
- Glass ∅: a torus (major radius 1, tube 0.28) plus a capsule bar at 45° (length 2.6, radius 0.2), merged. It uses MeshTransmissionMaterial: `thickness 1.2, roughness 0.05, ior 1.45, chromaticAberration 0.35, anisotropicBlur 0.1, distortion 0.25, distortionScale 0.4, temporalDistortion 0.08, samples 8 (mobile 4), resolution 1024 (mobile 512), backside true`. Mobile drops backside.
- Environment: no HDR download. drei `<Environment resolution={256}>` holds 3 Lightformers: a white key rectangle upper-left (intensity 4), a cool rim ring behind (#7FA8FF, 2), and a faint accent strip on the floor (#D4FF3A, 0.6).
- Fog: `bg` color, near 8, far 22. Tone mapping: ACES Filmic, exposure 1.
- Post (desktop): Bloom (intensity 0.35, threshold 0.85, mipmap blur), Noise (opacity 0.06, overlay), Vignette (offset 0.3, darkness 0.7), ChromaticAberration offset = 0.0006 + |scrollVelocity|·0.004, capped at 0.004. Mobile: Noise and Vignette only.

## 6. Motion spec
Easing tokens: `out` = cubic-bezier(0.16,1,0.3,1); `hover` = cubic-bezier(0.2,0.8,0.2,1); `linear` for loops only.
In-GL easing uses lerp per frame, frame-rate independent: `1 − (1 − k)^(dt·60)`.

| Element | Trigger | Property | From → To | Duration / rate | Easing | Delay / stagger |
|---|---|---|---|---|---|---|
| Loader counter | asset progress | number 000→100 | real progress, lerp 0.1 | ≥ 1.3 s, ≤ 3 s | lerp | — |
| Loader exit | load done | counter y + opacity, hairline scaleX | 0 → +0.2·vh / 1→0 | 0.7 s | out | — |
| Glass ∅ intro | loader exit | scale, rotation.y | 0 → 1, −π → 0 | 1.4 s | out | 0 |
| Nav | intro | word rise + opacity | y −0.1·s, 0 → 0, 1 | 0.7 s | out | 150 ms |
| Wordmark | intro | per-word rise + opacity | y −0.4·s, 0 → 0, 1 | 0.9 s | out | 320 ms, words 85 ms apart |
| Subline | intro | per-word rise | y −0.1·s → 0 | 0.7 s | out | 480 ms, 40 ms stagger |
| Corner meta | intro | opacity | 0 → 1 | 0.6 s | out | 1150 ms |
| Camera | scroll position | position/target along path | keyframe → keyframe | lerp 0.025 on progress | lerp | scroll-bound, reversible |
| Camera parallax | pointer | camera x/y offset | ±0.08·vw / ±0.05·vh | lerp 0.05 | lerp | fine pointer only |
| Glass tilt | pointer | rotation x/y added to pose | ±20° yaw, ±12° pitch | lerp 0.05 | lerp | fine pointer only |
| Glass ambient | time | rotation.z, y float | +0.08 rad/s; ±0.06 units over 7 s | loop | sin | — |
| Glass scene pose | scroll | position, scale | per §4 table | interpolated by section progress | smoothstep | scroll-bound |
| Dust | time + scroll velocity | drift y; speed | 0.02 units/s; ×(1 + 3·|v|) | loop | linear | 3 planes: far z −8 (60%), mid z −3 (30%), near z 4 (10%, blurred via size) |
| Pointer parallax on dust | pointer | plane offset | near ×0.6, mid ×−0.3, far ×−0.15 (in 0.1·vw) | lerp 0.05 | lerp | fine pointer |
| Work arc | scroll | arc rotation | card 01 centered → card 06 centered | scroll-bound | lerp 0.025 | — |
| Work card hover | pointer enter | bend uniform, scale | 0 → 0.35, 1 → 1.04 | 0.35 s | hover | fine pointer only |
| Work card RGB shift | hover | uv offset per channel | 0 → 0.006 | 0.35 s | hover | — |
| Active card info | active index change | words rise + opacity | y −0.1·s, 0 → 0, 1 | 0.6 s | out | 40 ms stagger |
| Lit paragraph | scroll in Manifesto | per-character opacity | 0.2 → 1 | scroll-bound, 1 char per 1/N of section progress 0.1–0.8 | linear | — |
| Contact statement | enters view (one-shot) | per-word rise | y −0.3·s → 0 | 0.9 s | out | 85 ms |
| Email CTA hover | pointer / focus | underline scaleX, letter roll | 0 → 1 | 0.35 s | hover | 20 ms/letter |
| Chromatic aberration | scroll velocity | offset | see §5 | lerp 0.1 | lerp | — |
| Nav jump | click / Enter | Lenis scrollTo | current → scene start | 1.2 s | out | — |

Two motion models, never mixed: scroll-bound (camera, arc, glass pose, lit paragraph) plays backwards on scroll up; one-shot (intro, contact statement) never un-reveals.

## 7. Reduced motion, fallback and mobile
| Effect | Reduced motion / no WebGL2 | Mobile (< 768 px or coarse pointer) |
|---|---|---|
| Whole GL stage | not created. The DOM layer shows as a styled static page. | created, DPR ≤ 1.5 |
| Loader | skipped | runs |
| Glass ∅ | fallback page shows an inline SVG ∅ outline in hairline | samples 4, resolution 512, no backside, no tilt |
| Dust | none | 50% count, no near plane |
| Work arc | fallback: plain ordered list of 6 projects | swipe = native scroll; no hover bend |
| Lit paragraph | full opacity | runs |
| Post | none | Noise + Vignette only |
| Camera parallax | none | none |
Desktop DPR is capped at 2. Rendering pauses (`frameloop="never"`) when the tab is hidden. If FPS stays under 40 for 2 s, the tier drops: transmission samples 4, bloom off.

## 8. Accessibility contract (all-GL)
- The DOM layer is the source of truth: `<header>`, `<nav>`, `<main>` with one `<section>` per scene, `<h1>Parallax Null</h1>` for the hero, an `<h2>` per other scene (3), `<ol>` of works, `<a href="mailto:…">`.
- The canvas is `aria-hidden="true"`. DOM text is visually hidden in GL mode (clip pattern), except hit proxies, which have real boxes positioned over their GL element with transparent text.
- Focus: `:focus-visible` gives a 2 px accent outline with a 4 px offset on the proxy. The skip link is visible on focus.
- Keyboard: Tab order is skip link → nav → work cards → email. ←/→ on a focused card moves the arc. Enter on a nav item scrolls to its scene.
- The native cursor and scrollbar stay. No scroll trap and no snapping.

## 9. Assets
| Item | Source | Status |
|---|---|---|
| Unbounded, Geist, Geist Mono (woff + woff2) | Fontsource npm packages, copied to public/fonts | generate at T0 |
| Card art ×6 | procedural GLSL | generate at T10 |
| Glass ∅ geometry | procedural (three) | generate at T6 |
| Environment lighting | drei Lightformers | generate at T5 |
| OG image 1200×630 | screenshot of the hero at the end of Level 2 | placeholder until then |
| Favicon | SVG ∅ in accent on bg | generate at T2 |

## 10. Acceptance checklist (measured in Level 3/4)
1. At 1440×900 the wordmark's measured GL width is 0.92·vw ± 1%, and the ∅ overlaps the wordmark's center.
2. At 390×844 no GL text block exceeds the viewport width minus margins (checked by projecting `blockBounds`).
3. Across the first 700 px of scroll the ∅'s screen position moves ≥ 100 px.
4. Scrolling to the bottom and back to the top restores the hero camera pose within 0.01 units (reversible).
5. Every hit proxy's rect is within ±4 px of its GL element's projected rect, checked at 3 scroll positions.
6. axe: 0 violations in GL mode and in fallback mode.
7. With `prefers-reduced-motion: reduce`, there is no `<canvas>` in the DOM and all 6 projects and the email are visible.
8. With JS disabled, the HTML contains the h1, the 3 h2s, the 6 project names and the email.
9. The loader finishes in ≤ 3 s on a cold load (desktop, fast 4G throttle) and in ≤ 0.6 s on a return visit.
10. Desktop 1440×900 averages ≥ 55 fps over a 10 s scripted scroll.
11. Lighthouse meets the targets in plan.md.
12. Accent appears only on: the wordmark period, email CTA, focus ring, active index dot, floor light strip.
13. No banned words in `content.ts`.
14. Initial JS ≤ 450 KB gzip.
