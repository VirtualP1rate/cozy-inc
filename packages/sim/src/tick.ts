import { permilleAt } from "./rng.js";
import { TUNABLES } from "./tunables.js";
import type { SimState } from "./state.js";

/**
 * Advance the state by dtTicks ticks. Pure over the state: no clock, no DOM, no network, no
 * Math.random. Randomness is keyed by (seedHash, tick), so the same tick index always rolls the
 * same value no matter how the run reached it.
 */
export function tick(state: SimState, dtTicks: number): void {
  for (let i = 0; i < dtTicks; i++) {
    if (permilleAt(state.seedHash, state.tick) < TUNABLES.visitChancePermille) {
      state.visitors += 1;
      state.litter += TUNABLES.litterPerVisitMilli;
    }

    const penalty = Math.floor(
      (state.litter * TUNABLES.comfortPenaltyPermillePerLitterMilli) / 1000,
    );
    const comfort = Math.max(
      0,
      Math.min(TUNABLES.maxComfortMilli, TUNABLES.baseComfortMilli - penalty),
    );

    state.comfort = comfort;
    state.calm += Math.floor((comfort * TUNABLES.calmRatePermille) / 1000);
    state.tick += 1;
  }
}
