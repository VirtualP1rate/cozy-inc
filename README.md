# Cozy Inc.

A cozy incremental browser game. You tidy a block in a mild apocalypse; comfort produces Calm;
scripted NPC neighbours run the same deterministic sim from the same seed and you race them across
fixed horizons. Solo, no real-time multiplayer.

Planning and requirements live in the repo:

- [SPEC.md](SPEC.md) — requirements and acceptance criteria
- [ROADMAP.md](ROADMAP.md) — phase order and exit criteria
- [TASKS.md](TASKS.md) — current work and validation status
- [docs/brainstorm.md](docs/brainstorm.md) — concept ideas
- [AGENTS.md](AGENTS.md) — working rules for AI-assisted work

Phase 0 is in place: the deterministic sim core, a golden fixture run, the containerized backing
services, and a dev page that ticks the sim and renders an empty block. The sprite atlas, the economy,
and the scene itself are Phase 1. Setup and commands are documented in `AGENTS.md`.
