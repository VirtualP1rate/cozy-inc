# Project roadmap

Phases are ordered so that each one produces something playable and reviewable. Phase 0 and 1
need authorization before implementation; nothing here is built yet.

## Phase 0: Foundation

### Outcome

A runnable monorepo: workspaces, TypeScript config, lint/test tooling, podman compose for the
backing services, and CI running the local gate. `npm run dev` opens a page that ticks the sim
and renders an empty block. The public GitHub repository is `cozy-inc`.

### Included work

- `git init` on the workspace, `main` branch, `.gitignore`, `.env.example`. The public GitHub
  repository is `cozy-inc`; the push needs authorization.
- npm workspaces for `apps/web`, `apps/api`, `packages/sim`, `packages/policies`, `packages/shared`.
- Strict `tsconfig`, ESLint, Prettier, Vitest, Playwright.
- Seeded RNG module in `packages/sim` as the only source of randomness.
- `infra/Dockerfile.web`, `infra/Dockerfile.api`, `compose.yaml` with `web`, `api`, `db`
  (postgres), `cache` (redis), healthchecks, named volumes, no docker-specific features.
- CI job that runs lint, typecheck, test, build.

### Dependencies and risks

- Podman machine on Windows; rootless storage must be initialized before first `podman compose up`.
- Node must run outside the sandbox on Windows for package installs.
- Risk: three.js on a mobile GPU is the widest performance unknown; the budget in `SPEC.md` cannot
  be verified until a scene exists, so it is deferred to Phase 2 manual testing.
- Boundary: `node` and `podman` run outside the sandbox on this machine (see `AGENTS.md`). The compose
  stack was started on 2026-12-30 and both healthchecks reported healthy.
- Pending: the CI gate cannot be observed green until `main` is pushed to the public repository, which
  needs authorization. Status is tracked in `TASKS.md`.

### Exit criteria

- `podman compose up -d db cache` starts both services healthy on a clean checkout.
- `npm run dev` renders a page whose numbers advance from a documented seed, with no server running.
- The golden-fixture test exists and passes, and CI reports the full gate green.

### Validation

- Automated: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
- Manual: start the compose stack on Windows and confirm both healthchecks report healthy; open the
  page in a browser and confirm ticks advance offline.

## Phase 1: Vertical slice (one block, one loop)

### Outcome

A complete single-session loop: chores raise Comfort, Comfort produces Calm, Calm buys upgrades,
upgrades unlock automation, and the scene visibly changes as the block improves. Save and load a
slot locally; offline progress works.

### Included work

- Sim state schema v1, `tick`, `applyAction`, action list (tidy, plant, light, quiet).
- Comfort model and Calm-per-tick production with documented, tuned numbers.
- Automation tiers: manual, auto-broom, zombie crew.
- Local save slot in IndexedDB, versioned, with migration entry point and rollback path.
- Offline catch-up with the documented cap and duplicate-load protection.
- three.js isometric diorama, mid-poly: block, homestead, a few zombie visitors, day/night tint.
- Sprite pipeline: build a packed atlas from the committed `assets/tiny-swords/` sheets plus a manifest
  mapping cell coordinates to semantic names, rendered on an orthographic camera with cells z-sorted
  by grid row. The manifest needs a visual pass before cells can be named.
  - Packing rule (decided by the owner, 2026-12-30): the packer emits every cell that carries any ink
    (557 cells), names come from the sample rule (534 rows), and the 23 cells whose ink falls between
    sample points are packed but unnamed. Game code references names only, so an unnamed cell cannot be
    drawn by name. The packer needs a test that no populated cell is skipped.
- UI panel: rates, costs, upgrade list, day log.
- Optional sync is in scope for the MVP: the save slot syncs to the API when a server is reachable
  and keeps playing local-first when it is not. Reconnect re-syncs without discarding local progress.

### Dependencies and risks

- Depends on Phase 0 tooling.
- Risk: tuning numbers early locks in economy assumptions; keep tunables in one data module so they
  can change without touching the sim logic.

### Exit criteria

- A player can go from a fresh seed to the first automation unlock in a single sitting.
- Closing the tab, waiting 8 hours, and reopening produces the same state as an equivalent
  simulated run within the documented tolerance.
- Playwright screenshot shows the scene, panel, and an empty-state message.
- With a server running, a save slot syncs; with the network disabled the same slot still plays and
  then re-syncs on reconnect.

### Validation

- Automated: sim unit tests, golden fixture for 8 h offline catch-up, migration test, `npm run e2e`.
- Manual: play one full session on desktop; confirm keyboard-only reachability of the upgrade list.
  Confirm the sync-on and sync-off paths by stopping the api container and reopening the game.

## Phase 2: Progression and prestige

### Outcome

