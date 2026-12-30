import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import app from "../src/server.js";

const FIXTURE = JSON.parse(
  readFileSync(new URL("../../../docs/evidence/golden-run-24h.json", import.meta.url), "utf8"),
);

describe("api path agrees with the client path", { timeout: 15000 }, () => {
  it("the same seed and horizon produce the same canonical run through the API", async () => {
    const actions = FIXTURE.actions.map((action: { tick: number }) => action.tick).join(",");
    const res = await app.inject({
      method: "GET",
      url: `/api/runs/${FIXTURE.seed}?ticks=${FIXTURE.ticks}&actions=${actions}`,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { canonical: string };
    expect(body.canonical).toBe(FIXTURE.canonicalState);
  });

  it("rejects a save blob over the size cap instead of writing it", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/saves",
      body: {
        slotId: "block-1",
        formatVersion: 1,
        savedAtTick: 0,
        state: { seed: "x".repeat(10_000_001) },
      },
    });
    const body = res.json() as { ok: boolean; error?: string };
    expect(body.ok).toBe(false);
    expect(body.error).toContain("size cap");
  });
});
