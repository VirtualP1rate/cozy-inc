# Project instructions

## Purpose

Cozy Inc. is a cozy, low-stakes incremental browser game. You inherit a rundown homestead
on a quiet block in a gentle apocalypse: the zombies are not hostile, they are houseguests.
Comfort (tidiness, light, plants, quiet) passively produces the game's core currency, Calm.
You play solo, but you race scripted NPC neighbours who run the same simulation core with
their own personality policies.

Read `docs/brainstorm.md` for the concept exploration that produced these requirements.

## Architecture

- `apps/web` — Vite + TypeScript + three.js scene; renders the diorama and menus, owns the UI state.
- `apps/api` — Node/TypeScript Fastify service; simulation replay, cloud sync, neighbour runs.
- `packages/sim` — deterministic simulation core (tick function, state schema, policies). Used by
  both web and api; it must have no DOM, network, or clock dependencies.
- `packages/policies` — NPC neighbour policy agents, pure functions over `sim` state.
- `packages/shared` — shared types and save-format definitions plus migrations.
- `infra` — Dockerfiles and `compose.yaml` for podman.
- `assets/tiny-swords/` — committed source art: 52 AI-generated sprite sheets, all on a 64 px cell
  grid, plus `tiny-swords.zip` as the original drop kept for record.
- Generated asset files: `assets/atlas.json` and the packed atlas image, produced from the committed
  sheets by the build step, not committed. The manifest maps cell coordinates to semantic names
  (tile, building, unit, prop); game code references names only, never raw cell coordinates, so a
  reshuffled sheet does not silently change what the player sees.
  Screenshots written to `docs/evidence/` are committed as validation evidence.
- External interfaces: REST/WebSocket API on `api`, PostgreSQL for saved runs, Redis for live
  leaderboards. The web build has no server dependency to play offline.

## Working boundaries

- Preserve unrelated changes.
- Do not commit `.env`, secrets, or local podman machine config. Use `.env.example`.
- `packages/sim` is the single source of truth for game rules. Do not duplicate rule logic in the UI
  or in the API; UI and API call the same sim functions.
- Any change to sim rules must have a golden-fixture test, because offline progress, replay,
  and NPC fairness all depend on determinism.
- The sprite manifest is art data, not sim data: the sim must never depend on which cell a name maps
  to. Renaming or re-packing art cannot change a run's result.
- Destructive work (save-format migration, `podman system prune`, dropping the dev database,
  force-pushing) needs authorization first.
- Product and architecture decisions listed under "Unresolved questions" in `SPEC.md` are open;
  do not settle them in code without confirming with the project owner.

## Commands

Run from the repo root. Node 22 LTS, npm workspaces, TypeScript throughout.

On this machine `node` and `podman` cannot run inside the sandbox: `node.exe` lives outside the
workspace, and the sandbox denies `C:\Users\Dustin\AppData\Roaming\containers` plus the podman machine
socket. Run those commands outside the sandbox; file edits, lint, typecheck, and test collection stay
inside where possible.

- `npm install` — install workspaces. On Windows, package-installing commands need to run outside the sandbox.
- `podman compose up -d db cache` — start the containerized backing services.
- `npm run dev` — Vite dev server for the game client.
- `npm run dev:api` — API dev server.
- `npm run typecheck` — `tsc --noEmit` across workspaces.
- `npm run lint` — ESLint plus Prettier check.
- `npm run test` — Vitest, all packages.
- `npm run test:sim` — sim determinism and golden-fixture tests only (focused check while implementing).
- `npm run build` — production client and server build.
- `npm run e2e` — Playwright; writes screenshots to `docs/evidence/`.

## Validation

- Run focused checks while implementing (`npm run test:sim` for rule changes).
- Before reporting a phase done: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
- Inspect the final status and diff.
- Verify visible behavior with a Playwright screenshot in `docs/evidence/` for any scene or UI change.
- Report skipped checks and required manual testing that was not performed explicitly; record them as
  blockers in `TASKS.md`, not as completed acceptance.

## Documentation routing

- Read `SPEC.md` for requirements and acceptance criteria.
- Read `ROADMAP.md` for phase order and exit criteria.
- Read `TASKS.md` for current work and validation status.
- Read `docs/brainstorm.md` for concept ideas and design rationale.
- Read `docs/assets.md` for the sprite inventory, atlas rules, and the open cell-naming blocker.
