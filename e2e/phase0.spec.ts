import { expect, test } from "@playwright/test";

test("phase 0 page ticks from the documented seed and renders an empty block", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#seed")).toHaveText("cozy-1");
  await expect(page.locator("#tick")).toHaveText("0");

  await page.waitForTimeout(3200);
  const ticking = Number(await page.locator("#tick").textContent());
  expect(ticking).toBeGreaterThan(0);

  await page.locator("#catchup").click();
  const afterCatchUp = Number(await page.locator("#tick").textContent());
  expect(afterCatchUp).toBeGreaterThanOrEqual(ticking + 3600);

  const draws = Number(await page.locator("#draws").textContent());
  expect(draws).toBeLessThan(10);

  await page.screenshot({ path: "docs/evidence/phase0-dev-page.png", fullPage: true });
});
