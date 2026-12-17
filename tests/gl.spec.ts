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
