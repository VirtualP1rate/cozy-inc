import { TUNABLES } from "./tunables.js";
import type { SimState } from "./state.js";

/**
 * Documented action set for the Phase 0 fixture. The full action list (tidy, plant, light, quiet)
 * is Phase 1; the entry point and the resolution order are fixed here because the fixture depends
 * on them. An action resolves at the start of the tick it is recorded for, before that tick runs.
 */
export type SimAction = { type: "tidy"; tick: number };

export function applyAction(state: SimState, action: SimAction): void {
  if (action.type === "tidy") {
    state.litter = Math.max(0, state.litter - TUNABLES.tidyClearMilli);
    state.actionsApplied += 1;
  }
}
