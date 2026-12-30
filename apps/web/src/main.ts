import { createState, run, tick, canonicalState, TUNABLES, type SimState } from "@cozy/sim";
import { createBlock } from "./render.js";

/** Documented Phase 0 seed; the same seed is what the golden fixture is recorded against. */
const SEED = "cozy-1";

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

// The sim itself has no clock: the UI owns the wall clock and hands whole ticks to it.
let pendingMs = 0;
let lastFrame = performance.now();

function frame(now: number): void {
  pendingMs += now - lastFrame;
  lastFrame = now;
  while (pendingMs >= 1000) {
    pendingMs -= 1000;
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
  tick(state, 3600);
  renderHud();
});

// Printed once so the page shows the fixture path agrees with the client path.
show("fixture", canonicalState(run(SEED, 3600)));
requestAnimationFrame(frame);
