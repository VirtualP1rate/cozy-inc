# Project tasks

## Current phase

Phase 0 (Foundation) is planned but not authorized. Nothing below is implemented.

- [x] Planning documents created.
  - Scope: `AGENTS.md`, `SPEC.md`, `ROADMAP.md`, `TASKS.md`, `docs/brainstorm.md`.
  - Acceptance criteria: requirements, phase order, and validation are documented; open decisions are recorded rather than assumed.
  - Automated validation: not applicable (documents only).
  - Manual validation: project owner review of the brainstorm and the open questions.
  - Dependencies or blockers: none.

- [ ] Resolve open product decisions.
  - Scope: the items listed under "Unresolved questions" in `SPEC.md`, in particular what "TScan"
    refers to, whether sync/accounts are in the MVP, prestige model, neighbour competition style,
    and the public repository name.
  - Acceptance criteria: each decision is written into `SPEC.md` as a decision, not left open.
  - Automated validation: not applicable.
  - Manual validation: project owner confirms.
  - Dependencies or blockers: blocks Phase 0 CI shape (REST vs typed RPC contract) and the Phase 3
    leaderboard shape.

- [ ] Initialize the repository and container tooling.
  - Scope: `git init`, `main` branch, `.gitignore`, `.env.example`, npm workspaces, tsconfig, lint,
    Vitest, Playwright, `infra/Dockerfile.*`, `compose.yaml`.
  - Acceptance criteria: full local gate runs green on a clean checkout; `podman compose up -d db cache`
    reports both services healthy.
  - Automated validation: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
  - Manual validation: podman machine start and compose healthcheck observation on Windows.
  - Dependencies or blockers: requires approval to implement; needs rootless podman storage
    initialized, which failed a permissions check in the current sandbox.

- [ ] Seeded RNG and golden fixture for the first documented run.
  - Scope: seeded RNG in `packages/sim`, one fixture run recorded in `docs/evidence/`.
  - Acceptance criteria: the fixture reproduces byte-for-byte in both client and API code paths.
  - Automated validation: `npm run test:sim`.
  - Manual validation: none required.
  - Dependencies or blockers: blocked by repo tooling.

## Completed

Move tasks here only after their acceptance criteria and required validation pass. Record skipped
validation and residual risk instead of marking incomplete work done.
