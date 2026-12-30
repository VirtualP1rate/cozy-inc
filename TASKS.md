# Project tasks

## Current phase

Phase 0 (Foundation) is implemented and its local gate is green as of 2026-12-30, `main` is pushed to
the public repository, and CI is green on the pushed commit. Two review rounds have been run over the
Phase 0 work; the fixes from both are applied and the gate is green again on the fixed tree, and the
second round re-check on the fix batch came back with no blocker or should finding left open after the
fixes recorded below. Phase 0 acceptance is down to one open item: the human sprite-name pass. The
dev-page confirmation was completed by the owner on 2026-12-30 (readout recorded under the Playwright
evidence item).

### Review round on the Phase 0 work (2026-12-30)

Two passes over the committed Phase 0 scope: the CodeRabbit CLI local review (`--agent --committed
--base-commit d399fb2`, authenticated as `VirtualP1rate`, `status: review_completed`, 10 findings) and an
independent skeptic pass over the same scope (28 findings: 1 blocker, 12 should, 15 nit). Every finding was
treated as untrusted and checked against the code before anything was changed. No PR exists — the work was
pushed directly to `main` — so hosted review threads and PR status are not applicable for this round.

| Finding | Class | Action |
| --- | --- | --- |
| Both Dockerfiles ran `npm ci` with only the root manifest, so workspace-only dependencies (`three`, `fastify`, the `@cozy/*` links) were never installed. | blocker | Fixed: copy all five workspace `package.json` files before `npm ci`, build order sim → policies → shared → api (api image), sim → shared → web (web image). Both images had never built successfully before this; the fix is confirmed by the empirical builds recorded in the round 2 evidence section. |
| `validateSaveSlot` accepted a slot whose `state` was an empty object, an array, or missing the sim's integer fields. | blocker | Fixed: state must be a non-array object with a non-empty `seed` and every `SIM_INTEGER_FIELDS` field a non-negative integer; `formatVersion` must be an integer no newer than `SAVE_FORMAT_VERSION`; `savedAtTick` integer `>= 0`. Rejection tests added. |
| POST `/api/saves` returned 200 for a rejected save instead of 400. | should | Fixed. |
| `migrateSave` ran the migration list in array order and reported success when the chain never reached `SAVE_FORMAT_VERSION`. | should | Fixed: sorted by `from`, and returns `no migration path to format version N` when the chain does not reach the current version. Test added. |
| Save size cap compared `JSON.stringify` string length (UTF-16 code units) with a byte cap. | should | Fixed: `new TextEncoder().encode(...).byteLength`. |
| The API replay cap was a hardcoded `86400`; the `actions` query broke when Fastify delivered it as an array. | should | Fixed: `MAX_REPLAY_TICKS` exported from `@cozy/shared` and used by the API; the query handler accepts string or array. Test added for the repeated-query form. |
| Grid cells were offset by whole cell counts, so the first column and row stuck out past the camera bounds. | should | Fixed: cells are centered by `(COLS - 1) / 2` and `(ROWS - 1) / 2` cell centers. |
| The camera projected a fixed 800x600 area while the canvas is `100vw x 60vh`, so square cells projected as rectangles; a later window resize never re-fit the drawing buffer. | should | Fixed: `fitCamera()` derives the frustum from the canvas aspect ratio, and a `ResizeObserver` re-fits and re-renders. |
| Compose published Postgres and Redis on all host interfaces (Redis has no auth). | should | Fixed: all four host ports are bound to `127.0.0.1`; service-to-service connections still use `db:5432` / `cache:6379`. |
| CI workflow used the repository default token scope and kept checkout credentials. | should | Fixed: workflow-level `permissions: contents: read` and `persist-credentials: false`. |
| `playwright.config.ts` used `reuse`, which Playwright 1.49 does not read. | should | Fixed: `reuseExistingServer`. |
| Page asserted nothing about draw calls being non-zero, and the printed fixture run did not include the fixture's recorded actions. | should | Fixed: the page replays the fixture's three tidy actions, and the e2e asserts `#fixture` equals the committed fixture plus at least one draw call. The assertion failed on the first run of the fix batch and passes now. |
| Hardcoded `1000` ms and `3600` in the UI duplicated tunables; the policy threshold hardcoded `60`. | should | Fixed: derived from `TUNABLES` (`TICK_MS`, `CATCH_UP_TICKS`, `FIXTURE_TICKS`, `TUNABLES.tidyClearMilli / 2`); values and outcomes unchanged. |
| Author-specific `file:///d:/projects/cozy_inc_1/...` links in `README.md` and `TASKS.md`. | nit | Fixed: repository-relative links. |
| `role="status" aria-live="polite"` announced every tick. | nit | Fixed: removed from `#hud`. |
| Perf budget of 150 ms for the documented 24 h run was flaky on this machine. | nit | Fixed: loosened to 1000 ms (test-only). |
| `.prettierignore` and `.dockerignore` missing. | nit | Fixed: added. |

