import { readFileSync } from "node:fs";
import { run, canonicalState, TUNABLES, SIM_VERSION } from "../packages/sim/dist/index.js";

const fixturePath = new URL("../docs/evidence/golden-run-24h.json", import.meta.url);
const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));

const actions = fixture.actions.map((a) => ({ type: a.type, tick: a.tick }));
const state = run(fixture.seed, fixture.ticks, actions);

if (canonicalState(state) !== fixture.canonicalState) {
  console.error("fixture drift: recomputed run does not match the committed fixture");
  console.error("committed:", fixture.canonicalState);
  console.error("recomputed:", canonicalState(state));
  process.exit(1);
}

// The fixture records the run twice, as an object and as the canonical string. Both halves must
// agree with the recomputed run. The object comparison is key-order dependent, so it is only
// dependable because the fixture was generated in createState key order.
if (JSON.stringify(state) !== JSON.stringify(fixture.state)) {
  console.error("fixture drift: the committed state object does not match the recomputed run");
  process.exit(1);
}

const documentedRules = Object.keys(fixture.documentedRules);
if (documentedRules.length !== Object.keys(TUNABLES).length) {
  console.error("fixture drift: rule numbers changed without regenerating the fixture");
  process.exit(1);
}
for (const key of documentedRules) {
  if (fixture.documentedRules[key] !== TUNABLES[key]) {
    console.error(`fixture drift: rule ${key} changed without regenerating the fixture`);
    process.exit(1);
  }
}

if (fixture.simVersion !== SIM_VERSION) {
  console.error("fixture drift: sim version mismatch");
  process.exit(1);
}

console.log("fixture matches:", fixture.seed, "at", fixture.ticks, "ticks");
