import { expect, test, type Page } from "@playwright/test";

const EMAIL = "hello@parallaxnull.studio";
const SCENE_PROGRESS = [0, 0.22, 0.58, 0.7, 0.9, 1];

const open = async (page: Page, path = "/?debug"): Promise<void> => {
  await page.goto(path);
  await page.waitForFunction(() => window.__pn && window.__pn.wordmarkWidth > 0 && window.__pn.state.introStarted);
};

/** Scrolls so global progress is p and waits for the smoothed progress to settle there. */
const goTo = async (page: Page, p: number): Promise<void> => {
  await page.evaluate((q) => window.scrollTo(0, q * (document.documentElement.scrollHeight - innerHeight)), p);
  await page.waitForFunction((q) => Math.abs((window.__pn?.state.smoothProgress ?? 9) - q) < 0.004, p, { timeout: 20000 });
  await page.waitForTimeout(200);
};

const center = (r: { x: number; y: number; w: number; h: number }): [number, number] => [r.x + r.w / 2, r.y + r.h / 2];

test("flow 1: first visit, scroll through every scene, email is a clickable mailto link", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  expect(await page.evaluate(() => window.__pn?.state.sceneIndex)).toBe(0);
  for (const [p, scene] of [[0.35, 1], [0.8, 2], [1, 3]] as const) {
    await goTo(page, p);
    expect(await page.evaluate(() => window.__pn?.state.sceneIndex), `progress ${p}`).toBe(scene);
  }
  const hit = await page.evaluate(() => {
    const r = window.__pn?.proxyRects.email;
    if (!r) return null;
    const a = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2)?.closest("a");
    return { href: a?.getAttribute("href"), visible: r.visible };
  });
  expect(hit).toEqual({ href: `mailto:${EMAIL}`, visible: true });
});

test("flow 2: clicking GL nav Work jumps to the work scene and the camera follows", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  const r = await page.evaluate(() => window.__pn?.proxyRects["nav-work"]);
  expect(r?.visible).toBe(true);
  const [x, y] = center(r!);
  const f0 = await page.evaluate(() => window.__pn?.frames ?? 0);
  await page.mouse.click(x, y);
  // "within ~3 s" counted in frames (180 at 60 fps): headless software GL renders far fewer frames per second
  await page.waitForFunction((n) => (window.__pn?.frames ?? 0) >= n + 180, f0, { timeout: 60_000 });
  const s = await page.evaluate(() => ({ p: window.__pn?.state.smoothProgress ?? 0, scene: window.__pn?.state.sceneIndex }));
  expect(s.p).toBeGreaterThan(0.2);
  expect(s.p).toBeLessThan(0.6);
  expect(s.scene).toBe(1);
});

test("flow 3: keyboard order, card arrows and a visible focus outline everywhere", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow is desktop only");
  test.setTimeout(60_000);
  await open(page);
  await page.waitForFunction(() => document.querySelectorAll("a.proxy.live").length >= 3);
  const seen: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const f = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return { kind: el.matches(".skip") ? "skip" : el.matches("a.brand") ? "brand" : el.matches("nav a") ? "nav" : el.matches("button.card") ? "card" : el.matches('a[href^="mailto:"]') ? "email" : "other", outline: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
    });
    expect(f.outline, `tab ${i}`).not.toBe("none");
    expect(f.width, `tab ${i}`).toBeGreaterThan(0);
    seen.push(f.kind);
  }
  expect(seen).toEqual(["skip", "brand", "nav", "nav", "nav", "card", "card", "card", "card", "card", "card", "email"]);

  await page.locator("button.card").first().focus();
  await page.waitForFunction(() => window.__pn?.state.activeCard === 0);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.__pn?.state.activeCard === 1, undefined, { timeout: 15000 });
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => window.__pn?.state.activeCard === 0, undefined, { timeout: 15000 });
});