False positives that were checked and not "fixed": the e2e `>=` catch-up assertion is required (the tick
already advanced before the click); Fastify's `bodyLimit` being larger than `MAX_SAVE_BYTES` is the intended
ordering so the app rule rejects the blob; `packages/sim` is provably free of `Math.random`, `Date`, DOM,
network and clock; the `>>> 0` RNG and the `hashSeed` non-negative result are reproducible; a negative
`dtTicks` runs zero iterations.

Nits recorded as follow-ups rather than fixed here: root-level configs (`playwright.config.ts`,
`vitest.config.ts`, `e2e/*`) are in no tsconfig so typecheck never covers them; no base-image digest
pinning and no `HEALTHCHECK` in the Dockerfiles; compose `depends_on` for web is `service_started`; nginx
runs as root; compose maps the nginx container to the Vite dev port 5173; `npm run dev:api` needs `dist` on
a clean checkout; the e2e `#tick` check right after `page.goto` is timing-sensitive; committed screenshots
are written but never compared; `drawCalls()` is per-render (`autoReset`).

### Review round 2 on the fix batch (2026-12-30)

Two passes over the round 1 fix batch: the CodeRabbit CLI local review (`--agent --uncommitted
--include-untracked`, `status: review_completed`, 2 findings) and the same skeptic pass re-run against
the working tree (19 findings: 1 blocker, 7 should, 11 nit). Every finding was checked against the code
before anything was changed. No PR exists, so hosted review threads and PR status are not applicable.

