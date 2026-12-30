# First naming pass for the sprite cells, done from measurement only.
#
# No model available in this session has a visual channel, so a name written here is not an
# observation of what a cell depicts. It is a deterministic placeholder derived from three
# measurable facts per cell: palette cluster, 8x8 shape signature, and fill fraction. The value
# is that every populated cell has a stable, re-derivable identity so the atlas pipeline can be
# built and tested before a human confirms the content.
#
# A human pass flips status from "inferred" to "confirmed"; confirmed names are preserved by this
# script, so re-running it does not overwrite work already accepted.

param([string]$Root = "d:\projects\cozy_inc_1")

Add-Type -AssemblyName System.Drawing
$pitch = 64
$ink = "161C2E"
$manifestPath = Join-Path $Root "assets/atlas-manifest.csv"
$evidencePath = Join-Path $Root "docs/evidence/sprite-naming-inferred.csv"

$confirmed = @{}
if (Test-Path $manifestPath) {
  foreach ($row in Import-Csv $manifestPath) {
    if ($row.status -eq "confirmed") {
      $confirmed[$row.sheet + "|" + $row.col + "|" + $row.row] = $row
    }
  }
}

function Hsl($hex) {
  $r = [Convert]::ToInt32($hex.Substring(0, 2), 16) / 255
  $g = [Convert]::ToInt32($hex.Substring(2, 2), 16) / 255
  $b = [Convert]::ToInt32($hex.Substring(4, 2), 16) / 255
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  $min = [Math]::Min($r, [Math]::Min($g, $b))
  $lum = ($max + $min) / 2
  $delta = $max - $min
  if ($delta -eq 0) { return @{ h = -1; s = 0; l = $lum } }
  $sat = $delta / (1 - [Math]::Abs(2 * $lum - 1))
  $h = 0
  if ($max -eq $r) { $h = ((($g - $b) / $delta) % 6) * 60 }
  elseif ($max -eq $g) { $h = (((($b - $r) / $delta) + 2) * 60) }
  else { $h = (((($r - $g) / $delta) + 4) * 60) }
  if ($h -lt 0) { $h += 360 }
  return @{ h = [int]$h; s = [Math]::Round($sat, 2); l = [Math]::Round($lum, 2) }
}

function Cluster($hex) {
  if ($hex -eq $ink) { return "outline" }
  $v = Hsl $hex
  if ($v.s -lt 0.15) { return "metal_steel" }
  if ($v.h -lt 20 -or $v.h -ge 340) { return "accent_red" }
  if ($v.h -lt 45) { return "earth_tan" }
  if ($v.h -lt 70) { return "highlight_yellow" }
  if ($v.h -lt 160) { return "flora_green" }
  if ($v.h -lt 210) { return "flora_teal" }
  return "unclustered"
}

$rows = New-Object System.Collections.Generic.List[string]
$rows.Add("sheet,col,row,name,category,status,evidence")

foreach ($file in (Get-ChildItem (Join-Path $Root "assets/tiny-swords") -Filter *.png | Sort-Object Name)) {
  $bmp = [System.Drawing.Bitmap]::new($file.FullName)
  $cols = $bmp.Width / $pitch
  $rowsIn = $bmp.Height / $pitch
  $num = ($file.BaseName -split '-')[-1]

  $cells = New-Object System.Collections.Generic.List[object]
  $tally = @{}
  for ($row = 0; $row -lt $rowsIn; $row++) {
    for ($col = 0; $col -lt $cols; $col++) {
      $mask = ""
      $cnt = 0
      $top = @{}
      for ($y = 0; $y -lt 8; $y++) {
        for ($x = 0; $x -lt 8; $x++) {
          $px = $bmp.GetPixel($col * $pitch + $x * 8 + 4, $row * $pitch + $y * 8 + 4)
          if ($px.A -ge 10) {
            $cnt++
            $mask += "1"
            $key = "{0:X2}{1:X2}{2:X2}" -f $px.R, $px.G, $px.B
            $top[$key] = 1 + $top[$key]
          } else { $mask += "0" }
        }
      }
      if ($cnt -eq 0) { continue }
      $cells.Add([pscustomobject]@{ col = $col; row = $row; mask = $mask; fill = $cnt; color = ($top.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 1).Key })
    }
  }
  if ($cells.Count -eq 0) { $bmp.Dispose(); continue }

  $dominant = ($cells | Where-Object { $_.color -ne $ink } | ForEach-Object { $_.color } | Group-Object | Sort-Object Count -Descending | Select-Object -First 1)
  $cluster = "outline"
  if ($dominant) { $cluster = Cluster $dominant.Name }

  $groups = $cells | Group-Object mask | Sort-Object Name
  foreach ($g in $groups) {
    $gi = 0
    $order = ($g.Group | Sort-Object row, col)
    $i = 0
    foreach ($cell in $order) {
      $i++
      $key = $file.Name + "|" + $cell.col + "|" + $cell.row
      $existingRow = $confirmed[$key]
      $status = "inferred"
      $name = "no_name"
      $category = "frame"
      if ($g.Count -ge 4) { $category = "frame" }
      elseif ($cell.fill -ge 32) { $category = "tile" }
      else { $category = "prop" }

      if ($existingRow) {
        $name = $existingRow.name
        $category = $existingRow.category
        $status = "confirmed"
      } else {
        $name = "{0}_{1}_{2}_{3}" -f $cluster, $num, ("g" + ($gi + 1)), ($i)
      }
      $gi++

      $evidence = "cluster=" + $cluster + ";shape_group=" + $g.Count + ";fill=" + $cell.fill + ";dominant=#" + $cell.color
      $rows.Add(("`"{0}`",{1},{2},`"{3}`",{4},{5},`"{6}`"" -f $file.Name, $cell.col, $cell.row, $name, $category, $status, $evidence))
    }
  }
  $bmp.Dispose()
}

Set-Content -Path $manifestPath -Value ($rows -join "`n") -Encoding utf8
Set-Content -Path $evidencePath -Value ($rows -join "`n") -Encoding utf8

$summary = Import-Csv $manifestPath
"cells: " + $summary.Count
$summary | Group-Object category | Sort-Object Count -Descending | ForEach-Object { "category " + $_.Name + " = " + $_.Count }
$summary | Group-Object status | ForEach-Object { "status " + $_.Name + " = " + $_.Count }
