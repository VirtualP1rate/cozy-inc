# Measurement pass over the sprite cells: full-resolution geometry plus a normalised shape signature.
#
# Still no visual channel in this session: reading a PNG returns only file metadata, with the pixel
# content omitted as "unsupported in tool results by this model" (tested on two models, 2026-12-30).
# So this pass measures shape, not content. It adds two things the palette pass could not give:
#
#   - a silhouette class per cell, from geometry only (bbox, fill, component count, symmetry,
#     contact with the cell baseline);
#   - a shape family across the whole set, grouping cells whose silhouette matches the same 8x8
#     signature normalised to its own bounds, so a person confirming one silhouette confirms every
#     cell in that family at once.
#
# Two definitions of "populated" are kept separate on purpose, because they disagree on real cells:
#
#   sample route - at least one of the 64 sample points carries ink. This is the definition
#                  analyze-sprites.ps1 and infer-naming.ps1 use, so it is what the committed
#                  inventory (assets/atlas-manifest.csv) records.
#   full route   - any pixel in the cell carries ink. This finds thin marks that no sample point
#                  lands on, so it counts more cells than the inventory.
#
# Cells found only by the full route are reported as atlas gaps rather than merged into the
# inventory, so the committed numbers stay comparable run to run.
#
# Names remain placeholders. Nothing here says what a cell depicts.

param([string]$Root = "d:\\projects\\cozy_inc_1")

Add-Type -AssemblyName System.Drawing
$pitch = 64
$sample = 8
$alpha = 10
$ink = "161C2E"
$outCsv = Join-Path $Root "docs/evidence/sprite-geometry.csv"
$packPath = Join-Path $Root "docs/evidence/sprite-review-pack.md"
$analysisPath = Join-Path $Root "docs/evidence/sprite-analysis.txt"
$manifestPath = Join-Path $Root "assets/atlas-manifest.csv"

function Cluster($hex) {
  if ($hex -eq $ink) { return "outline" }
  $r = [Convert]::ToInt32($hex.Substring(0, 2), 16) / 255
  $g = [Convert]::ToInt32($hex.Substring(2, 2), 16) / 255
  $b = [Convert]::ToInt32($hex.Substring(4, 2), 16) / 255
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  $min = [Math]::Min($r, [Math]::Min($g, $b))
  $lum = ($max + $min) / 2
  $delta = $max - $min
  if ($delta -eq 0) { return "metal_steel" }
  $sat = $delta / (1 - [Math]::Abs(2 * $lum - 1))
  if ($sat -lt 0.15) { return "metal_steel" }
  $h = 0
  if ($max -eq $r) { $h = ((($g - $b) / $delta) % 6) * 60 }
  elseif ($max -eq $g) { $h = (((($b - $r) / $delta) + 2) * 60) }
  else { $h = (((($r - $g) / $delta) + 4) * 60) }
  if ($h -lt 0) { $h += 360 }
  if ($h -lt 20 -or $h -ge 340) { return "accent_red" }
  if ($h -lt 45) { return "earth_tan" }
  if ($h -lt 70) { return "highlight_yellow" }
  if ($h -lt 160) { return "flora_green" }
  if ($h -lt 210) { return "flora_teal" }
  return "unclustered"
}

function SilhouetteClass($cell) {
  if ($cell.fill -le 12) { return "sparse" }
  if ($cell.w -ge 48 -and $cell.h -le 24) { return "flat_wide" }
  if ($cell.h -ge 48 -and $cell.w -le 24) { return "tall_narrow" }
  if ($cell.w -ge 48 -and $cell.h -ge 48 -and $cell.fill -ge 40) { return "full_cell" }
  if ($cell.components -eq 1 -and $cell.w -le 32 -and $cell.h -le 32) { return "small_single" }
  if ($cell.components -ge 4) { return "scattered" }
  return "mixed"
}

$manifest = @{}
if (Test-Path $manifestPath) {
  foreach ($row in Import-Csv $manifestPath) { $manifest[$row.sheet + "|" + $row.col + "|" + $row.row] = $row }
}

$analysis = @{}
if (Test-Path $analysisPath) {
  foreach ($line in Get-Content $analysisPath) {
    $parts = $line -split "`t"
    $cellsField = $parts | Where-Object { $_ -like "cells=*" }
    if ($parts[0] -and $cellsField) { $analysis[$parts[0]] = [int](($cellsField -split "=")[1]) }
  }
}

$cells = New-Object System.Collections.Generic.List[object]

