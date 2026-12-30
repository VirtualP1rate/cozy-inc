# Sprite review pack (measurement, not observation)

Built by [tools/sprite-geometry.ps1](file:///d:/projects/cozy_inc_1/tools/sprite-geometry.ps1). Per-cell
measurements are in [sprite-geometry.csv](file:///d:/projects/cozy_inc_1/docs/evidence/sprite-geometry.csv).
Names are confirmed by a person on [contact-sheet.html](file:///d:/projects/cozy_inc_1/docs/evidence/contact-sheet.html);
this pack only says which cells can be confirmed together.

## Reconciliation with the committed inventory

| Route | Definition of populated | Cells |
| --- | --- | --- |
| committed manifest | one of 64 sample points carries ink | 534 |
| analysis evidence file | same sample rule | 534 |
| geometry pass, sample rule | one of 64 sample points carries ink | 534 |
| geometry pass, full rule | any pixel in the cell carries ink | 557 |

Under the sample rule the geometry pass and the committed manifest agree exactly: 0 cells differ, and every sample-rule cell is present in the manifest (0 missing). The full-pixel rule finds 23 more cells that carry ink at a place none of the 64 sample points lands on: thin or detached marks that an atlas packer keyed on the sample grid would skip. They are listed as atlas gaps below, not merged into the inventory, so the committed numbers stay comparable run to run.

| Sheet | Cell (col,row) | Ink pixels | Sample points hit |
| --- | --- | --- | --- |
| tiny-swords-05.png | (11,0) | 1 | 0 |
| tiny-swords-05.png | (12,0) | 1 | 0 |
| tiny-swords-05.png | (14,0) | 1 | 0 |
| tiny-swords-05.png | (2,1) | 179 | 0 |
| tiny-swords-05.png | (23,1) | 203 | 0 |
| tiny-swords-05.png | (1,2) | 178 | 0 |
| tiny-swords-05.png | (11,2) | 1 | 0 |
| tiny-swords-05.png | (22,2) | 199 | 0 |
| tiny-swords-31.png | (0,1) | 6 | 0 |
| tiny-swords-31.png | (3,1) | 6 | 0 |
| tiny-swords-31.png | (4,1) | 10 | 0 |
| tiny-swords-31.png | (7,1) | 10 | 0 |
| tiny-swords-31.png | (8,1) | 9 | 0 |
| tiny-swords-31.png | (11,1) | 9 | 0 |
| tiny-swords-34.png | (0,1) | 6 | 0 |
| tiny-swords-34.png | (3,1) | 6 | 0 |
| tiny-swords-34.png | (4,1) | 10 | 0 |
| tiny-swords-34.png | (7,1) | 10 | 0 |
| tiny-swords-34.png | (8,1) | 9 | 0 |
| tiny-swords-34.png | (11,1) | 9 | 0 |
| tiny-swords-47.png | (0,0) | 3 | 0 |
| tiny-swords-52.png | (0,3) | 32 | 0 |
| tiny-swords-52.png | (5,3) | 7 | 0 |

## Shape families

Cells that share the exact normalised silhouette signature are candidates for the same shape
drawn at a different position, so one visual confirmation can cover a whole family: the same
name with a frame index applies to every member. A family whose signature has no empty sample
cell is a coverage group, not a shape - every fully solid silhouette gives the same all-ones
signature - so those groups are marked and cannot be confirmed as one shape.

| Cells | Family | Class | Example cell | Members |
| --- | --- | --- | --- | --- |
| 78 | f2 (coverage group) | full_cell | tiny-swords-01.png (1,0) | s01.png(1,0), s01.png(0,2), s01.png(2,3), s02.png(1,1), s03.png(1,0), s03.png(0,1), s03.png(1,1), s03.png(2,1), s03.png(3,1), s03.png(0,2), s03.png(1,2), s03.png(2,2) ... |
| 8 | f214 | mixed | tiny-swords-31.png (2,2) | s31.png(2,2), s31.png(6,2), s31.png(10,2), s31.png(14,2), s34.png(2,2), s34.png(6,2), s34.png(10,2), s34.png(14,2) |
| 8 | f119 | small_single | tiny-swords-08.png (1,0) | s08.png(1,0), s08.png(3,0), s08.png(5,0), s08.png(7,0), s08.png(9,0), s08.png(11,0), s08.png(13,0), s08.png(15,0) |
| 8 | f213 | mixed | tiny-swords-31.png (1,2) | s31.png(1,2), s31.png(5,2), s31.png(9,2), s31.png(13,2), s34.png(1,2), s34.png(5,2), s34.png(9,2), s34.png(13,2) |
| 6 | f16 | full_cell | tiny-swords-03.png (0,3) | s03.png(0,3), s03.png(3,3), s03.png(0,5), s03.png(3,5), s04.png(5,2), s04.png(5,3) |
| 6 | f94 | small_single | tiny-swords-07.png (1,0) | s07.png(1,0), s07.png(3,0), s07.png(5,0), s07.png(7,0), s07.png(13,0), s07.png(15,0) |
| 4 | f206 | full_cell | tiny-swords-31.png (1,1) | s31.png(1,1), s31.png(5,1), s34.png(1,1), s34.png(5,1) |
| 4 | f293 | small_single | tiny-swords-48.png (0,0) | s48.png(0,0), s48.png(2,0), s48.png(4,0), s48.png(14,0) |
| 4 | f331 | full_cell | tiny-swords-52.png (1,2) | s52.png(1,2), s52.png(4,2), s52.png(7,2), s52.png(4,5) |
| 4 | f300 | small_single | tiny-swords-48.png (0,1) | s48.png(0,1), s48.png(2,1), s48.png(4,1), s48.png(14,1) |
| 3 | f323 | full_cell | tiny-swords-52.png (1,1) | s52.png(1,1), s52.png(7,1), s52.png(10,1) |
| 3 | f142 | mixed | tiny-swords-09.png (0,0) | s09.png(0,0), s09.png(12,0), s09.png(14,0) |
| 3 | f145 | mixed | tiny-swords-09.png (3,0) | s09.png(3,0), s09.png(5,0), s09.png(11,0) |
| 3 | f301 | small_single | tiny-swords-48.png (1,1) | s48.png(1,1), s48.png(3,1), s48.png(5,1) |
| 3 | f143 | mixed | tiny-swords-09.png (1,0) | s09.png(1,0), s09.png(13,0), s09.png(15,0) |
| 3 | f76 | small_single | tiny-swords-06.png (15,0) | s06.png(15,0), s49.png(2,0), s51.png(2,0) |
| 3 | f294 | small_single | tiny-swords-48.png (1,0) | s48.png(1,0), s48.png(3,0), s48.png(5,0) |
| 3 | f298 | small_single | tiny-swords-48.png (9,0) | s48.png(9,0), s48.png(11,0), s48.png(13,0) |

Families of 3 or more cells: 18, covering 154 of the 557 cells.
Families whose signature is fully filled (coverage groups, not shapes): 1, covering 78 cells.
Every cell carries its family id in the CSV, so a confirmation applied to a family can be written back
to all its members in one step.

## Class counts (shape only)

- full_cell: 196 cells, mean fill 3326/4096, mean aspect 1.03, mean components 1.1, mean mirror symmetry 0.88, baseline touch 166
- mixed: 164 cells, mean fill 1240/4096, mean aspect 1.26, mean components 1.2, mean mirror symmetry 0.68, baseline touch 73
- small_single: 120 cells, mean fill 282/4096, mean aspect 1.26, mean components 1, mean mirror symmetry 0.66, baseline touch 59
- tall_narrow: 27 cells, mean fill 344/4096, mean aspect 0.19, mean components 2.5, mean mirror symmetry 0.53, baseline touch 24
- flat_wide: 26 cells, mean fill 431/4096, mean aspect 5.73, mean components 2.3, mean mirror symmetry 0.75, baseline touch 17
- sparse: 18 cells, mean fill 6/4096, mean aspect 0.39, mean components 1, mean mirror symmetry 0.96, baseline touch 4
- scattered: 6 cells, mean fill 773/4096, mean aspect 1.39, mean components 4.7, mean mirror symmetry 0.64, baseline touch 0

These are shape measurements. A class says how a cell is shaped, never what it depicts.