Long-term progression: upgrade trees, collections, milestones, and a prestige ("move to a new
block") that carries permanent Heirlooms. A run has a beginning, a middle, and a reason to restart.

### Included work

- Upgrade tree and milestone definitions.
- Prestige with legacy-monument carry-over: the old block remains standing and Heirlooms come from
  what was left behind. Block traits (sunlight, shade, water, horde density).
- Achievements and postcard collection.
- Save schema v2 plus migration from v1 and its tests.

### Dependencies and risks

- Depends on Phase 1 economy.
- Risk: prestige changes the economy, so existing golden fixtures must be regenerated deliberately
  and the change recorded, not silently overwritten.

### Exit criteria

- A documented 24 h run from a fixed seed reaches a defined milestone state.
- A v1 save loads correctly under v2, and a deliberately corrupted save triggers the rollback path.

### Validation

- Automated: golden fixture for the 24 h run, migration tests, prestige carry-over tests.
- Manual: one prestige cycle played end to end, with the screenshot evidence updated.

## Phase 3: Neighbours (NPC AI)

### Outcome

Solo play against scripted NPC neighbours: deterministic policy agents run the same sim from the
same seed, are scored at fixed horizons, and appear in the scene as ghost replays. Weekly Block
Goals compare your result to theirs.

### Included work

- `packages/policies` with 4–6 personalities (Gatherer, Hoarder, Gardener, Tinkerer, Night Owl),
  each a pure policy function returning actions.
- Difficulty tiers per personality; reproducible runs per seed.
- Horizon scoring (30 min, 2 h, 24 h) and the comparison UI.
- Ghost replay: replay a neighbour's recorded action log against your own scene.
- Horde pressure is included, not optional: gentle zombies wander to the coziest block, so neighbours
  compete for the same visitors. This is a sim rule change and needs its own fixture.
- Run generation and leaderboard in the API; PostgreSQL tables for runs and scores.

### Dependencies and risks

- Depends on the deterministic core from Phase 1 and the economy from Phase 2.
- Risk: policy agents can look stupid if the action space is too small; needs a playtest pass.
- Risk: leaderboard is only fair if every run shares a seed and horizon, so any later economy change
  invalidates stored scores. Version the leaderboard by sim version.

### Exit criteria

- Two runs of the same seed and tier produce identical horizon scores.
- A full leaderboard pass (run generation, score, comparison UI) runs against the containerized stack.
- At least one personality is documented as beating a fresh player on tier 2 within one week.

### Validation

- Automated: determinism tests per policy, snapshot tests for recorded action logs, API tests for
  score calculation, Playwright check of the comparison UI.
- Manual: play one week against three tiers and confirm the ghost replay matches the numbers.

## Phase 4: Cozy polish

### Outcome

The part that makes it cozy: ambience, audio, weather, reduced-motion mode, and the day log as a
readable journal. Scene and audio changes are validated with screenshots and manual listening.

### Included work

- Day/night cycle, weather, rain-on-window, and interior lighting over the sprite diorama.
- Lo-fi ambience with per-session audio opt-in, no autoplay on first load.
- Reduced-motion mode that keeps the sim correct while stopping scene animation.
- Screen-reader labels, visible focus, contrast pass.

### Exit criteria

- Reduced-motion mode passes the same sim tests and is captured in `docs/evidence/`.
- Accessibility pass documented with a manual checklist result, not just automated checks.

### Validation

- Automated: Playwright screenshots, contrast/focus checks, existing sim tests unchanged.
- Manual: accessibility checklist; audio check on headphones and phone speaker; 5-minute mobile fps
  check against the performance budget in `SPEC.md`.

## Phase 5: Accounts, sync, and release readiness

### Outcome

Optional cloud sync with server-side replay validation, deployment of the client and API as
containers, rollback plan, and an independent review of the accumulated diff.

### Included work

- Optional account and per-slot sync; server-side re-tick validation of submitted saves.
- Rate limits, save-blob size cap, `.env` handling in deployment.
- Container images for web and api, published and runnable from podman without the monorepo tooling.
- Rollback: previous image tag retained; migration is forward-only and documented.
- Full accessibility, security, and performance review against `SPEC.md` budgets.

### Dependencies and risks

- Depends on all prior phases; the sync validation depends on the sim being deterministic from Phase 1.
- Risk: forward-only save migrations make rollback of the API harder than rollback of the client;
  document which is safe to roll back independently.

### Exit criteria

- Sync off: the game still plays fully offline. Sync on: a submission that cannot be reproduced by
  re-ticking is rejected with a visible message, and local progress is kept.
- Deployed containers serve the game from a clean podman run; the previous tag can be rolled back.
- Independent review completed with findings resolved or explicitly deferred.

### Validation

- Automated: full local gate, API validation tests, e2e including the rejected-submission path.
- Manual: deploy to a staging host, verify rollback by re-tagging the previous image, confirm
  offline play in a browser with the network disabled.