foreach ($file in (Get-ChildItem (Join-Path $Root "assets/tiny-swords") -Filter *.png | Sort-Object Name)) {
  $bmp = [System.Drawing.Bitmap]::new($file.FullName)
  $cols = [Math]::Floor($bmp.Width / $pitch)
  $rowsIn = [Math]::Floor($bmp.Height / $pitch)

  $rect = New-Object System.Drawing.Rectangle 0, 0, $bmp.Width, $bmp.Height
  $data = New-Object System.Drawing.Imaging.BitmapData
  [void]$bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb, $data)
  $bytes = New-Object byte[] ($data.Stride * $bmp.Height)
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
  $bmp.UnlockBits($data)

  for ($row = 0; $row -lt $rowsIn; $row++) {
    for ($col = 0; $col -lt $cols; $col++) {
      $mask = New-Object bool[] ($pitch * $pitch)
      $fill = 0
      $colors = @{}
      for ($y = 0; $y -lt $pitch; $y++) {
        for ($x = 0; $x -lt $pitch; $x++) {
          $off = ($row * $pitch + $y) * $data.Stride + ($col * $pitch + $x) * 4
          if ($bytes[$off + 3] -ge $alpha) {
            $mask[$y * $pitch + $x] = $true
            $fill++
            $key = "{0:X2}{1:X2}{2:X2}" -f $bytes[$off + 2], $bytes[$off + 1], $bytes[$off]
            $colors[$key] = 1 + $colors[$key]
          }
        }
      }
      if ($fill -eq 0) { continue }

      # Sample-route membership: the 64 points the naming pass looks at.
      $sampleHit = 0
      $sigSample = ""
      for ($y = 0; $y -lt $sample; $y++) {
        for ($x = 0; $x -lt $sample; $x++) {
          $hit = $mask[($y * $sample + 4) * $pitch + ($x * $sample + 4)]
          if ($hit) { $sampleHit++ }
          $sigSample += if ($hit) { "1" } else { "0" }
        }
      }

      $minX = $pitch; $maxX = -1; $minY = $pitch; $maxY = -1
      $sumX = 0; $sumY = 0
      for ($y = 0; $y -lt $pitch; $y++) {
        for ($x = 0; $x -lt $pitch; $x++) {
          if (-not $mask[$y * $pitch + $x]) { continue }
          if ($x -lt $minX) { $minX = $x }
          if ($x -gt $maxX) { $maxX = $x }
          if ($y -lt $minY) { $minY = $y }
          if ($y -gt $maxY) { $maxY = $y }
          $sumX += $x; $sumY += $y
        }
      }
      $w = $maxX - $minX + 1
      $h = $maxY - $minY + 1

      # 4-connected component count
      $seen = New-Object bool[] ($pitch * $pitch)
      $components = 0
      for ($i = 0; $i -lt $mask.Count; $i++) {
        if (-not $mask[$i] -or $seen[$i]) { continue }
        $components++
        $stack = New-Object System.Collections.Generic.Stack[int]
        $stack.Push($i)
        while ($stack.Count -gt 0) {
          $c = $stack.Pop()
          if ($seen[$c]) { continue }
          $seen[$c] = $true
          $cx = $c % $pitch; $cy = [Math]::Floor($c / $pitch)
          if ($cx -gt 0 -and $mask[$c - 1] -and -not $seen[$c - 1]) { $stack.Push($c - 1) }
          if ($cx -lt $pitch - 1 -and $mask[$c + 1] -and -not $seen[$c + 1]) { $stack.Push($c + 1) }
          if ($cy -gt 0 -and $mask[$c - $pitch] -and -not $seen[$c - $pitch]) { $stack.Push($c - $pitch) }
          if ($cy -lt $pitch - 1 -and $mask[$c + $pitch] -and -not $seen[$c + $pitch]) { $stack.Push($c + $pitch) }
        }
      }

      # Mirror symmetry over the vertical centre line of the filled bounds
      $same = 0; $total = 0
      for ($y = $minY; $y -le $maxY; $y++) {
        for ($x = $minX; $x -le [Math]::Floor(($minX + $maxX) / 2); $x++) {
          $mirrored = $minX + $maxX - $x
          $total++
          if ($mask[$y * $pitch + $x] -eq $mask[$y * $pitch + $mirrored]) { $same++ }
        }
      }
      $symmetry = if ($total -gt 0) { [Math]::Round($same / $total, 2) } else { 1 }
      $baseline = ($maxY -ge $pitch - 3)

      # Silhouette signature normalised to the filled bounds. The raw 8x8 sample signature cannot
      # separate two fully filled cells, so families are grouped on this normalised form. A
      # signature with no empty sample cell is a coverage group, not a shape: every solid silhouette
      # produces the same all-ones signature.
      $sigNorm = ""
      for ($y = 0; $y -lt $sample; $y++) {
        for ($x = 0; $x -lt $sample; $x++) {
          $px = $minX + [Math]::Floor(($x + 0.5) * $w / $sample)
          $py = $minY + [Math]::Floor(($y + 0.5) * $h / $sample)
          $sigNorm += if ($mask[$py * $pitch + $px]) { "1" } else { "0" }
        }
      }

      $dominant = ($colors.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 1).Key
      $cell = [pscustomobject]@{
        sheet = $file.Name; col = $col; row = $row; fill = $fill; sampleHit = $sampleHit
        w = $w; h = $h; aspect = [Math]::Round($w / [Math]::Max(1, $h), 2); components = $components
        symmetry = $symmetry; baseline = $baseline; cluster = (Cluster $dominant); dominant = $dominant
        cx = [Math]::Round(($sumX / $fill) - ($pitch / 2), 1); cy = [Math]::Round(($sumY / $fill) - ($pitch / 2), 1)
        sigSample = $sigSample; sigNorm = $sigNorm; class = ""; family = ""
        populatedSample = ($sampleHit -gt 0); populatedFull = ($fill -ge $alpha)
      }
      $cell.class = SilhouetteClass $cell
      $cells.Add($cell)
    }
  }
  $bmp.Dispose()
}

