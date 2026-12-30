import { createState, type SimState } from "./state.js";
import { tick } from "./tick.js";
import { applyAction, type SimAction } from "./actions.js";

/** Run a documented run from a seed. Chunked runs must give the same result as one long run. */
export function run(seed: string, ticks: number, actions: SimAction[] = []): SimState {
  const state = createState(seed);
  const byTick = new Map<number, SimAction[]>();
  for (const action of actions) {
    const existing = byTick.get(action.tick);
    if (existing) {
      existing.push(action);
    } else {
      byTick.set(action.tick, [action]);
    }
  }

  for (let t = 0; t < ticks; t++) {
    for (const action of byTick.get(t) ?? []) {
      applyAction(state, action);
    }
    tick(state, 1);
  }

  return state;
}
