import Fastify from "fastify";
import { run, canonicalState, SIM_VERSION, TUNABLES, type SimAction } from "@cozy/sim";
import { validateSaveSlot } from "@cozy/shared";

// The app-level save cap in @cozy/shared is the rule; the transport limit only has to be larger
// so a large blob reaches that rule instead of being refused before it.
const app = Fastify({ logger: false, bodyLimit: 16_000_000 });

app.get("/health", () => ({ ok: true, simVersion: SIM_VERSION }));

app.get("/api/tunables", () => ({ ...TUNABLES }));

/**
 * Re-ticking on the server is the trust boundary for synced play: the same seed and state must
 * produce the same canonical run here as in the client.
 */
app.get("/api/runs/:seed", (req) => {
  const params = req.params as { seed: string };
  const query = req.query as { ticks?: string; actions?: string };
  const ticks = Math.min(86400, Number(query.ticks ?? 86400));
  const actions: SimAction[] = (query.actions ?? "")
    .split(",")
    .map((raw) => raw.trim())
    .filter((raw) => raw.length > 0)
    .map((raw) => ({ type: "tidy" as const, tick: Number(raw) }))
    .filter((action) => Number.isInteger(action.tick) && action.tick >= 0);
  const state = run(params.seed, Number.isFinite(ticks) ? ticks : 86400, actions);
  return { seed: params.seed, ticks: state.tick, canonical: canonicalState(state) };
});

app.post("/api/saves", (req) => {
  const result = validateSaveSlot(req.body);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  return { ok: true, slotId: result.slot.slotId, canonical: canonicalState(result.slot.state) };
});

const port = Number(process.env.PORT ?? 8080);

if (process.env.NODE_ENV !== "test") {
  app
    .listen({ port, host: "0.0.0.0" })
    .then(() => console.warn(`api listening on ${port}`))
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}

export default app;
