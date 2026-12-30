import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createState } from "@cozy/sim";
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

  it("reads a repeated actions query the same way as a comma list", async () => {
    const comma = await app.inject({
      method: "GET",
      url: "/api/runs/cozy-1?ticks=2000&actions=1000,1500",
    });
    const repeated = await app.inject({
      method: "GET",
      url: "/api/runs/cozy-1?ticks=2000&actions=1000&actions=1500",
    });
    expect(comma.statusCode).toBe(200);
    expect(repeated.json()).toEqual(comma.json());
  });

  it("rejects a save blob over the size cap instead of writing it", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/saves",
      body: {
        slotId: "block-1",
        formatVersion: 1,
        savedAtTick: 0,
        state: { ...createState("cozy-1"), seed: "x".repeat(10_000_001) },
      },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json() as { ok: boolean; error?: string };
    expect(body.ok).toBe(false);
    expect(body.error).toContain("size cap");
  });

  it("rejects a state whose fields are not the sim's integers", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/saves",
      body: {
        slotId: "block-1",
        formatVersion: 1,
        savedAtTick: 0,
        state: { ...createState("cozy-1"), calm: 2.5 },
      },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json() as { ok: boolean; error?: string };
    expect(body.ok).toBe(false);
    expect(body.error).toContain("calm");
  });
});