| Finding | Class | Action |
| --- | --- | --- |
| The round 1 Dockerfile row claimed podman builds that the file did not record. | blocker | Fixed by recording the actual builds below. Both images built successfully after the fix. |
| `validateSaveSlot` checks every integer field before any migration can add one, so an older-format save legitimately missing a field is rejected rather than migrated; `migrateSave` also has no production caller yet. | should | Not fixed in Phase 0: `MIGRATIONS` is empty at v1 and the load path is Phase 1 work. Recorded as a Phase 2 ordering requirement, not as completed acceptance. |
| `seedHash` was validated as an integer but never recomputed from `seed`, so a disagreeing pair was accepted and canonicalized. | should | Fixed: `stateError` now rejects a stored hash the seed does not produce, so a replay from the seed alone reproduces the stored run. Test added. |
| `state.tick` and `savedAtTick` were unbounded, which makes the 32-bit `Math.imul` wrap in the RNG reachable (tick `2^32` and tick 0 roll identically). | should | A horizon bound was added, then removed on review: SPEC defines no save lifetime, so bounding the stored tick by the replay horizon would reject a legitimate long-running save permanently. Owner decision (2026-12-30): no stored-save lifetime rule. The `Math.imul` wrap at `2^32` is recorded as an open question; `MAX_REPLAY_TICKS` keeps its single documented meaning, the replay-request length limit. |
| `SIM_INTEGER_FIELDS` is a hand-maintained copy of the sim shape with no compile-time link. | should | Fixed with a guard test that validates every key `createState` produces, so a new sim field cannot slip past validation. |
| The seed-hash check makes `hashSeed` part of the save-format contract, and validation runs before migration, so a future change to the hash function would reject existing v1 saves instead of migrating them. | should (documentation) | Recorded, not settled in code: `hashSeed` is frozen for format v1, and changing it requires a v2 migration. Needs an owner decision before Phase 2 registers any migration. |
| `apps/web` hardcoded `86400` and a literal copy of the fixture's three actions. | should | Partially fixed: `FIXTURE_TICKS` now uses `MAX_REPLAY_TICKS` from `@cozy/shared`. The action list stays a literal copy of `docs/evidence/golden-run-24h.json`; the e2e `#fixture` assertion is the drift check, and the fixture JSON was not imported into the client bundle. |
| Catch-up is still uncapped and the documented configured horizon (default 12 h) has no configuration point after `COZY_OFFLINE_HORIZON_HOURS` was removed as dead config. | should | Not fixed: the cap is Phase 1 work. Owner decision (2026-12-30): leave it as Phase 1 work and record the missing knob as a blocker, so `.env.example` does not advertise a variable nothing reads. |
| The perf test asserted 1000 ms, so it no longer enforced the documented 150 ms acceptance budget. | should | Fixed: restored to 150 ms. Measured here: 8 ms cold, 3.8 ms warm best of 20, and the three fixture tests ran 24 ms in the gate run. The residual risk is shared-CI jitter, recorded as a blocker rather than by loosening a documented acceptance check. |
| The no-migration-path branch returned the rejected slot and ignored `previous`, contradicting the rollback contract. | should | Fixed: rolls back to `previous` when one exists, so the recovery prompt has something to show. Tests added for both branches. |
| The size-cap comment said blobs are rejected before anything is written, but the cap measured re-serialized JSON after field checks. | nit | Fixed: the byte cap is now the first check in `validateSaveSlot`. This changed observed behavior: a 10 MB seed previously failed on field validation, now it fails on the cap. |
| `tools/check-fixture.mjs` claimed a field-by-field comparison while using `JSON.stringify` equality. | nit | Fixed: comment corrected to say the object comparison is key-order dependent. |

Nits checked and skipped with reasons: the e2e `>=` catch-up assertion is required; `draws >= 1` is a
smoke check, not the sprite-layer budget, and is already recorded as Phase 1 work; the hardcoded 3600 in
the e2e stays because a test that asserts the page should not import the page's constants; `#tick == "0"`
right after `page.goto` is timing-sensitive and already recorded; `content-length` was not added because
the documented rule is the canonicalized size; unknown extra keys are accepted and dropped by
`canonicalState` by design; `savedAtTick` is not compared with `state.tick` because a slot may be written
at a different horizon than the run it records; devDependencies in the runtime stage, no digest pinning,
no `HEALTHCHECK`, nginx as root, and the untypechecked root configs are already recorded as follow-ups;
an empty `?ticks=` query resolves to 0 ticks rather than the documented default, left as is because the
route treats the constant as a limit.

Validation actually observed after this batch (2026-12-30, run outside the sandbox where required):
`npm run lint` green, `npm run typecheck` green, `npm run test` 25 tests across 6 files green (shared 11,
api 4, sim 4, golden fixture 3, policies 2, web 1), `npm run build` green (16 modules, 467.65 kB,
117.95 kB gzipped), `node tools/check-fixture.mjs` reports a match, `npm run e2e` passed in 5.4s and
regenerated `docs/evidence/phase0-dev-page.png`. The two failures found during this batch were the
size-cap tests, which now have to assert the cap before the seed-hash check; both pass.

Podman image builds for the Dockerfile fix (outside the sandbox, 2026-12-30):
`podman build -f infra/Dockerfile.api -t cozy-inc-api-review .` → `localhost/cozy-inc-api-review:latest`
(`8644d4d795cb`), `podman build -f infra/Dockerfile.web -t cozy-inc-web-review .` →
`localhost/cozy-inc-web-review:latest` (`5295543fdce0`). Before the fix both failed: the api image at the
`@cozy/shared` build with `Cannot find module '@cozy/sim'`, the web image with
`ERR_MODULE_NOT_FOUND: /app/apps/web/node_modules/vite/dist/node/cli.js`.

