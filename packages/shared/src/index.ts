import { hashSeed, type SimState } from "@cozy/sim";

/** Save format version. Bumped by a rule change that changes the stored shape. */
export const SAVE_FORMAT_VERSION = 1;

/** Blobs larger than this are rejected before anything is written. */
export const MAX_SAVE_BYTES = 10_000_000;

/**
 * Documented 24 h horizon, used as the replay-request length limit by the API and as the horizon the
 * golden fixture is recorded against. It is not a save lifetime: validation does not enforce it, so a
 * save recorded past 24 h is accepted.
 */
export const MAX_REPLAY_TICKS = 86_400;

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

/**
 * Every sim field is an exact non-negative integer, because the sim's arithmetic is integer-only:
 * a fractional or non-finite number truncates in the RNG, so a replayed run diverges from the
 * recorded one. Checking only "is state an object" let those through.
 */
const SIM_INTEGER_FIELDS = [
  "simVersion",
  "seedHash",
  "tick",
  "litter",
  "comfort",
  "calm",
  "visitors",
  "actionsApplied",
] as const;

function stateError(state: unknown): string | null {
  if (typeof state !== "object" || state === null || Array.isArray(state)) {
    return "missing sim state";
  }
  const candidate = state as Partial<SimState>;
  if (typeof candidate.seed !== "string" || candidate.seed.length === 0) {
    return "missing sim seed";
  }
  for (const field of SIM_INTEGER_FIELDS) {
    const value = candidate[field];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
      return `sim state field ${field} is not a non-negative integer`;
    }
  }
  // Synced play is validated by replay, so the stored hash must be the one the sim derives from the
  // seed; a stored hash that disagrees replays to a run the seed alone would not produce.
  if (hashSeed(candidate.seed) !== candidate.seedHash) {
    return "seed hash does not match the seed";
  }
  return null;
}

export function validateSaveSlot(
  slot: unknown,
): { ok: true; slot: SaveSlot } | { ok: false; error: string } {
  if (typeof slot !== "object" || slot === null || Array.isArray(slot)) {
    return { ok: false, error: "save is not an object" };
  }
  // The cap is a byte cap, so measure bytes rather than UTF-16 code units. It is checked first: an
  // oversized blob is refused before any of its fields are read.
  if (new TextEncoder().encode(JSON.stringify(slot)).byteLength > MAX_SAVE_BYTES) {
    return { ok: false, error: "save exceeds the size cap" };
  }
  const candidate = slot as Partial<SaveSlot>;
  if (typeof candidate.slotId !== "string" || candidate.slotId.length === 0) {
    return { ok: false, error: "missing slot id" };
  }
  const formatVersion = candidate.formatVersion;
  const savedAtTick = candidate.savedAtTick;
  if (typeof formatVersion !== "number" || !Number.isInteger(formatVersion)) {
    return { ok: false, error: "missing save format version" };
  }
  if (formatVersion > SAVE_FORMAT_VERSION) {
    return { ok: false, error: "save format version is newer than this build" };
  }
  if (typeof savedAtTick !== "number" || !Number.isInteger(savedAtTick) || savedAtTick < 0) {
    return { ok: false, error: "invalid saved tick" };
  }
  const problem = stateError(candidate.state);
  if (problem) {
    return { ok: false, error: problem };
  }
  return { ok: true, slot: slot as SaveSlot };
}

/**
 * Run the migration chain, and roll back to the previous slot if a migration throws or if the slot
 * has no path to the current version; the caller shows a recovery prompt on rollback rather than a
 * blank screen. With no previous slot there is nothing to roll back to, so the failed slot is
 * returned with rolledBack false. Steps are ordered by `from` so a
 * chain applies in version order whatever order it is registered in, and a slot that ends below the
 * current version has no path here.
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

  for (const step of [...migrations].sort((a, b) => a.from - b.from)) {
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

  if (current.formatVersion !== SAVE_FORMAT_VERSION) {
    const error = `no migration path to format version ${SAVE_FORMAT_VERSION}`;
    if (previous) {
      return { ok: false, slot: previous, rolledBack: true, error };
    }
    return { ok: false, slot, rolledBack: false, error };
  }

  return { ok: true, slot: current, migrated };
}
