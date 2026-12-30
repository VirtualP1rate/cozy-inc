# Project specification

## Problem

Incremental games measure progress in numbers, and the cozy-game genre measures it in care.
Cozy Inc. combines them: progress is the amount of calm you can produce for a household of
slow, harmless zombies. There is no combat, no fail state, and no time pressure; the reward is
the number climbing and the scene becoming visibly nicer.

The gap this addresses: browser incrementals usually have no scene worth looking at, and cozy
games usually have no long-term progression loop. A single-player, deterministic, seed-based
loop also makes offline competition against scripted NPC neighbours possible without real-time
multiplayer, which keeps the scope small enough for one developer.

## Users

- Primary: a player in a desktop or mobile browser, playing in short sessions (5–15 minutes)
  between longer idle periods.
- Secondary: a player who leaves the tab open for hours and expects the game to keep producing.
- Constraints: no install, no account required to play, playable on mid-range mobile GPUs,
  works offline after first load. Text must be readable at small sizes; keyboard-only play must
  be possible for all menu actions.

## Required behavior

- A run is defined by a seed plus a save state. Given the same seed and state, the sim produces
  identical results in the client and in the API.
- The client ticks the sim locally, renders the block in three.js, and shows production rates,
  upgrade costs, and the neighbour comparison.
- Offline progress: on load, the elapsed wall-clock time since last save is simulated, capped at
  a configured horizon (default 12 hours), and the result matches an equivalent tick-by-tick run
  within a documented tolerance. Time travel backwards (clock change, duplicate load) must not
  remove resources or double-credit the same window.
- Neighbour NPCs run the same sim from the same seed with a policy agent and are scored at fixed
  horizons (30 min, 2 h, 24 h). Their runs are reproducible: the same seed and difficulty tier
  always yields the same result.
- Save format is versioned. Loading an older save runs a migration; a failed migration rolls back
  to the previous save and shows a recovery prompt rather than a blank screen.
- Error and empty states: empty inventory, paused production, offline mode, and "no sync possible"
  each show a distinct, non-blocking message. Reconnect after a lost connection re-syncs without
  discarding local progress.
- Audio is optional per session and defaults to off on first load until the player enables it.

## User experience

- Primary flow: start a block → tidy/plant/light to raise Comfort → Comfort generates Calm per
  tick → spend Calm on upgrades → upgrades unlock automation (chores performed by tamed zombies)
  → automation compounds → at a milestone, "move to a new block" (prestige) carrying permanent
  Heirlooms.
- Session loop: read the day's numbers, do a few chores, watch the scene, leave.
- Neighbour loop: a weekly Block Goal compares your Calm at a horizon against a scripted NPC run
  on the same seed; you can watch a ghost replay of their session in your scene.
- Accessibility: keyboard-only menu navigation, visible focus, reduced-motion option that stops
  scene animation while keeping the numbers correct, screen-reader labels on all production and
  upgrade controls, no information conveyed by color alone.
- Layout: single-column responsive UI; scene occupies the main viewport, panel collapses to a
  drawer below 768px. Touch targets at least 44px.

## Architecture and data flow

- `packages/sim` owns state ownership: state is a plain serializable object, mutated only through
  pure `tick(state, dt)` and `applyAction(state, action)` functions. No `Date.now()`, no `Math.random()`
  outside the seeded RNG, no DOM or network access.
- `packages/policies` owns NPC behaviour as pure policy functions returning actions.
- `packages/shared` owns the save schema and migrations; both client and API consume it.
- Client storage: IndexedDB, local-first. The game is fully playable with no server.
- API: optional cloud sync per save slot, neighbour run generation, horizon scoring, leaderboard.
  Server-side validation applies when sync is enabled: the API re-ticks the submitted state and
  rejects submissions whose resulting state cannot be reached from the last stored state.
- External services: PostgreSQL (save slots, runs), Redis (leaderboard cache). No third-party
  analytics by default.

## Security and privacy

