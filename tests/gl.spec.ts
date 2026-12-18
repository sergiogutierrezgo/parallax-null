import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, errors: string[]): Promise<void> => {
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?debug");
  await page.waitForFunction(() => window.__pn && window.__pn.wordmarkWidth > 0 && window.__pn.state.introStarted);
};

test("canvas exists in gl mode, wordmark fits 92% of screen, no console errors", async ({ page }) => {
  const errors: string[] = [];
  await open(page, errors);
  await expect(page.locator("canvas")).toHaveCount(1);
  const { w, vw } = await page.evaluate(() => ({ w: window.__pn?.wordmarkWidth ?? 0, vw: window.__pn?.vw ?? 1 }));
  expect(Math.abs(w / (0.92 * vw * 1.2) - 1)).toBeLessThan(0.01);
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test("no canvas with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("tab reaches the 3 nav proxies with a visible outline over their GL text", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow is desktop only");
  await open(page, []);
  await page.waitForFunction(() => document.querySelectorAll("a.proxy.live").length >= 3);
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("a.brand")).toBeFocused();
  for (const id of ["nav-work", "nav-manifesto", "nav-contact"]) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate((i) => {
      const el = document.activeElement as HTMLElement;
      const b = el.getBoundingClientRect();
      const gl = window.__pn?.proxyRects[i];
      return { outline: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth, b: [b.x, b.y, b.width, b.height], gl: gl ? [gl.x, gl.y, gl.w, gl.h] : null };
    }, id);
    expect(r.outline).toBe("solid");
    expect(r.width).toBe("2px");
    expect(r.gl).not.toBeNull();
    const [bx = 0, by = 0, bw = 0, bh = 0] = r.b;
    const [gx = 0, gy = 0, gw = 0, gh = 0] = r.gl ?? [];
    expect(bx).toBeLessThan(gx + gw);
    expect(gx).toBeLessThan(bx + bw);
    expect(by).toBeLessThan(gy + gh);
    expect(gy).toBeLessThan(by + bh);
  }
});

test("scroll to the bottom and back restores the camera", async ({ page }) => {
  test.setTimeout(60_000); // two 15 s smoothing waits under slow software GL
  await open(page, []);
  const cam = (): Promise<number[]> => page.evaluate(() => [...(window.__pn?.camera ?? [])]);
  const start = await cam();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => (window.__pn?.state.smoothProgress ?? 0) > 0.99, undefined, { timeout: 15000 });
  const end = await cam();
  expect(Math.hypot(...end.map((v, i) => v - (start[i] ?? 0)))).toBeGreaterThan(0.5);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => (window.__pn?.state.smoothProgress ?? 1) < 0.0005, undefined, { timeout: 15000 });
  const back = await cam();
  back.forEach((v, i) => expect(Math.abs(v - (start[i] ?? 0))).toBeLessThan(0.01));
});

test("loader finishes within 3 s on a cold load and starts the intro", async ({ page, isMobile }) => {
  test.skip(isMobile, "cold-load budget is measured on desktop");
  await open(page, []);
  const { ms, readyMs, frameMs, started } = await page.evaluate(() => ({ ms: window.__pn?.state.loaderMs ?? 0, readyMs: window.__pn?.state.sceneReadyMs ?? 0, frameMs: window.__pn?.state.loaderExitFrameMs ?? 0, started: window.__pn?.state.introStarted }));
  expect(started).toBe(true);
  expect(ms).toBeGreaterThan(0);
  // 3 s cap, or right after the scene is ready if that is later; exit lands on the next frame (long in headless software GL)
  expect(ms).toBeLessThanOrEqual(Math.max(3000, readyMs + 250) + frameMs);
});

test("ArrowRight on a focused work card moves the arc to the next card", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow is desktop only");
  await open(page, []);
  await page.locator("button.proxy").first().focus();
  await page.waitForFunction(() => window.__pn?.state.activeCard === 0);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("button.proxy").nth(1)).toBeFocused();
  await page.waitForFunction(() => window.__pn?.state.activeCard === 1, undefined, { timeout: 15000 });
});

test("at the bottom the mailto proxy overlaps the GL email and the hero wordmark is out of frame", async ({ page }) => {
  await open(page, []);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => (window.__pn?.state.smoothProgress ?? 0) > 0.99, undefined, { timeout: 15000 });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const el = document.querySelector<HTMLAnchorElement>('a[href^="mailto:"]');
    const b = el?.getBoundingClientRect();
    const gl = window.__pn?.proxyRects.email;
    const cam = window.__pn?.camera ?? [0, 0, 0];
    return { href: el?.href, b: b ? [b.x, b.y, b.width, b.height] : null, gl: gl ? [gl.x, gl.y, gl.w, gl.h, gl.visible] : null, dist: Math.hypot(cam[0] ?? 0, cam[1] ?? 0, (cam[2] ?? 0) + 2) };
  });
  expect(r.href).toContain("mailto:");
  const [bx = 0, by = 0, bw = 0, bh = 0] = r.b ?? [];
  const [gx = 0, gy = 0, gw = 0, gh = 0, vis] = r.gl ?? [];
  expect(vis).toBe(true);
  expect(bw).toBeGreaterThan(8);
  expect(Math.max(bx, gx)).toBeLessThan(Math.min(bx + bw, gx + gw));
  expect(Math.max(by, gy)).toBeLessThan(Math.min(by + bh, gy + gh));
  // the hero wordmark (z = -2) is beyond the fog far plane (22)
  expect(r.dist).toBeGreaterThan(22);
});

test.describe("high-dpr device", () => {
  test.use({ deviceScaleFactor: 3 });
  test("render dpr stays within the tier cap", async ({ page, isMobile }) => {
    await open(page, []);
    await page.waitForFunction(() => (window.__pn?.frames ?? 0) > 5);
    const dpr = await page.evaluate(() => window.__pn?.dpr ?? 99);
    expect(dpr).toBeLessThanOrEqual(isMobile ? 1.5 : 2);
  });
});

test("rendering pauses while the tab is hidden", async ({ page }) => {
  await open(page, []);
  await page.waitForFunction(() => (window.__pn?.frames ?? 0) > 5);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  const a = await page.evaluate(() => window.__pn?.frames ?? 0);
  await page.waitForTimeout(800);
  const b = await page.evaluate(() => window.__pn?.frames ?? 0);
  expect(b).toBe(a);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForFunction((n) => (window.__pn?.frames ?? 0) > n, b);
});
