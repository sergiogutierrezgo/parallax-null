# Level 5 — Security report

Date: 2026-12-18. Scope: static Vite + React Three Fiber landing page. No backend, no accounts, no payments, no personal data, no cookies, no forms; one `mailto:` link. Raw scanner output: docs/security/raw/ (gitignored).

## Scans
| Tool | Result |
|---|---|
| gitleaks (git history, 10 commits + working tree) | 0 findings |
| npm audit (prod 72 deps / full 144 deps) | 0 vulnerabilities |
| osv-scanner (package-lock.json, 144 packages) | 0 findings |
| Semgrep (p/javascript, p/typescript, p/react, p/secrets; 53 files) | 0 findings |
| CodeQL | skipped: no accounts, payments or personal data |
| dist/ check | no source maps, no env values or keys (`VITE_` / `sk-` hits are `vite__mapDeps` and an SVG `sk-type` literal) |

## Logic review (manual)
- No DOM injection sinks (`innerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function`, `document.write`) in src/ or the bundles.
- Built HTML has no inline scripts or styles: a strict CSP is possible.
- No external requests at runtime: fonts, shaders and imagery are self-hosted or procedural. troika-three-text contains a jsDelivr URL for its fallback-font resolver; it is never used (our fonts cover every glyph, checked in Level 2) and the CSP below blocks it.
- Workers: troika creates Web Workers from `blob:` URLs and those workers `importScripts()` their modules from `blob:` → the CSP needs `worker-src blob:` and `script-src blob:` (verified: without `script-src blob:` the workers fail and the page never starts).
- No routes/APIs, auth, input handling, rate limiting or Supabase: not applicable.
- `/security-review` not run: it reviews pending changes on a branch, and every change is already committed on `main` with nothing pending; the manual review above covers the whole code base instead.

## Findings
| # | Severity | File | Risk | Fix | Status |
|---|---|---|---|---|---|
| S1 | Medium | index.html, vite.config.ts, public/_headers | No security headers: no CSP, no clickjacking protection, no nosniff / Referrer-Policy / Permissions-Policy. The page could be framed, and any future injection would run unrestricted. | CSP `<meta>` injected into the production build only (vite.config.ts; Vite dev needs inline scripts for HMR) + referrer meta in index.html + `public/_headers` with the full set (CSP incl. `frame-ancestors 'none'` and `upgrade-insecure-requests`, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, X-Frame-Options; long cache for hashed /assets, 1 week for /fonts) for Netlify / Cloudflare Pages — translate it if deployed elsewhere. Verified by tests/e2e/csp.spec.ts: 0 CSP violations and 0 console errors through the loader and a full scroll; full suite 39 passed, 7 skipped. | fixed |
| S2 | Low | src/gl/scenes/Loader.tsx:39,73 | `localStorage` throws when storage is blocked (some privacy modes, sandboxed iframes) → the loader crashes and the GL page never starts. | Wrap get/set in try/catch; treat failure as a first visit. | fixed |
| S3 | Info | src/core/debug.ts:30 | `?debug` exposes `window.__pn` (scroll/camera state, proxy rects) in production. Nothing sensitive; used by the e2e tests against the production build. | Accepted: no secrets or user data are exposed. | accepted |

## Status
No open critical, high or medium findings. S3 accepted (informational).

## Notes
- No payments or sensitive personal data: no professional pentest needed for this scope.
- HSTS only takes effect over HTTPS on the production host.
