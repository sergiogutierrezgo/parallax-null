# Level 3 — Visual QA review

Date: 2026-12-18. Sources: impeccable audit (detector + rendered screenshots at 1440×900 and 390×844, GL and fallback), impeccable-motion-reviewer (code review; no frame captures — its role cannot render), axe via tests/e2e/a11y.spec.ts.

## Summary
- axe: 0 violations in GL mode (color-contrast disabled there: the DOM layer is intentionally invisible proxy text) and in fallback mode (contrast on), desktop + mobile. Full suite: 22 passed, 4 skipped (mobile-only keyboard skips).
- Detector: only `overused-font` (Geist / Geist Mono) — false positive, fonts pinned by the user in Level 1.
- Checklist checked here: #1 wordmark fit (test), #4 reversibility (test), #6 axe, #7 fallback has no canvas and shows 6 projects + email, #8 prerendered HTML has h1, 3 h2, 6 projects, email, #12 accent only on period / email / active dot / floor strip / focus ring, #13 no banned words in copy, #14 initial JS 437.7 KB gzip. No horizontal overflow at 390 or 1440 (GL and fallback).
- Left for Level 4: #2 projected text bounds at 390, #3 glass travel, #5 proxy ±4 px at 3 scroll positions, #9 throttled loader + return visit, #10 fps, #11 Lighthouse.

## High
None.

## Medium
| # | Issue | Evidence | Fix |
|---|---|---|---|
| M1 | Ghosts of work cards at the work→manifesto transit | shots4/t-desktop-0.62.png; Work.tsx:46-48 keeps cards visible + depthWrite at uFade 0; GLText `fade` keeps mesh rendered at fillOpacity 0 | hide meshes at fade ≈ 0, depthWrite only when fully opaque |
| M2 | Manifesto lighting, contact reveal and nav index read raw scroll progress while the camera reads smoothed progress — on fast scroll they run ahead of the camera (nav said 03/04 while work cards still on screen) | Manifesto.tsx:43, Contact.tsx:32, Stage.tsx:32; t-desktop-0.62.png | add smoothed per-section progress in tickScroll and use it in those three |
| M3 | Active-card info hard-cuts on card change, blank frames between titles | Work.tsx:107 `key={active}` + `start="mount"` | keep outgoing info mounted, fade it out 0.25 s while the new one rises; commit activeCard only near a card |
| M4 | Email CTA letter roll missing (§6 row) | Contact.tsx:33-39 only underline | per-letter roll, 20 ms stagger, 0.35 s, hover easing |
| M5 | Fallback hero: the accent period is detached from "NULL", floating alone below the wordmark | fb/desktop-full.png, fb/mobile-full.png | put the period inline at the end of "NULL" |

## Low
| # | Issue | Fix |
|---|---|---|
| L1 | Nav jump uses outExpo; §6 says `out` cubic-bezier(0.16,1,0.3,1) | use easeOut, delete outExpo |
| L2 | Loader can exceed 3 s when the scene isn't ready (waits, failsafe 8 s) | accepted deviation: revealing an unready scene is worse; documented, checked on real hardware in Level 4 |
| L3 | Fallback contact: "CONTACT" h2 and the statement stack as two competing display headings; statement lines nearly collide | make the h2 a meta-size label in fallback (keep it h2), statement line-height ≥ 0.95 |
| L4 | Near-dust bokeh sprites read as stray white blobs (hero lower right, contact) | cap near-plane sprite size and alpha (≤ 0.25) |
| L5 | Mobile glass still reads dark where nothing bright is behind it | slightly stronger rim Lightformer on low tier; verify on a phone |
| L6 | Manifesto unlit text at ink 20% is very dark (~#333); by spec | keep; revisit only if user finds it illegible |

## Status
Fixed (2026-12-18): M1–M5, L1, L3, L4 — verified with frame sequences (scratchpad l3fix: work→manifesto transit clean, card change always shows info, email roll clipped and reversible, fallback period inline) and the full suite (22 passed, 4 skipped). Scroll hint fade also moved to smoothed progress.
Open: none high/medium. L2 accepted deviation. L5, L6 need a real-device look (Level 4).
