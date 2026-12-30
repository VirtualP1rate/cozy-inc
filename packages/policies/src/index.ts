import { TUNABLES, type SimAction, type SimState } from "@cozy/sim";

/**
 * A policy is a pure function from state to the next action. Personalities and difficulty tiers
 * arrive in Phase 3; this entry point exists so the same action space is shared with the sim, and
 * so a neighbour run can be replayed from its recorded action log.
 */
export type Policy = (state: SimState) => SimAction | null;

/** Phase 0 placeholder: tidy when litter passes half the tidy threshold. Deterministic by shape. */
export const caretaker: Policy = (state) => {
  if (state.litter > TUNABLES.tidyClearMilli / 2) {
    return { type: "tidy", tick: state.tick };
  }
  return null;
};
