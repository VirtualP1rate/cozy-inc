# Brainstorm: what Cozy Inc. is

Concept exploration, 2026-12-29. Ideas here are candidates, not requirements; the settled version
lives in `SPEC.md`.

## Tone

The apocalypse already happened and it turned out to be mild. Zombies are not a threat, they are
houseguests: slow, confused, unbothered, slightly messy. You are the only one still tidying.
Nothing can be lost. There is no combat, no death, no timer. The feeling is a rainy afternoon with
the kettle on and something steadily climbing.

Rules of the tone that constrain design:

- Every mechanic must be expressible as care or tidiness, not as threat.
- Numbers going up should be visible in the scene, not only in a panel.
- No mechanic can punish the player for being away; absence is the point of an incremental.

## Concept directions

### A. Caretaker (recommended)

You inherit a rundown homestead on a quiet block. Zombies wander in, drop litter, knock over pots.
Comfort — tidiness, light, plants, quiet — generates Calm per tick. Calm buys upgrades; upgrades
unlock automation where tamed zombies do the chores themselves.

Why it works: the cozy verb (tidy, water, light) and the incremental verb (produce, upgrade,
automate) are the same verb here, so the loop has no seam. The scene improving is literally the
production rate improving.

### B. Homestead with a day-night economy

A cabin you upgrade while zombies shuffle outside. Income is gated by ambience: long quiet hours at
night, short busy days. Cozier rooms attract more visitors, and visitors change the mix of what you
produce.

Strong atmosphere, weaker incremental feel — day/night gates idle progress, which fights the genre.
Best folded into A as an ambience modifier rather than the core loop.

### C. Graveyard shift (idle shop)

A small business staffed by friendly zombies: a kettle stall, a lost-and-found, a reading corner.
Automation comes from hiring. Clear incremental structure, but the care angle becomes management
rather than place, and there is no diorama worth looking at.

### D. Gentle auto-battler

Collect and upgrade zombie "pets" that do chores for you. Adds collection and randomness; risks
pulling the game toward combat, which the tone forbids. Keep as a possible later layer (pets as
automation units), not the base game.

## Recommended shape

Direction A as the base, B's day/night ambience as a modifier, C's staffing as the automation
tier, and D's collections as the long-term reward. One loop:

```mermaid
flowchart LR
  chore["Chores you do by hand"] --> comfort["Comfort score"]
  comfort --> calm["Calm per tick"]
  calm --> upgrades["Upgrades"]
  upgrades --> crew["Tamed zombie crew"]
  crew --> automation["Automation (runs while away)"]
  automation --> comfort
  comfort --> milestones["Milestones"]
  milestones --> prestige["Move to a new block"]
  prestige --> heirlooms["Permanent Heirlooms"]
  heirlooms --> comfort
```

## Incremental systems

Currencies:

- Calm — soft currency, produced passively from Comfort. The main number.
- Compost — production resource: litter collected from visitors becomes compost, compost feeds the
  garden, the garden feeds Comfort. This gives a visible production chain rather than a flat counter.
- Tidbits — earned from quests and collections, spent on cosmetics and heirlooms. Never produced
  passively, so it stays a reward rather than a rate.

Production chain: Litter to Compost to Soil to Garden to Comfort to Calm. Each link is upgradeable,
and each link has a bottleneck, so which link you upgrade is a real choice.

