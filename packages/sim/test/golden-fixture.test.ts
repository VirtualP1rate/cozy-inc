import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { run, canonicalState, TUNABLES, SIM_VERSION } from "../src/index.js";

const FIXTURE_PATH = new URL("../../../docs/evidence/golden-run-24h.json", import.meta.url);

interface Fixture {
  seed: string;
  ticks: number;
  simVersion: number;
  actionOrder: string;
  documentedRules: Record<string, number>;
  actions: { type: string; tick: number }[];
  canonicalState: string;
}

function loadFixture(): Fixture {
  return JSON.parse(readFileSync(FIXTURE_PATH, "utf8")) as Fixture;
}

describe("golden fixture", { timeout: 15000 }, () => {
  it("reproduces the documented 24 h run byte-for-byte", () => {
    const fixture = loadFixture();
    const state = run(
      fixture.seed,
      fixture.ticks,
      fixture.actions as { type: "tidy"; tick: number }[],
    );
    expect(canonicalState(state)).toBe(fixture.canonicalState);
  });

  it("is recorded against the current sim version and the current rule numbers", () => {
    const fixture = loadFixture();
    expect(fixture.simVersion).toBe(SIM_VERSION);
    expect(fixture.documentedRules).toEqual({ ...TUNABLES });
  });

  it("the documented 24 h run stays inside the performance budget", () => {
    const fixture = loadFixture();
    const started = performance.now();
    run(fixture.seed, fixture.ticks, fixture.actions as { type: "tidy"; tick: number }[]);
    const elapsed = performance.now() - started;
    // The documented budget in SPEC.md is 150 ms, so the test asserts that number. Measured here:
    // 8 ms cold, 3.8 ms warm. A shared CI runner is the residual risk, recorded as a blocker in
    // TASKS.md rather than by loosening the documented acceptance check.
    expect(elapsed).toBeLessThan(150);
  });
});
