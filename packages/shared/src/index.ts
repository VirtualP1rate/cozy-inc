import type { SimState } from "@cozy/sim";

/** Save format version. Bumped by a rule change that changes the stored shape. */
export const SAVE_FORMAT_VERSION = 1;

/** Blobs larger than this are rejected before anything is written. */
export const MAX_SAVE_BYTES = 10_000_000;

export interface SaveSlot {
  slotId: string;
  formatVersion: number;
  savedAtTick: number;
  state: SimState;
}

export type Migration = {
  from: number;
  to: number;
  apply: (slot: SaveSlot) => SaveSlot;
};

/** Empty at v1. A v2 migration is registered here in Phase 2, not in the UI or the API. */
export const MIGRATIONS: Migration[] = [];

export function validateSaveSlot(
  slot: unknown,
): { ok: true; slot: SaveSlot } | { ok: false; error: string } {
  if (typeof slot !== "object" || slot === null) {
    return { ok: false, error: "save is not an object" };
  }
  const candidate = slot as Partial<SaveSlot>;
  if (typeof candidate.slotId !== "string" || candidate.slotId.length === 0) {
    return { ok: false, error: "missing slot id" };
  }
  if (typeof candidate.formatVersion !== "number") {
    return { ok: false, error: "missing save format version" };
  }
  if (typeof candidate.savedAtTick !== "number" || candidate.savedAtTick < 0) {
    return { ok: false, error: "invalid saved tick" };
  }
  if (typeof candidate.state !== "object" || candidate.state === null) {
    return { ok: false, error: "missing sim state" };
  }
  if (JSON.stringify(slot).length > MAX_SAVE_BYTES) {
    return { ok: false, error: "save exceeds the size cap" };
  }
  return { ok: true, slot: slot as SaveSlot };
}

/**
 * Run the migration chain, and roll back to the previous slot if a migration throws. The caller
 * shows a recovery prompt on rollback rather than a blank screen.
 */
export function migrateSave(
  slot: SaveSlot,
  previous: SaveSlot | null,
  migrations: Migration[] = MIGRATIONS,
):
  | { ok: true; slot: SaveSlot; migrated: boolean }
  | { ok: false; slot: SaveSlot; rolledBack: boolean; error: string } {
  let current = slot;
  let migrated = false;

  for (const step of migrations) {
    if (current.formatVersion !== step.from) continue;
    try {
      current = step.apply(current);
      migrated = true;
    } catch (error) {
      if (previous) {
        return {
          ok: false,
          slot: previous,
          rolledBack: true,
          error: error instanceof Error ? error.message : "migration failed",
        };
      }
      return {
        ok: false,
        slot,
        rolledBack: false,
        error: error instanceof Error ? error.message : "migration failed",
      };
    }
  }

  return { ok: true, slot: current, migrated };
}
