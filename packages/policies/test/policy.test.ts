import { describe, expect, it } from "vitest";
import { applyAction, createState, run, canonicalState, tick } from "@cozy/sim";
import { caretaker } from "../src/index.js";

describe("policy determinism", () => {
  it("the same seed and policy produce the same action log", () => {
    const log = (seed: string): string => {
      const state = createState(seed);
      const actions: string[] = [];
      for (let t = 0; t < 5000; t++) {
        const action = caretaker(state);
        if (action) {
          actions.push(`${action.tick}:${action.type}`);
        }
        tick(state, 1);
      }
      return actions.join(",");
    };

    expect(log("cozy-1")).toBe(log("cozy-1"));
    expect(log("cozy-1")).not.toBe(log("cozy-2"));
  });

  it("a policy run replayed through the sim is reproducible", () => {
    const state = createState("cozy-1");
    const actions: { type: "tidy"; tick: number }[] = [];
    for (let t = 0; t < 5000; t++) {
      const action = caretaker(state);
      if (action) {
        actions.push(action);
        applyAction(state, action);
      }
      tick(state, 1);
    }
    const replay = run("cozy-1", 5000, actions);
    expect(canonicalState(replay)).toBe(canonicalState(state));
  });
});
