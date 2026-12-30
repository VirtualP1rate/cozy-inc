# Project tasks

## Current phase

Phase 0 (Foundation) is planned but not authorized. Nothing below is implemented.

- [ ] Create the public GitHub repository `cozy-inc` and push `main`.
  - Scope: remote setup only; `git init` and the first docs commit are already done locally.
  - Acceptance criteria: `main` is pushed and the repo is public; no secrets or `.env` in the tree.
  - Automated validation: `git status --short` clean before push.
  - Manual validation: repo visibility confirmed on GitHub.
  - Dependencies or blockers: needs authorization to publish. Commit identity is currently
    `Dustin <dustin@local>` (set repo-locally); confirm the address before pushing.

- [ ] Resolve the sandbox boundary for `node` and `podman`.
  - Scope: approve running these outside the sandbox, or add the denied paths to the sandbox allowlist.
  - Acceptance criteria: `node --version` and `podman --version` succeed, and
    `podman compose up -d db cache` starts both services healthy.
  - Automated validation: not applicable.
  - Manual validation: one compose start observed on Windows with both healthchecks green.
  - Dependencies or blockers: in the sandbox, `node.exe` is outside the workspace (Access is denied),
    and podman cannot read `C:\Users\Dustin\AppData\Roaming\containers` nor reach the machine socket.
    Running outside the sandbox works today: podman 6.2.0, `podman-machine` (wsl) currently running.
    All other steps (lint, typecheck, tests, build) should stay sandboxed where they can.

- [ ] Initialize the repository tooling.
  - Scope: npm workspaces, tsconfig, ESLint, Prettier, Vitest, Playwright, `infra/Dockerfile.*`,
    `compose.yaml` with `web`, `api`, `db`, `cache`, healthchecks, named volumes, rootless podman.
  - Acceptance criteria: full local gate runs green on a clean checkout; `podman compose up -d db cache`
    reports both services healthy.
  - Automated validation: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
  - Manual validation: compose start and healthcheck observation.
  - Dependencies or blockers: needs approval to implement; depends on the sandbox boundary above.

- [ ] Seeded RNG and golden fixture for the first documented run.
  - Scope: seeded RNG in `packages/sim`, one recorded fixture run stored under `docs/evidence/`.
  - Acceptance criteria: the fixture reproduces byte-for-byte through both the client and API paths.
  - Automated validation: `npm run test:sim`.
  - Manual validation: none required.
  - Dependencies or blockers: blocked by the repo tooling.

## Completed

- [x] Planning documents created: `AGENTS.md`, `SPEC.md`, `ROADMAP.md`, `TASKS.md`,
  `docs/brainstorm.md`, `.gitignore`, `README.md`. Committed as `369607d`.
  - Validation: documents only; no automated gate applies. Manual review by the project owner is the
    acceptance step, and it is what settled the decisions below.

- [x] Product and architecture decisions recorded in `SPEC.md`.
  - Decided: TypeScript throughout (the earlier "TScan" was a typo), sync and accounts in the MVP,
    legacy-monument prestige, horde pressure included as a sim rule, mid-poly isometric diorama,
    public repo named `cozy-inc`.
  - Validation: confirmed by the project owner. Still open: asset pipeline and licensing, whether
    Heirloom effects are multipliers or action unlocks, and per-slot versus per-account Block Goals.
