import type { SimState } from "./state.js";

/**
 * Fixed key order, so a serialized run is byte-for-byte comparable between the client, the API,
 * and the committed golden fixture. Adding a field means updating this function and regenerating
 * the fixture deliberately.
 */
export function canonicalState(state: SimState): string {
  return JSON.stringify({
    simVersion: state.simVersion,
    seed: state.seed,
    seedHash: state.seedHash,
    tick: state.tick,
    litter: state.litter,
    comfort: state.comfort,
    calm: state.calm,
    visitors: state.visitors,
    actionsApplied: state.actionsApplied,
  });
}