Blockers and checks not performed for this round: no CI step builds the images, so the Dockerfile fix is
guarded only by a manual build; the documented 150 ms budget is measured on a shared CI runner and could
flake; root-level configs (`playwright.config.ts`, `vitest.config.ts`, `e2e/*`, `tools/*.mjs`) are in no
tsconfig so typecheck never covers them; `npm run dev:api` needs `dist` on a clean checkout; the two
owner-only acceptance steps: the sprite-name confirmation is still open, and the dev-page confirmation
was completed by the owner on 2026-12-30 (see the Playwright evidence item).

### Review round 3 on the round 2 fixes (2026-12-30)

CodeRabbit CLI over the same tree (`--agent --uncommitted --include-untracked`,
`status: review_completed`, 2 findings), checked against the code before acting.

| Finding | Class | Action |
| --- | --- | --- |
| The rollback tests compared only `canonicalState(state)`, so a regression returning the older input slot with `rolledBack: true` would still pass. | nit | Fixed: both rollback tests now compare the whole returned slot with `previous`, which covers `formatVersion`. |
| Bounding stored `state.tick` and `savedAtTick` to `MAX_REPLAY_TICKS` asserts a save lifetime SPEC does not define, and since a tick never decreases the rejection is permanent for any save that passes the horizon. | should (major) | Fixed by removing the two stored-save horizon checks, per the project owner's decision on 2026-12-30. `MAX_REPLAY_TICKS` keeps its documented meaning as the 24 h horizon; the API clamps a replay request to it and the client's fixture run is recorded against it, and validation does not enforce it as a save lifetime. The `Math.imul` wrap past `2^32` is left as an open question, not settled in code. |

Validation re-run after these two edits (2026-12-30): `npm run lint` green, `npm run typecheck` green,
`npm run test` 24 tests across 6 files green (the horizon test was removed with the reverted bounds),
`npm run build` green, `node tools/check-fixture.mjs` reports a match, `npm run e2e` passed and
regenerated `docs/evidence/phase0-dev-page.png`.

Round 4 review over the final tree is recorded below.

Round 4 (CodeRabbit CLI, `--agent --uncommitted --include-untracked`, `status: review_completed`) returned
**0 findings** over `TASKS.md`, `packages/shared/src/index.ts`, `packages/shared/test/migration.test.ts`.

Independent skeptic re-verification of the final tree (2026-12-30, the same reviewer as round 1):

- No blocker remained beyond the recorded blockers (no CI step builds the images; the 150 ms budget is
  measured on a shared runner). The horizon revert was confirmed correct and complete: no bound on a
  stored save's tick remains anywhere, and `MAX_REPLAY_TICKS` is used only as the API request clamp.
- Confirmed sound: the seed-hash check (`hashSeed` returns a `>>> 0` value, so the fixture hash
  1088837420 is consistent); size-cap-first ordering matches the documented "rejected before anything is
  written" behavior and changes no documented behavior; `packages/sim` is provably pure and no sim rule
  is duplicated in `apps/*`.
- One nit, fixed: the `MAX_REPLAY_TICKS` comment and the `TASKS.md` wording contradicted the owner
  decision by still describing a save-lifetime bound. Reworded in both places.
- One documentation item recorded, not fixed: `hashSeed` is now part of the save-format contract and
  validation runs before migration, so a future change to it would reject existing v1 saves instead of
  migrating them. Needs an owner decision before Phase 2 registers a migration.
- Rejected as false positives during this pass: the e2e `>=` catch-up relaxation, Fastify `bodyLimit`
  above `MAX_SAVE_BYTES`, a negative `dtTicks` (runs zero iterations), the `seedHash` integer check being
  redundant with the hash check, and `JSON.stringify` throwing on `BigInt` (unreachable through
  `JSON.parse`).

Gate re-run on the final tree after those wording edits (2026-12-30): `npm run lint` green, `npm run
typecheck` green, `npm run test` 24 tests across 6 files green, `npm run build` green, `node
tools/check-fixture.mjs` reports a match, `npm run e2e` passed and regenerated
`docs/evidence/phase0-dev-page.png`. Both review passes are now at zero actionable findings.

### Completed in Phase 0

