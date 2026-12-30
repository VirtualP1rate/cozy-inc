import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const FIXTURE = JSON.parse(
  readFileSync(new URL("../docs/evidence/golden-run-24h.json", import.meta.url), "utf8"),
) as { canonicalState: string };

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
  expect(draws).toBeGreaterThanOrEqual(1);
  expect(draws).toBeLessThan(10);

  // The page prints the client path of the documented run, so it must match the committed fixture.
  await expect(page.locator("#fixture")).toHaveText(FIXTURE.canonicalState);

  await page.screenshot({ path: "docs/evidence/phase0-dev-page.png", fullPage: true });
});
