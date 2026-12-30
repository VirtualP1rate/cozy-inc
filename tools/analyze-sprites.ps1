Add-Type -AssemblyName System.Drawing
$out = "d:\projects\cozy_inc_1\assets\tiny-swords"

function Gutters($bmp, $axis) {
  $g = @()
  $len = if ($axis -eq 'x') { $bmp.Width } else { $bmp.Height }
  $other = if ($axis -eq 'x') { $bmp.Height } else { $bmp.Width }
  for ($i = 0; $i -lt $len; $i++) {
    $empty = $true
    for ($j = 0; $j -lt $other; $j++) {
      $p = if ($axis -eq 'x') { $bmp.GetPixel($i, $j) } else { $bmp.GetPixel($j, $i) }
      if ($p.A -ge 10) { $empty = $false; break }
    }
    if ($empty) { $g += $i }
  }
  return $g
}

foreach ($file in (Get-ChildItem $out -Filter *.png | Sort-Object Name)) {
  $bmp = [System.Drawing.Bitmap]::new($file.FullName)
  $gx = Gutters $bmp 'x'
  $gy = Gutters $bmp 'y'
  # derive cell pitch from runs of consecutive gutters
  $runsX = @(); $prev = -2
  foreach ($v in $gx) { if ($v -ne $prev + 1) { $runsX += 1 }; $prev = $v }
  $runsY = @(); $prev = -2
  foreach ($v in $gy) { if ($v -ne $prev + 1) { $runsY += 1 }; $prev = $v }
  $cols = $gx.Count / [Math]::Max(1, $runsX.Count)
  $rows = $gy.Count / [Math]::Max(1, $runsY.Count)
  $sig = @{}
  $colors = @{}
  $fill = @()
  for ($cy = 0; $cy * 64 -lt $bmp.Height; $cy++) {
    for ($cx = 0; $cx * 64 -lt $bmp.Width; $cx++) {
      $mask = ''
      $cnt = 0
      for ($y = 0; $y -lt 8; $y++) {
        for ($x = 0; $x -lt 8; $x++) {
          $px = $bmp.GetPixel($cx * 64 + $x * 8 + 4, $cy * 64 + $y * 8 + 4)
          if ($px.A -ge 10) {
            $cnt++
            $key = "{0:X2}{1:X2}{2:X2}" -f $px.R, $px.G, $px.B
            $colors[$key] = 1 + $colors[$key]
            $mask += '1'
          } else { $mask += '0' }
        }
      }
      if ($cnt -eq 0) { continue }
      $fill += $cnt
      if ($sig.ContainsKey($mask)) { $sig[$mask]++ } else { $sig[$mask] = 1 }
    }
  }
  $repeats = $sig.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 3
  $rep = ($repeats | ForEach-Object { $_.Value } | ForEach-Object { "x" + $_ }) -join ","
  $top = ($colors.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 4 | ForEach-Object { "#" + $_.Key }) -join " "
  $avgFill = if ($fill.Count) { [int](($fill | Measure-Object -Average).Average) } else { 0 }
  "{0}`t{1}x{2}`tgrid64={3}x{4}`tcells={5}`tdistinctShapes={6}`trepeats={7}`tfill={8}`t{9}" -f `
    $file.Name, $bmp.Width, $bmp.Height, ($bmp.Width / 64), ($bmp.Height / 64), $fill.Count, $sig.Count, $rep, $avgFill, $top
  $bmp.Dispose()
}
