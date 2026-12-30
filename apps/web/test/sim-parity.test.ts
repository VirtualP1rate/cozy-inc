import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { run, canonicalState } from "@cozy/sim";

const FIXTURE = JSON.parse(
  readFileSync(new URL("../../../docs/evidence/golden-run-24h.json", import.meta.url), "utf8"),
);

describe("client path reproduces the fixture", { timeout: 15000 }, () => {
  it("the client ticks the documented run to the same state as the fixture", () => {
    const actions = FIXTURE.actions.map((a: { type: "tidy"; tick: number }) => a);
    const state = run(FIXTURE.seed, FIXTURE.ticks, actions);
    expect(canonicalState(state)).toBe(FIXTURE.canonicalState);
  });
});
