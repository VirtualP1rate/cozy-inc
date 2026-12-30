# Sprite assets

## Source

`assets/tiny-swords/` holds 52 PNG sprite sheets, AI-generated for this project and free to use.
They are committed as source. `tiny-swords.zip` at the repo root is the original drop and is kept for
record. There is no third-party license or attribution obligation on these files.

## What is measured (no visual inspection available in this session)

The models available in this session have no image channel — both the working model and the browser
subagent returned "image omitted, unsupported in tool results" — so the inventory below is pixel
measurement, not visual identification. Nothing here says what a cell *depicts*.

- **Grid:** every sheet is an exact multiple of 64 px in both dimensions. 16 sheets are a single
  64x64 cell. 534 cells are populated across the 52 sheets under the inventory rule (one of 64 sample
  points carries ink); the geometry pass below finds 557 under a whole-cell rule.
- **Shared style:** the ink tone `#161C2E` appears in the sampled pixels of 50 of the 52 sheets, which
  is a strong consistency signal across the whole set.
- **Animation-frame candidates:** 13 sheets contain a repeated 8x8 shape signature (the same silhouette
  appearing 4 or more times), which is what frame strips look like: sheets 03 (x18), 04 (x17),
  05, 06, 07, 08, 09, 48 (x8 each), 35, 38 (x6), 31, 34, 52 (x4).
- **Palette clusters** (by dominant tone only):
  - teal/mint: 03, 05, 06, 07, 08, 09, 14, 15, 16, 49, 50, 51
  - greens: 04, 17, 18, 19, 20, 21, 52
  - tans/browns: 01, 24, 25, 27, 29, 30, 31, 32, 33, 34, 36, 39, 40, 41, 42, 44, 48
  - steels/greys: 35, 37, 43, 45
  - red accents: 11, 12, 13, 26, 38, 46
  - highlight yellows: 28, 47

Full per-sheet output is kept as evidence at [docs/evidence/sprite-analysis.txt](file:///d:/projects/cozy_inc_1/docs/evidence/sprite-analysis.txt);
the script that produced it is [tools/analyze-sprites.ps1](file:///d:/projects/cozy_inc_1/tools/analyze-sprites.ps1).

## Naming pass (inferred, not observed)

`tools/infer-naming.ps1` assigns a placeholder name and category to every populated cell from three
measurable facts per cell: palette cluster, an 8x8 shape signature, and fill fraction. The result is
recorded in `assets/atlas-manifest.csv` with `status inferred` for all 534 cells, plus the supporting
evidence at [docs/evidence/sprite-naming-inferred.csv](file:///d:/projects/cozy_inc_1/docs/evidence/sprite-naming-inferred.csv)
(cluster, shape-group size, fill, dominant colour). Rows marked `confirmed` are preserved on re-run,
so a human confirmation is not overwritten by the next automated pass.

These names are working placeholders so the atlas pipeline and the game code can reference cells by
name before anyone has seen the art. They are inference from clustering, not identification.

## Geometry pass (measurement, not observation)

`tools/sprite-geometry.ps1` measures every populated cell at full resolution and writes
[docs/evidence/sprite-geometry.csv](file:///d:/projects/cozy_inc_1/docs/evidence/sprite-geometry.csv) plus
[docs/evidence/sprite-review-pack.md](file:///d:/projects/cozy_inc_1/docs/evidence/sprite-review-pack.md).
It never names a cell: it reports fill, bounding box, aspect, connected-component count, mirror symmetry,
baseline contact, dominant colour, the 8x8 sample signature, the bounds-normalised silhouette signature,
a shape class, and the family id.

Two definitions of "populated" are both legitimate, so the pass reports both instead of picking one:

| Route | Definition of populated | Cells |
| --- | --- | --- |
| committed manifest (`tools/infer-naming.ps1`) | one of 64 sample points carries ink | 534 |
| analysis evidence file, same rule | same sample rule | 534 |
| geometry pass, sample rule | one of 64 sample points carries ink | 534 |
| geometry pass, full rule | any pixel in the cell carries ink | 557 |

Under the sample rule the geometry pass agrees exactly with the committed inventory (0 differences). The
23 extra full-rule cells are thin or detached marks that no sample point lands on; they are listed as
atlas gaps in the pack rather than merged into the inventory, so the committed numbers stay comparable
run to run. `tools/check-sprite-counts.ps1` now cross-checks all three routes and compares only the sample
rule, reporting the difference as gaps: `sheets checked: 52, mismatches: 0`.

Decided by the project owner on 2026-12-30: **pack whole-cell, name by sample rule, gaps packed but
unnamed.** The atlas build emits 557 cells — 534 named rows from the manifest plus 23 gap cells that carry
pixels but have no semantic name — and the committed inventory stays at 534. Game code cannot reference a
gap cell by name, so a gap cell can only be reached by coordinates and must not be relied on for gameplay.
Whether a gap cell is worth naming at all is still open: a sub-10-ink-pixel threshold was proposed (12 of
the 23 gaps are 6-10 pixels, 5 are 1-3) but not adopted.

For confirmation batches: 18 shape families cover 154 cells, so one visual check can settle a whole family
(the same name with a frame index applies to every member). A family whose signature has no empty sample
cell is a coverage group, not a shape — every fully solid silhouette gives the same all-ones signature —
and the pack marks those. Every cell carries its family id in the CSV, so a confirmation can be written
back to all its members in one step.

The observation channel is still a human. A vision channel was tested on two models in this session and
returns only image metadata, never the image, so nothing in this repo states what a cell depicts.

## Pipeline rules

- The build packs the committed sheets into one atlas image and emits `assets/atlas.json`, a manifest
  mapping each cell coordinate to a semantic name (tile, building, unit, prop, frame index).
- Game code references names only, never raw cell coordinates. A reshuffled sheet must not silently
  change what the player sees.
- The atlas build must be deterministic: sheets sorted by filename, stable cell order, so a rebuild
  does not move cells between runs.
- Cell pitch is read from the manifest, defaulting to 64 px, not hardcoded in the renderer.
- Empty cells are recorded as empty in the manifest rather than dropped, so coordinates stay stable.
- The manifest is art data: `packages/sim` must never depend on what a name maps to. Art changes
  cannot change a run's result.
- Rendering: three.js orthographic camera, packed atlas, cells z-sorted by grid row, instanced so the
  sprite layer stays under 10 draw calls.

## Blocker

The cell-to-name mapping needs a pass by someone who can see the sheets. Palette and geometry
clustering tells us the set is coherent and which sheets look like frame strips, and it produced a
placeholder name for every populated cell, but it cannot name a cell. Until a person confirms a row
(`status confirmed`), that row's name is inference, not content. The shape families in the review pack
shorten that pass: confirming one member confirms the family. The atlas gaps listed in the pack are cells
the inventory does not include, so they cannot be confirmed through the manifest at all until the
occupancy rule is decided.
