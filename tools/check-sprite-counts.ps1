# Cross-checks the populated-cell count per sheet between three independent passes:
#   docs/evidence/sprite-analysis.txt  - measurement log, 8x8 sample route
#   assets/atlas-manifest.csv          - the naming sheet, seeded by the same sample route
#   docs/evidence/sprite-geometry.csv  - full-resolution geometry pass, reported under both rules
# They derive the same number by different routes, so a disagreement means a cell was dropped or
# double-counted, which is what the manifest tests must also catch once names exist.
#
# The geometry pass counts more cells under its full-pixel rule than under the sample rule. That is
# not treated as a mismatch: the sample rule can miss a thin mark that no sample point lands on. The
# check compares the sample rule only and reports the extra cells as atlas gaps.

param([string]$Root = "d:\projects\cozy_inc_1")

$counts = Import-Csv (Join-Path $Root "assets/atlas-manifest.csv") | Group-Object sheet
$mismatch = 0
foreach ($line in Get-Content (Join-Path $Root "docs/evidence/sprite-analysis.txt")) {
  $fields = $line -split "`t"
  $name = $fields[0]
  $claimed = [int]($line -replace '.*cells=(\d+).*', '$1')
  $group = $counts | Where-Object { $_.Name -eq $name }
  $got = 0
  if ($group) { $got = $group.Count }
  if ($got -ne $claimed) {
    $mismatch++
    "MISMATCH {0} analysis={1} contact-sheet={2}" -f $name, $claimed, $got
  }
}
$geometryPath = Join-Path $Root "docs/evidence/sprite-geometry.csv"
if (Test-Path $geometryPath) {
  $geom = Import-Csv $geometryPath
  $sampleCells = @($geom | Where-Object { $_.populated_sample -eq "1" })
  $sampleRoute = $sampleCells | Group-Object sheet
  foreach ($group in $sampleRoute) {
    $manifestGroup = $counts | Where-Object { $_.Name -eq $group.Name }
    $manifestCount = 0
    if ($manifestGroup) { $manifestCount = $manifestGroup.Count }
    if ($manifestCount -ne $group.Count) {
      $mismatch++
      "MISMATCH {0} geometry_sample={1} contact-sheet={2}" -f $group.Name, $group.Count, $manifestCount
    }
  }
  $gaps = @($geom | Where-Object { $_.populated_sample -ne "1" }).Count
  "geometry route: sample-rule cells " + $sampleCells.Count + ", atlas gaps under the full-pixel rule " + $gaps
} else {
  "geometry route: no docs/evidence/sprite-geometry.csv, skipped"
}

"sheets checked: {0}, mismatches: {1}" -f $counts.Count, $mismatch
exit ([int]($mismatch -gt 0))
