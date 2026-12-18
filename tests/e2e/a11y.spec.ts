import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const run = (page: Page, glMode: boolean) => {
  const b = new AxeBuilder({ page }).withTags(TAGS);
  // GL mode: the DOM layer is intentionally invisible (hit proxies), so contrast there is meaningless.
  return (glMode ? b.disableRules(["color-contrast"]) : b).analyze();
};

test("GL mode: no axe violations at every section", async ({ page }) => {
  test.setTimeout(90_000); // 5 axe runs on a live WebGL page; ~30s on desktop under load
  await page.goto("/?debug");
  await page.waitForFunction(() => window.__pn && window.__pn.state.introStarted);
  expect((await run(page, true)).violations).toEqual([]);
  for (const id of ["hero", "work", "manifesto", "contact"]) {
    await page.evaluate((i) => window.scrollTo(0, (document.getElementById(i) as HTMLElement).offsetTop), id);
    await page.waitForTimeout(300);
    expect((await run(page, true)).violations, id).toEqual([]);
  }
});

test.describe("fallback mode", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("no axe violations incl. color-contrast", async ({ page }) => {
    expect((await run(page, false)).violations).toEqual([]);
  });

  test("first Tab focuses the skip link and its target exists", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is desktop only");
    await page.keyboard.press("Tab");
    const skip = page.locator("a.skip");
    await expect(skip).toBeFocused();
    const href = await skip.getAttribute("href");
    await expect(page.locator(href!)).toHaveCount(1);
  });
});