- [x] Resolve the sandbox boundary for `node` and `podman`.
  - Scope: run these outside the sandbox; keep file edits, lint, typecheck and test collection inside
    where possible.
  - Validation actually observed on 2026-12-30: `node` (v22.23.5) and `podman` (6.2.0, machine `wsl`
    running) both work outside the sandbox. Package-installing `npm` commands and any `node`/`podman`
    invocation are run there; prettier/eslint were run in the same outside-sandbox gate because they
    execute through `node`.
  - Blocked in the sandbox (still true): `node.exe` lives outside the workspace, and podman cannot read
    `C:\Users\Dustin\AppData\Roaming\containers` or reach the machine socket.

- [x] Initialize the repository tooling.
  - Delivered: npm workspaces (`apps/web`, `apps/api`, `packages/sim`, `packages/policies`,
    `packages/shared`), strict `tsconfig.base.json`, ESLint flat config, Prettier, Vitest, Playwright,
    `infra/Dockerfile.api`, `infra/Dockerfile.web`, `compose.yaml` (web, api, db, cache with
    healthchecks and named volumes), `.env.example`, `.github/workflows/ci.yml`.
  - Automated validation: `npm run lint` green, `npm run typecheck` green, `npm run test` 16 tests
    green, `npm run build` green (2026-12-30, before the review round). Re-run after the review fixes:
    25 tests green, gate green again — see the round 2 evidence section.
  - Issues the gate found and how they were fixed: cross-package `paths` conflicted with `rootDir` in
    the build configs, so build configs now resolve `@cozy/sim` through the workspace symlink with
    `declaration` enabled; ESLint was linting build output, so `**/dist/**` is ignored and
    `tools/**/*.mjs` gets its globals declared; `@types/node` was missing from devDependencies.
  - Manual validation: `podman compose up -d db cache` started both services and both healthchecks
    reported healthy — `pg_isready` accepting connections, `redis-cli ping` → `PONG`.

- [x] Seeded RNG and golden fixture for the first documented run.
  - Delivered: integer-only seeded RNG keyed by `(seedHash, tick)` in `packages/sim`, tunables in one
    data module, `tick`, `applyAction`, `run`, canonical serialization.
  - The documented run: seed `cozy-1`, 86400 ticks, tidy at ticks 1000/30000/60000, recorded at
    [docs/evidence/golden-run-24h.json](docs/evidence/golden-run-24h.json).
    Regenerate deliberately with `npm run fixture`; a rule change must be recorded, not silently
    overwritten.
  - Automated validation: `npm run test:sim` 7 tests green, `node tools/check-fixture.mjs` reports a
    match, and the client and API paths both reproduce the fixture byte-for-byte.
  - Note recorded during validation: the API run route replays an action-free run unless the recorded
    action ticks are passed, so `GET /api/runs/:seed` now accepts an optional `actions` list; the
    parity test compares against the fixture with those actions. The Fastify body limit is set above
    the app-level save cap so `MAX_SAVE_BYTES` in `@cozy/shared` is the rule that rejects a large blob.
  - Test fix recorded: the policy test now applies the policy's actions through `applyAction` in
    `packages/sim` rather than mutating state itself, so the replay path and the direct path agree.

- [x] Playwright evidence for the Phase 0 page.
  - Automated validation: `npm run e2e` passed; the committed screenshot is
    [docs/evidence/phase0-dev-page.png](docs/evidence/phase0-dev-page.png).
    It asserts the documented seed, that ticks advance from the UI's wall clock, the one-hour catch-up,
    at least one draw call and fewer than 10, and that the page prints the fixture canonical state
    (the run is replayed with the fixture's three recorded tidy actions, so the assertion can fail — it
    did, on the first pass, when the page replayed an action-free run). No API server was running during
    the run. The committed screenshot is regenerated by every run, so it is evidence a reviewer looks at,
    not a value the test compares.
  - Manual validation: completed by the project owner on 2026-12-30 by opening
    http://localhost:5173/ in a browser. The numbers advance offline with no API server running; the
    readout the owner recorded was seed `cozy-1`, tick `39639`, comfort `0.079`, calm `10.225`,
    visitors `442`, draw calls `1`, and the fixture line matching the committed canonical state.
    Cross-checked against the sim by replaying the documented seed to that tick with no actions: litter
    15470, comfort 79 milli, calm 10225, visitors 442 — the page's values agree exactly, which confirms
    the UI path is reading the sim rather than computing its own numbers. The page's own run is
    action-free, so it does not equal the fixture line (that line replays the fixture's three tidy
    actions); at the same tick with the actions up to it the sim gives comfort 0.080 / calm 10.838.
    Note on the HUD wording: "no server is running" refers to the API backend, not the page — the page
    was served by the Vite dev server at the time of the readout.

