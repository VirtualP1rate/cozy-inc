import { writeFileSync } from "node:fs";
import { run, canonicalState, TUNABLES, SIM_VERSION } from "../packages/sim/dist/index.js";

/**
 * The documented Phase 0 run: one seed, 24 h of ticks, three tidy actions. Regenerate deliberately
 * and record the change; do not overwrite the fixture silently when a rule number moves.
 */
const seed = "cozy-1";
const ticks = 86400;
const actions = [
  { type: "tidy", tick: 1000 },
  { type: "tidy", tick: 30000 },
  { type: "tidy", tick: 60000 },
];

const state = run(seed, ticks, actions);
const fixture = {
  seed,
  ticks,
  simVersion: SIM_VERSION,
  actionOrder: "actions resolve at the start of the tick they are recorded for",
  documentedRules: { ...TUNABLES },
  actions,
  canonicalState: canonicalState(state),
  state,
};

writeFileSync(
  new URL("../docs/evidence/golden-run-24h.json", import.meta.url),
  JSON.stringify(fixture, null, 2) + "\n",
);
console.log("wrote docs/evidence/golden-run-24h.json");