Automation tiers (the genre's core ladder):

1. Manual — you click chores.
2. Auto-broom — one chore runs without input.
3. Crew — tamed zombies do chores; capacity grows with how cozy the block is.
4. Fully automated — the block runs while the tab is closed, up to the offline cap.

Prestige: "move to a new block". Two candidate models, still open:

- Reset model: the run is wiped and you start a new block with Heirlooms. Familiar, easy to tune.
- Legacy model: your old block stays standing as a monument, and Heirlooms come from what you left
  behind. More charming, and it gives NPC neighbours a world to walk through.

Block traits for the next run: sunlight, shade, water access, horde density, distance to the road.
Traits change which links in the chain are cheap, so prestige is not just a multiplier.

Determinism: every run is `seed + state`. Seeded RNG only, no wall-clock inside the sim. This is
what makes offline progress, ghost replays, and fair NPC comparison possible. Keep it that way.

## Playing against NPC AI (solo, no real-time multiplayer)

Neighbours are scripted policy agents running the same deterministic sim from the same seed. Nobody
is ever online at the same time; you race recorded runs.

Policy personalities (pure functions over sim state, no hidden knowledge):

- Gatherer — maximizes collected litter, ignores comfort quality.
- Hoarder — stockpiles, converts late, strong late game.
- Gardener — invests early in the garden link, weak early, strong by 24 h.
- Tinkerer — prioritizes automation tiers over comfort.
- Night Owl — plays the day/night ambience modifier hard.

Competition layers, cheapest first:

1. Block Goals: fixed horizons (30 min, 2 h, 24 h) on the same seed. Same start, same rules, so the
   comparison is honest. Weekly reset.
2. Ghost replay: the neighbour's recorded action log is replayed into your scene as a translucent
   version of their block. This is what makes the leaderboard feel like a place rather than a table.
3. Horde pressure: gentle zombies wander to the coziest block on the shared block-row. Your
   neighbours can pull your visitors, and you can pull theirs. Adds real tension without combat; it
   is a sim rule change, so it needs its own fixture before it is added.

Difficulty tiers per personality so a fresh player can always beat tier 1 and tier 3 is a stretch.

Why this is cheap to build: the policies sit on top of the existing sim, and the leaderboard is just
scored runs of a pure function. No matchmaking, no presence, no sockets required for MVP.

## Scene and art

- Mid-poly isometric diorama of one block: a homestead, a garden, a fence, a road, three or four zombie
  visitors moving slowly. Warm palette, soft shadows, enough detail that a visibly tidier block reads
  as tidier at a glance.
- Day/night tint and weather driven by the sim's ambience state, not by a shader timer.
- Reduced-motion mode: scene freezes, numbers keep running. The sim must be correct in both modes.
- Audio: kettle, rain, distant traffic, a lo-fi bed. Off by default until the player opts in.
- Draw-call budget under 300 for MVP, which pushes instancing for visitors and a single shared
  material set.

## Architecture

- Deterministic `packages/sim` shared by client and API: state schema, `tick`, `action`, seeded RNG.
- `packages/policies` for NPC agents, `packages/shared` for save schema and migrations.
- Client: Vite + three.js, local-first IndexedDB, playable with no server.
- API: Fastify on Node; run generation, horizon scoring, optional sync, leaderboard. PostgreSQL for
  runs and saves, Redis for the leaderboard cache.
- Containerized with podman: `web`, `api`, `db`, `cache` in `compose.yaml`, rootless, no
  docker-specific features. Client build stays static so it can be hosted anywhere.

```mermaid
flowchart TD
  web["apps/web — Vite + three.js"] --> sim["packages/sim (pure, seeded)"]
  web --> db_local["IndexedDB (local-first)"]
  web --> api["apps/api — Fastify"]
  api --> sim
  policies["packages/policies (NPC agents)"] --> sim
  api --> postgres["PostgreSQL"]
  api --> redis["Redis"]
  sync["Optional cloud sync + replay validation"] --> api
```

Resolved: the stack is TypeScript end to end, `packages/shared` carries types and the save schema, and
the API is plain REST plus WebSocket, so the client has no RPC dependency to carry.

## Testing and validation angles

- Golden fixtures: one recorded 24 h run, reproduced byte-for-byte, tested through both the client
  and API paths.
- Determinism: same seed and state in, same state out, across processes.
- Offline catch-up: 8 h elapsed matches a tick-by-tick run within tolerance; duplicate loads do not
  double-credit.
- Save migration: v1 to v2, plus the corrupted-save rollback path.
- Policy snapshots: recorded action logs per personality per tier.
- E2E plus screenshots for the scene, panel, empty states, and reduced-motion mode.

## Risks worth naming

- Number tuning locks in early; keep tunables in one data module so the economy can change without
  touching sim logic or invalidating fixtures silently.
- Performance on mobile GPUs is the widest unknown and cannot be verified until a scene exists.
- NPC policies can look foolish if the action space is small; needs a playtest before tiers are
  declared "fair".
- Any economy change invalidates stored leaderboard scores; version the leaderboard by sim version.
- Windows podman rootless storage currently fails a permissions check in the sandbox; needs a real
  terminal run before compose can start.
