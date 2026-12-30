import { describe, expect, it } from "vitest";
import { createState } from "@cozy/sim";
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

  it("rejects a state that is an object but not a sim state", () => {
    for (const bad of [
      {},
      { seed: "cozy-1" },
      [1, 2, 3],
      { ...slot().state, calm: Number.NaN },
      { ...slot().state, tick: 1.5 },
    ]) {
      const result = validateSaveSlot({ ...slot(), state: bad });
      expect(result.ok).toBe(false);
    }
  });

  it("rejects a save written by a format version newer than this build", () => {
    const result = validateSaveSlot({ ...slot(), formatVersion: SAVE_FORMAT_VERSION + 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("newer");
    }
  });

  it("refuses an older slot with no migration path to the current version", () => {
    const result = migrateSave({ ...slot(), formatVersion: 0 }, null);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("migration path");
      expect(result.rolledBack).toBe(false);
    }
  });

  it("rolls back to the previous slot when there is no migration path either", () => {
    const previous = slot();
    const result = migrateSave({ ...slot(), formatVersion: 0 }, previous);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.rolledBack).toBe(true);
      expect(result.slot).toEqual(previous);
    }
  });

  it("rejects a stored seed hash the stored seed does not produce", () => {
    const result = validateSaveSlot({ ...slot(), state: { ...slot().state, seedHash: 1 } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("seed hash");
    }
  });

  it("checks every field the sim produces, not only a hand-maintained subset", () => {
    const state = createState("cozy-1");
    for (const key of Object.keys(state)) {
      const result = validateSaveSlot({ ...slot(), state: { ...state, [key]: 1.5 } });
      expect(result.ok).toBe(false);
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
      expect(result.slot).toEqual(previous);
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
