# Cross-checks the populated-cell count per sheet between two independent passes:
# docs/evidence/sprite-analysis.txt (measurement log) and assets/atlas-manifest.csv (the naming sheet).
# They derive the same number by different routes, so a disagreement means a cell was dropped or
# double-counted, which is what the manifest tests must also catch once names exist.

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
"sheets checked: {0}, mismatches: {1}" -f $counts.Count, $mismatch
exit ([int]($mismatch -gt 0))