- Trust boundary: local play is trusted; synced play is validated server-side by replay.
- Credentials and connection strings come from environment variables and are never bundled into
  the client build. `.env` is not committed.
- No personal data beyond an optional display name and the save blob. Account email is stored only
  when the player opts into sync.
- Uploaded save blobs are size-capped and schema-validated before being written.
- Rate limits on run generation and sync, per session, to keep the API cheap.
- Content security policy for the client; no remote asset loading other than same-origin assets.

## Performance and compatibility

- Target environments: latest two Chrome/Edge/Firefox/Safari versions on desktop and Android/iOS.
- Budgets: initial client payload under 500 KB gzipped; the sprite layer stays under 10 draw calls by
  packing the committed sheets into one atlas and instancing cells rather than creating a material per
  sprite; 60 fps on desktop, 30 fps on a mid-range phone; sim tick for a full 24 h replay under
  150 ms.
- Save loading under 200 ms for a 10 MB save; no blocking work on first paint.
- Containers: podman is the supported runtime; the compose file must run rootless and must not
  require docker-specific features.

## Non-goals

- Real-time multiplayer, chat, and matchmaking.
- Combat, survival mechanics, or death.
- Native mobile apps, Electron, or a modding/plugin API.
- Monetization, ads, loot boxes, or account-required play.
- Server-side persistent world for all players; the shared world is only seed-based horizon scoring.

## Acceptance criteria

- A golden-fixture test reproduces a documented 24 h run state byte-for-byte, and the same fixture
  passes in both client and API paths.
- Two runs of the same seed and difficulty produce identical horizon scores.
- Offline progress matches an equivalent tick-by-tick run within the documented tolerance, and a
  duplicate load does not double-credit time.
- Save migration from the previous version is covered by tests, including the rollback path.
- Full local gate passes: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
- Playwright screenshots in `docs/evidence/` show the scene, the panel, and the reduced-motion mode.
- Manual check on a mid-range phone: 30 fps sustained for 5 minutes, keyboard/touch reachability of
  all upgrade actions.

## Decisions

- Language: TypeScript throughout. `packages/shared` carries types, the save schema, and migrations
  only; the API is plain REST plus WebSocket, with no RPC framework assumed.
- Cloud sync and accounts are in the MVP. Local-first IndexedDB is still what you actually play
  against; sync is an optional layer that turns on when a server is reachable.
- Prestige: legacy-monument model. The old block stays standing as a monument and Heirlooms come from
  what was left behind, not from a wiped run.
- Neighbour competition: horizon score comparison plus horde pressure. The coziest block on the block
  row attracts the wandering zombies, so neighbours compete for the same visitors. Horde pressure is a
  sim rule, not a UI flourish, so it needs its own golden fixture.
- Art direction: the project's own AI-generated pixel sprite art in `assets/tiny-swords/` (52 sheets,
  every sheet on a 64 px cell grid, shared palette with a recurring `#161C2E` outline tone). Rendered
  with three.js as a packed sprite atlas on an orthographic isometric camera, z-sorted by grid row.
  The assets are project-owned and free to use, committed as source, with no third-party license or
  attribution obligation.
- Atlas occupancy (decided by the project owner on 2026-12-30): the packer packs every cell that carries
  any ink, so no pixels are lost. Semantic names still come from the sample-grid rule, so the 23 cells whose
  ink falls between sample points are packed but unnamed. The committed inventory stays at 534 sample-rule
  rows; the atlas carries 557 cells.
- Hosting: public GitHub repository `cozy-inc`.

## Still open

- Which sprite cells map to which game objects. The set is visually consistent, but the cell-to-name
  mapping needs a pass by someone who can see the sheets; it is not derivable from the files alone.
- Audio: no audio assets exist yet, so the lo-fi bed needs a source decision.
- Whether Heirloom effects are multipliers or new action unlocks. Multipliers keep the rule set fixed;
  action unlocks change `packages/sim` and therefore the fixture set.
- Whether a weekly Block Goal is scored per save slot or per account.
