import { describe, expect, it } from "vitest";
import { createState, canonicalState } from "@cozy/sim";
import {
  MAX_SAVE_BYTES,
  SAVE_FORMAT_VERSION,
  migrateSave,
  validateSaveSlot,
  type Migration,
  type SaveSlot,
} from "../src/index.js";

function slot(): SaveSlot {
  const state = createState("cozy-1");
  return { slotId: "block-1", formatVersion: SAVE_FORMAT_VERSION, savedAtTick: 0, state };
}

describe("save format", () => {
  it("accepts a well-formed slot", () => {
    const result = validateSaveSlot(slot());
    expect(result.ok).toBe(true);
  });

  it("rejects a blob over the size cap before anything is written", () => {
    const huge = { ...slot(), state: { ...slot().state, seed: "x".repeat(MAX_SAVE_BYTES) } };
    const result = validateSaveSlot(huge);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("size cap");
    }
  });

  it("rolls back to the previous slot when a migration throws", () => {
    const previous = slot();
    const older = { ...slot(), formatVersion: 0 };
    const broken: Migration = {
      from: 0,
      to: 1,
      apply: () => {
        throw new Error("corrupted field");
      },
    };

    const result = migrateSave(older, previous, [broken]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.rolledBack).toBe(true);
      expect(canonicalState(result.slot.state)).toBe(canonicalState(previous.state));
    }
  });

  it("applies a migration when it succeeds", () => {
    const older = { ...slot(), formatVersion: 0 };
    const step: Migration = {
      from: 0,
      to: 1,
      apply: (s) => ({ ...s, formatVersion: 1 }),
    };
    const result = migrateSave(older, null, [step]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.slot.formatVersion).toBe(1);
      expect(result.migrated).toBe(true);
    }
  });
});