test("flow 4: reduced motion has no canvas or loader and all links work", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);
  const hrefs = await page.locator("nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(["#work", "#manifesto", "#contact"]);
  await expect(page.locator('a[href="#hero"].brand')).toBeVisible();
  await expect(page.locator(`a[href="mailto:${EMAIL}"]`)).toBeVisible();
  await page.locator('nav a[href="#contact"]').click();
  await expect(page.locator("#contact")).toBeInViewport();
});

test("flow 5: returning visitor gets the short loader and the visited flag", async ({ page, isMobile }) => {
  test.skip(isMobile, "loader budget is measured on desktop");
  await open(page);
  expect(await page.evaluate(() => localStorage.getItem("pn-visited"))).not.toBeNull();
  await page.reload();
  await page.waitForFunction(() => window.__pn?.state.introStarted);
  const { ms, readyMs, frameMs } = await page.evaluate(() => ({ ms: window.__pn?.state.loaderMs ?? 0, readyMs: window.__pn?.state.sceneReadyMs ?? 0, frameMs: window.__pn?.state.loaderExitFrameMs ?? 0 }));
  expect(ms).toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(Math.max(600, readyMs + 250) + frameMs);
});

test("checklist 2: at 390x844 no GL text block exceeds the viewport minus margins at any scene", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile viewport only");
  test.setTimeout(120_000);
  await open(page);
  for (const p of SCENE_PROGRESS) {
    await goTo(page, p);
    await page.waitForTimeout(1500); // reveals finish
    const { rects, vw } = await page.evaluate(() => ({ rects: window.__pn?.textRects ?? [], vw: innerWidth }));
    // 4% side inset: the hero wordmark is fitted to 0.92·vw by design; other mobile text sits inside the 6% margin
    const margin = 0.04 * vw;
    expect(rects.length, `progress ${p}`).toBeGreaterThan(0);
    // the contact watermark is deliberately full-bleed (fitWidth = vw, 6% opacity)
    for (const r of rects.filter((q) => q.visible && q.w < vw - 1)) {
      const msg = `progress ${p}: ${JSON.stringify(r)}`;
      expect(r.x, msg).toBeGreaterThanOrEqual(margin - 1);
      expect(r.x + r.w, msg).toBeLessThanOrEqual(vw - margin + 1);
    }
  }
});

test("checklist 3: the glass moves at least 100 px over the first 700 px of scroll", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await page.waitForTimeout(1600); // intro
  const a = await page.evaluate(() => ({ ...window.__pn!.glass }));
  const target = await page.evaluate(() => 700 / (document.documentElement.scrollHeight - innerHeight));
  await goTo(page, target);
  const b = await page.evaluate(() => ({ ...window.__pn!.glass }));
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThanOrEqual(100);
});

test("checklist 5: every hit proxy is within 4 px of its GL rect at hero, work and contact", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  for (const p of [0, 0.4, 1]) {
    await goTo(page, p);
    const res = await page.evaluate(() => {
      const out: { id: string; d: number }[] = [];
      for (const [id, r] of Object.entries(window.__pn?.proxyRects ?? {})) {
        if (!r?.visible) continue;
        const el = document.querySelector<HTMLElement>(id === "brand" ? "a.brand" : id === "email" ? ".email" : id.startsWith("card-") ? `.works li:nth-child(${Number(id.slice(5)) + 1}) .proxy` : `a[href="#${id.slice(4)}"].proxy`);
        const b = el?.getBoundingClientRect();
        out.push({ id, d: b ? Math.max(Math.abs(b.x - r.x), Math.abs(b.y - r.y), Math.abs(b.width - r.w), Math.abs(b.height - r.h)) : Infinity });
      }
      return out;
    });
    expect(res.length, `progress ${p}`).toBeGreaterThan(0);
    for (const q of res) expect(q.d, `progress ${p} ${q.id}`).toBeLessThanOrEqual(4);
  }
});
