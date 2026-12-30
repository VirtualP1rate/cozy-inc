import { describe, expect, it } from "vitest";
import { run, createState, tick, canonicalState, TUNABLES } from "../src/index.js";

const SEED = "cozy-1";

describe("determinism", () => {
  it("the same seed produces the same state twice", () => {
    expect(canonicalState(run(SEED, 20000))).toBe(canonicalState(run(SEED, 20000)));
  });

  it("chunked ticking matches one long run, which is what offline catch-up relies on", () => {
    const whole = run(SEED, 20000);
    const chunked = createState(SEED);
    for (let i = 0; i < 5; i++) {
      tick(chunked, 4000);
    }
    expect(canonicalState(chunked)).toBe(canonicalState(whole));
  });

  it("a tidy action at a recorded tick resolves before that tick", () => {
    const state = run(SEED, 1002, [{ type: "tidy", tick: 1000 }]);
    const expected = createState(SEED);
    for (let t = 0; t < 1002; t++) {
      if (t === 1000) {
        expected.litter = Math.max(0, expected.litter - TUNABLES.tidyClearMilli);
        expected.actionsApplied += 1;
      }
      tick(expected, 1);
    }
    expect(canonicalState(state)).toBe(canonicalState(expected));
  });

  it("a different seed produces a different run", () => {
    expect(canonicalState(run(SEED, 20000))).not.toBe(canonicalState(run("cozy-2", 20000)));
  });
});
