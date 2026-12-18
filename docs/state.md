# Project state
Level: 5 — Security audit
Current task: complete
Next: deploy (needs user approval)
Coder: sonnet (freecoder 401 invalid API key, still after key fix on 2026-12-18)

## Done
- Brainstorming: fictional studio "Parallax Null", all-WebGL (AT-style), Vite + R3F, scroll by scenes, glass ∅ hero, English copy
- Style: impact-3d-motion, variant B cinematic, dark mood
- Fonts: Unbounded + Geist + Geist Mono
- docs/plan.md, docs/design-system.md, AGENTS.md written

## Notes
- troika-three-text reads ttf/otf/woff only (not woff2): GL fonts ship as .woff
- No shadcn: no visible DOM UI outside the fallback page
- T0–T2 scaffold, core, DOM layer (build ok, 77KB gz)
- T3–T6, T8: stage, camera, GL text, hit proxies, glass ∅, hero (tests pass)
- T7, T9–T13: loader, dust, work arc (6 shader cards), manifesto, contact, nav; scene anchors (tests pass, 13/16, 3 desktop-only)
- T14–T15: post stack (lazy Effects chunk), tiering, PerformanceMonitor, hidden-tab pause, visual fixes; initial JS 437.7 KB gzip (tests 17 pass, 3 skipped)
- Level 2 approved by user (2026-12-18)
- Level 3: review in docs/review.md; M1–M5, L1, L3, L4 fixed; axe 0 violations; initial JS 438.5 KB gzip
- Level 3 approved by user (2026-12-18)
- Level 4: 35 tests pass (7 skipped); Lighthouse desktop 94\/100\/100\/100, mobile 79\/100\/100\/100; CLS 0; see docs\/test-report.md
- Level 4 approved by user (2026-12-18)
- Level 5: 0 scanner findings; S1 headers\/CSP and S2 storage guard fixed; S3 accepted; see docs\/security-report.md. PROJECT COMPLETE (2026-12-18)
