import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("dist/index.html ships the CSP meta", () => {
  expect(readFileSync("dist/index.html", "utf8")).toContain('http-equiv="Content-Security-Policy"');
});

test("GL mode: no CSP violations or console errors through loader and full scroll", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.goto("/?debug");
  await page.waitForFunction(() => window.__pn && window.__pn.state.introStarted);
  for (const p of [0.25, 0.5, 0.75, 1]) {
    await page.evaluate((q) => window.scrollTo(0, q * (document.documentElement.scrollHeight - innerHeight)), p);
    await page.waitForTimeout(600);
  }
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
  expect(errors).toEqual([]);
});