### Still open in Phase 0

- [x] Create the public GitHub repository `cozy-inc` and push `main`.
  - Scope: remote setup only; `git init` and the commits were already done locally. Authorized by the
    project owner on 2026-12-30 with the existing commit identity `Dustin <dustin@local>`.
  - Acceptance criteria: `main` is pushed and the repo is public; no secrets or `.env` in the tree.
  - Automated validation: `git status --short` clean before push (confirmed). `main` pushed to
    `https://github.com/VirtualP1rate/cozy-inc` and the CI gate is green on the pushed commit — run
    `52693274606`, job `gate`, 56s, all steps passed (lint, typecheck, test, build, test:sim,
    Playwright e2e, fixture check).
  - Manual validation: repo visibility confirmed on GitHub by the owner.
  - CI annotation from the first run: `actions/checkout@v4` and `actions/setup-node@v4` were pinned to
    the deprecated Node 20 runtime line, so the workflow now uses `@v5`. Confirmed green on the bump
    commit — run `52694141930`, job `gate`, 39s, no deprecation annotation.
  - Review-round commit: `33b7fa9` (26 files, +518/-77) pushed to `main` on 2026-12-30. CI green — run
    `52777152661`, job `gate`, 49s, all steps passed. The run for the preceding commit `28e1be2`
    (`52694649719`) is also success. No PR exists for this work, so hosted PR review state and review
    threads are not applicable; CI is the remote gate.
  - Geometry-pass commit: `301eada` (6 files, +1064/-8) pushed to `main` on 2026-12-30. Local gate green on
    the pushed tree — lint, typecheck, `test` (24 tests, 6 files), build, `node tools/check-fixture.mjs`
    (`fixture matches: cozy-1 at 86400 ticks`), Playwright e2e (1 passed). CI green — run `52792182223`,
    job `gate`, 52s, all steps passed; the record commit `9386786` is green too — run `52792716856`, job
    `gate`, 1m19s. The `docs/evidence/sprite-geometry.csv` and `sprite-review-pack.md`
    files are committed as validation evidence; the PowerShell tools remain outside the lint gate's file
    types, so they are checked by running them, not by ESLint/Prettier.
  - Environment note recorded during the push: the `gh` token lacks the `workflow` scope for OAuth-app
    pushes, so a push containing `.github/workflows/ci.yml` is rejected over HTTPS. It succeeded over
    SSH with the registered key `C:/Users/Dustin/.ssh/id_ed25519`, offered explicitly because
    `~/.ssh/config` forces the `jarvis_ed25519` identity for all hosts (`IdentitiesOnly yes`), which
    GitHub rejects. Future pushes need the same explicit identity, or the ssh config needs a GitHub
    `Host github.com` block — a change to personal config, so it was not made here.

