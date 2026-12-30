import { hashSeed } from "./rng.js";
import { TUNABLES } from "./tunables.js";

/** Bumped when a rule change invalidates stored runs and leaderboard rows. */
export const SIM_VERSION = 1;

/** A run is a plain serializable object: state plus seed, nothing else. */
export interface SimState {
  simVersion: number;
  seed: string;
  seedHash: number;
  tick: number;
  litter: number;
  comfort: number;
  calm: number;
  visitors: number;
  actionsApplied: number;
}

export function createState(seed: string): SimState {
  return {
    simVersion: SIM_VERSION,
    seed,
    seedHash: hashSeed(seed),
    tick: 0,
    litter: 0,
    comfort: TUNABLES.baseComfortMilli,
    calm: 0,
    visitors: 0,
    actionsApplied: 0,
  };
}