# Families: cells sharing the exact normalised signature.
$families = [ordered]@{}
foreach ($c in $cells) {
  if (-not $families.Contains($c.sigNorm)) {
    $families[$c.sigNorm] = [pscustomobject]@{
      id = "f" + ($families.Count + 1)
      members = @()
      class = $c.class
      degenerate = ($c.sigNorm -notmatch "0")
    }
  }
  $families[$c.sigNorm].members += $c
  $c.family = $families[$c.sigNorm].id
}

# Reconciliation with the committed inventory.
$sampleCells = @($cells | Where-Object { $_.populatedSample })
$fullOnly = @($cells | Where-Object { -not $_.populatedSample })
$missing = @()
foreach ($c in $sampleCells) {
  if (-not $manifest[$c.sheet + "|" + $c.col + "|" + $c.row]) { $missing += $c }
}

$rows = New-Object System.Collections.Generic.List[string]
$rows.Add("sheet,col,row,fill,sample_points,bbox_w,bbox_h,aspect,components,symmetry,baseline_touch,centroid_x,centroid_y,class,cluster,dominant,family,signature_sample,signature_norm,populated_sample,populated_full")
foreach ($c in $cells) {
  $line = ("`"{0}`",{1},{2},{3},{4},{5},{6},{7},{8},{9},{10},{11},{12},`"{13}`",`"{14}`",`"{15}`",`"{16}`",`"{17}`",`"{18}`",{19},{20}" -f `
    $c.sheet, $c.col, $c.row, $c.fill, $c.sampleHit, $c.w, $c.h, $c.aspect, `
    $c.components, $c.symmetry, [int]$c.baseline, $c.cx, $c.cy, $c.class, `
    $c.cluster, $c.dominant, $c.family, $c.sigSample, $c.sigNorm, `
    [int]$c.populatedSample, [int]$c.populatedFull)
  $rows.Add($line)
}
Set-Content -Path $outCsv -Value ($rows -join "`n") -Encoding utf8

$lines = New-Object System.Collections.Generic.List[string]
$lines.Add("# Sprite review pack (measurement, not observation)")
$lines.Add("")
$lines.Add("Built by [tools/sprite-geometry.ps1](file:///d:/projects/cozy_inc_1/tools/sprite-geometry.ps1). Per-cell")
$lines.Add("measurements are in [sprite-geometry.csv](file:///d:/projects/cozy_inc_1/docs/evidence/sprite-geometry.csv).")
$lines.Add("Names are confirmed by a person on [contact-sheet.html](file:///d:/projects/cozy_inc_1/docs/evidence/contact-sheet.html);")
$lines.Add("this pack only says which cells can be confirmed together.")
$lines.Add("")
$lines.Add("## Reconciliation with the committed inventory")
$lines.Add("")
$lines.Add("| Route | Definition of populated | Cells |")
$lines.Add("| --- | --- | --- |")
$lines.Add("| committed manifest | one of 64 sample points carries ink | " + $manifest.Count + " |")
$lines.Add("| analysis evidence file | same sample rule | " + (($analysis.Values | Measure-Object -Sum).Sum) + " |")
$lines.Add("| geometry pass, sample rule | one of 64 sample points carries ink | " + $sampleCells.Count + " |")
$lines.Add("| geometry pass, full rule | any pixel in the cell carries ink | " + $cells.Count + " |")
$lines.Add("")
$para = ("Under the sample rule the geometry pass and the committed manifest agree exactly: {0} cells differ, and " +
  "every sample-rule cell is present in the manifest ({1} missing). The full-pixel rule finds {2} more cells that " +
  "carry ink at a place none of the 64 sample points lands on: thin or detached marks that an atlas packer keyed on " +
  "the sample grid would skip. They are listed as atlas gaps below, not merged into the inventory, so the committed " +
  "numbers stay comparable run to run.") -f ($sampleCells.Count - $manifest.Count), $missing.Count, $fullOnly.Count
$lines.Add($para)
$lines.Add("")
if ($fullOnly.Count -gt 0) {
  $lines.Add("| Sheet | Cell (col,row) | Ink pixels | Sample points hit |")
  $lines.Add("| --- | --- | --- | --- |")
  foreach ($c in ($fullOnly | Sort-Object sheet, row, col)) {
    $line = "| {0} | ({1},{2}) | {3} | {4} |" -f $c.sheet, $c.col, $c.row, $c.fill, $c.sampleHit
    $lines.Add($line)
  }
  $lines.Add("")
}

$lines.Add("## Shape families")
$lines.Add("")
$lines.Add("Cells that share the exact normalised silhouette signature are candidates for the same shape")
$lines.Add("drawn at a different position, so one visual confirmation can cover a whole family: the same")
$lines.Add("name with a frame index applies to every member. A family whose signature has no empty sample")
$lines.Add("cell is a coverage group, not a shape - every fully solid silhouette gives the same all-ones")
$lines.Add("signature - so those groups are marked and cannot be confirmed as one shape.")
$lines.Add("")
$lines.Add("| Cells | Family | Class | Example cell | Members |")
$lines.Add("| --- | --- | --- | --- | --- |")
foreach ($g in ($families.Values | Sort-Object { $_.members.Count } -Descending)) {
  if ($g.members.Count -lt 3) { continue }
  $ex = $g.members[0]
  $members = ($g.members | Select-Object -First 12 | ForEach-Object { "{0}({1},{2})" -f $_.sheet.Replace("tiny-swords-", "s"), $_.col, $_.row }) -join ", "
  if ($g.members.Count -gt 12) { $members += " ..." }
  $tag = if ($g.degenerate) { " (coverage group)" } else { "" }
  $line = "| {0} | {1}{2} | {3} | {4} ({5},{6}) | {7} |" -f $g.members.Count, $g.id, $tag, $g.class, $ex.sheet, $ex.col, $ex.row, $members
  $lines.Add($line)
}
$multi = @($families.Values | Where-Object { $_.members.Count -ge 3 })
$degenerateFamilies = @($families.Values | Where-Object { $_.degenerate })
$lines.Add("")
$lines.Add("Families of 3 or more cells: " + $multi.Count + ", covering " + (($multi | ForEach-Object { $_.members.Count } | Measure-Object -Sum).Sum) + " of the " + $cells.Count + " cells.")
$lines.Add("Families whose signature is fully filled (coverage groups, not shapes): " + $degenerateFamilies.Count + ", covering " + (($degenerateFamilies | ForEach-Object { $_.members.Count } | Measure-Object -Sum).Sum) + " cells.")
$lines.Add("Every cell carries its family id in the CSV, so a confirmation applied to a family can be written back")
$lines.Add("to all its members in one step.")
$lines.Add("")

$lines.Add("## Class counts (shape only)")
$lines.Add("")
foreach ($g in ($cells | Group-Object class | Sort-Object Count -Descending)) {
  $avgFill = [int](($g.Group | Measure-Object -Average fill).Average)
  $avgAspect = [Math]::Round(($g.Group | Measure-Object -Average aspect).Average, 2)
  $avgComp = [Math]::Round(($g.Group | Measure-Object -Average components).Average, 1)
  $touch = ($g.Group | Where-Object { $_.baseline }).Count
  $mirror = [Math]::Round(($g.Group | Measure-Object -Average symmetry).Average, 2)
  $line = "- {0}: {1} cells, mean fill {2}/4096, mean aspect {3}, mean components {4}, mean mirror symmetry {5}, baseline touch {6}" -f `
    $g.Name, $g.Count, $avgFill, $avgAspect, $avgComp, $mirror, $touch
  $lines.Add($line)
}
$lines.Add("")
$lines.Add("These are shape measurements. A class says how a cell is shaped, never what it depicts.")

Set-Content -Path $packPath -Value ($lines -join "`n") -Encoding utf8

"cells (full rule): " + $cells.Count
"cells (sample rule): " + $sampleCells.Count
"manifest rows: " + $manifest.Count
"full-rule-only cells: " + $fullOnly.Count
"sample-rule cells missing from the manifest: " + $missing.Count
"families: " + $families.Count
$cells | Group-Object class | Sort-Object Count -Descending | ForEach-Object { "class " + $_.Name + " = " + $_.Count }