- [ ] Confirm the sprite cell names (human step).
  - Scope: `assets/atlas-manifest.csv` holds 534 populated cells. A first pass
    (`tools/infer-naming.ps1`) assigned placeholder names and categories from measurement only —
    palette cluster, 8x8 shape signature, fill fraction — and every row is `status inferred`.
    `tools/contact-sheet.ps1` regenerates the review sheet
    [docs/evidence/contact-sheet.html](docs/evidence/contact-sheet.html)
    and rewrites the manifest, preserving any row already marked `confirmed`.
  - Automated validation: `tools/check-sprite-counts.ps1` now cross-checks populated-cell counts by three
    independent routes — the analysis log, the manifest, and the geometry pass — and compares only the
    inventory's sample rule: `sheets checked: 52, mismatches: 0`. Manifest schema and atlas-build tests
    come with the atlas build itself in Phase 1.
  - Geometry pass (measurement only, `tools/sprite-geometry.ps1`, 2026-12-30): per-cell fill, bounding box,
    aspect, component count, mirror symmetry, baseline contact, colour, silhouette signature, shape class,
    and family id, written to `docs/evidence/sprite-geometry.csv` and
    [docs/evidence/sprite-review-pack.md](docs/evidence/sprite-review-pack.md). It found 353 shape
    families, 18 of them covering 3 or more cells (154 cells total), so a confirmation can be applied to a
    whole family at once. One family of 78 cells is a coverage group (all-ones signature — every solid
    silhouette) and cannot be confirmed as a single shape.
  - Two definitions of "populated" disagree by 23 cells: the inventory's sample rule counts 534, the
    whole-cell rule counts 557. The inventory keeps the sample rule so committed numbers stay comparable;
    the 23 differing cells are recorded as atlas gaps in the review pack. Those cells are not in the
    manifest, so they cannot be confirmed through it. Decided by the owner on 2026-12-30: whole-cell
    packing, sample-rule naming, gaps packed but unnamed, committed inventory unchanged at 534.
  - Manual validation: a person who can see the sheets flips rows to `confirmed`. The models available
    in this session have no image channel (retested on a second model on 2026-12-30; both return only
    image metadata), so nothing here is an observation of what a cell depicts.
    Chosen route (owner, 2026-12-30): the owner confirms rows personally in the review sheet and pastes
    the confirmed rows back into `assets/atlas-manifest.csv`.
  - Dependencies or blockers: no vision channel in this session; the inferred names are placeholders
    until the owner confirms them. Phase 1 may reference names only after a row is `confirmed`.
    Resolved blocker (owner, 2026-12-30): the atlas occupancy rule is whole-cell packing with sample-rule
    naming, so the atlas carries 557 cells while the manifest keeps its 534 named rows and the 23 gap cells
    stay packed but unnamed. Game code may not reference a gap cell by name. Whether gaps should be named
    at all is still open — a sub-10-ink-pixel threshold was proposed, not adopted.

- [ ] Open question: save lifetime and the 32-bit tick wrap.
  - `permilleAt` folds the tick with `Math.imul`, so a state recorded at tick `2^32` rolls identically to
    tick 0. Nothing in SPEC bounds a save's tick, so validation accepts such a state.
  - Decided by the project owner on 2026-12-30: no stored-save lifetime rule and no validation shortcut
    using the replay horizon. If a run boundary is introduced it must be a documented rule with its own
    golden-fixture test.
  - Validation: not validated as a rule; recorded as open.

## Completed

- [x] Planning documents created: `AGENTS.md`, `SPEC.md`, `ROADMAP.md`, `TASKS.md`,
  `docs/brainstorm.md`, `.gitignore`, `README.md`. Committed as `369607d`.
  - Validation: documents only; no automated gate applies. Manual review by the project owner is the
    acceptance step, and it is what settled the decisions below.

- [x] Product and architecture decisions recorded in `SPEC.md`.
  - Decided: TypeScript throughout (the earlier "TScan" was a typo), sync and accounts in the MVP,
    legacy-monument prestige, horde pressure included as a sim rule, mid-poly isometric diorama,
    public repo named `cozy-inc`, self-owned AI-generated sprite art committed as source with no
    license or attribution obligation.
  - Validation: confirmed by the project owner. Still open: whether Heirloom effects are multipliers
    or action unlocks, per-slot versus per-account Block Goals, the audio source, and repo hosting.

- [x] Sprite inventory and validation harness.
  - Committed: 52 sheets and `tiny-swords.zip`, `docs/assets.md`, `tools/analyze-sprites.ps1`,
    `tools/contact-sheet.ps1`, `tools/check-sprite-counts.ps1`, `assets/atlas-manifest.csv`,
    `docs/evidence/sprite-analysis.txt`, `docs/evidence/contact-sheet.html`.
  - Validation: `tools/check-sprite-counts.ps1` green (52 sheets, 0 mismatches). Content claims are
    measurements only; see the open item above.
