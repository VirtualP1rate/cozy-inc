import Fastify from "fastify";
import { run, canonicalState, SIM_VERSION, TUNABLES, type SimAction } from "@cozy/sim";
import { MAX_REPLAY_TICKS, validateSaveSlot } from "@cozy/shared";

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
  const query = req.query as { ticks?: string | string[]; actions?: string | string[] };

  const ticksValue = Array.isArray(query.ticks) ? query.ticks[0] : query.ticks;
  const ticksNumber = Number(ticksValue ?? MAX_REPLAY_TICKS);
  const ticks = Number.isFinite(ticksNumber)
    ? Math.min(MAX_REPLAY_TICKS, Math.max(0, ticksNumber))
    : MAX_REPLAY_TICKS;

  // A repeated ?actions= arrives as an array and a single one as a string; both mean the same list.
  const actionsParam = query.actions ?? "";
  const parts = (Array.isArray(actionsParam) ? actionsParam : [actionsParam]).join(",").split(",");
  const actions: SimAction[] = parts
    .map((raw) => raw.trim())
    .filter((raw) => raw.length > 0)
    .map((raw) => ({ type: "tidy" as const, tick: Number(raw) }))
    .filter((action) => Number.isInteger(action.tick) && action.tick >= 0);

  const state = run(params.seed, ticks, actions);
  return { seed: params.seed, ticks: state.tick, canonical: canonicalState(state) };
});

app.post("/api/saves", (req, reply) => {
  const result = validateSaveSlot(req.body);
  if (!result.ok) {
    return reply.status(400).send({ ok: false, error: result.error });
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
