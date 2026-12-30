# Project tasks

## Current phase

Phase 0 (Foundation) is implemented and its local gate is green as of 2026-12-30, `main` is pushed to
the public repository, and CI is green on the pushed commit. One Phase 0 acceptance item is still open:
the human sprite-name pass, plus the owner's own browser confirmation of the dev page.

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
    green, `npm run build` green (2026-12-30).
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
    [docs/evidence/golden-run-24h.json](file:///d:/projects/cozy_inc_1/docs/evidence/golden-run-24h.json).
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
    [docs/evidence/phase0-dev-page.png](file:///d:/projects/cozy_inc_1/docs/evidence/phase0-dev-page.png).
    It asserts the documented seed, that ticks advance from the UI's wall clock, the one-hour catch-up,
    draw calls below 10, and that the page prints the fixture canonical state. No API server was
    running during the run.
  - Manual validation still open: the project owner opening the page in a browser and confirming the
    numbers advance offline is the acceptance step; headless evidence alone is not that confirmation.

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
    [docs/evidence/contact-sheet.html](file:///d:/projects/cozy_inc_1/docs/evidence/contact-sheet.html)
    and rewrites the manifest, preserving any row already marked `confirmed`.
  - Automated validation: `tools/check-sprite-counts.ps1` cross-checks populated-cell counts by two
    independent routes — 52 sheets, 0 mismatches. Manifest schema and atlas-build tests come with the
    atlas build itself in Phase 1.
  - Manual validation: a person who can see the sheets flips rows to `confirmed`. The models available
    in this session have no image channel, so nothing here is an observation of what a cell depicts.
    Chosen route (owner, 2026-12-30): the owner confirms rows personally in the review sheet and pastes
    the confirmed rows back into `assets/atlas-manifest.csv`.
  - Dependencies or blockers: no vision channel in this session; the inferred names are placeholders
    until the owner confirms them. Phase 1 may reference names only after a row is `confirmed`.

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
