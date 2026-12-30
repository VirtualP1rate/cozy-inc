import {
  createState,
  run,
  tick,
  canonicalState,
  TUNABLES,
  type SimAction,
  type SimState,
} from "@cozy/sim";
import { MAX_REPLAY_TICKS } from "@cozy/shared";
import { createBlock } from "./render.js";

/** Documented Phase 0 seed; the same seed is what the golden fixture is recorded against. */
const SEED = "cozy-1";

/** Wall-clock milliseconds the UI accumulates before it hands the sim one whole tick. */
const TICK_MS = TUNABLES.tickSeconds * 1000;

/** One hour of game time in ticks: the documented scope of the catch-up button. */
const CATCH_UP_TICKS = 3600 / TUNABLES.tickSeconds;

/** The horizon the golden fixture is recorded against, so the page shows that same run. */
const FIXTURE_TICKS = MAX_REPLAY_TICKS;

/** The actions the documented run is recorded with, from docs/evidence/golden-run-24h.json. */
const FIXTURE_ACTIONS: SimAction[] = [
  { type: "tidy", tick: 1000 },
  { type: "tidy", tick: 30000 },
  { type: "tidy", tick: 60000 },
];

const state: SimState = createState(SEED);
const canvas = document.getElementById("stage") as HTMLCanvasElement;
const view = createBlock(canvas);

function show(id: string, value: string): void {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = value;
  }
}

function renderHud(): void {
  show("seed", SEED);
  show("tick", String(state.tick));
  show("comfort", (state.comfort / 1000).toFixed(3));
  show("calm", (state.calm / 1000).toFixed(3));
  show("visitors", String(state.visitors));
  show("draws", String(view.drawCalls()));
}

// The sim itself has no clock: the UI owns the wall clock and hands whole ticks to it. No catch-up
// cap yet, so a long background tab replays the whole gap; the cap is recorded as Phase 1 work.
let pendingMs = 0;
let lastFrame = performance.now();

function frame(now: number): void {
  pendingMs += now - lastFrame;
  lastFrame = now;
  while (pendingMs >= TICK_MS) {
    pendingMs -= TICK_MS;
    tick(state, TUNABLES.tickSeconds);
  }
  renderHud();
  requestAnimationFrame(frame);
}

document.getElementById("step")?.addEventListener("click", () => {
  tick(state, TUNABLES.tickSeconds);
  renderHud();
});

document.getElementById("catchup")?.addEventListener("click", () => {
  tick(state, CATCH_UP_TICKS);
  renderHud();
});

// Printed once so the page shows the fixture path agrees with the client path.
show("fixture", canonicalState(run(SEED, FIXTURE_TICKS, FIXTURE_ACTIONS)));
requestAnimationFrame(frame);
