import { readFileSync } from "node:fs";
import { run, canonicalState, TUNABLES, SIM_VERSION } from "../packages/sim/dist/index.js";

const fixturePath = new URL("../docs/evidence/golden-run-24h.json", import.meta.url);
const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));

const actions = fixture.actions.map((a) => ({ type: "tidy", tick: a.tick }));
const state = run(fixture.seed, fixture.ticks, actions);

if (canonicalState(state) !== fixture.canonicalState) {
  console.error("fixture drift: recomputed run does not match the committed fixture");
  console.error("committed:", fixture.canonicalState);
  console.error("recomputed:", canonicalState(state));
  process.exit(1);
}

if (
  fixture.documentedRules === undefined ||
  JSON.stringify(fixture.documentedRules) !== JSON.stringify(TUNABLES)
) {
  console.error("fixture drift: rule numbers changed without regenerating the fixture");
  process.exit(1);
}

if (fixture.simVersion !== SIM_VERSION) {
  console.error("fixture drift: sim version mismatch");
  process.exit(1);
}

console.log("fixture matches:", fixture.seed, "at", fixture.ticks, "ticks");
