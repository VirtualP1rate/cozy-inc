# Builds a human-fillable validation pack for the sprite sheets:
#   docs/evidence/contact-sheet.html  - every populated cell labelled with its coordinate,
#                                        with a name box per cell and a "copy CSV" button.
#   assets/atlas-manifest.csv         - the same cells as rows, name column left blank.
# Cell content is decided by a person who can see the sheets; this tool only fixes the
# coordinate identity so a name can be attached unambiguously and re-checked.

param([string]$Root = "d:\projects\cozy_inc_1")

Add-Type -AssemblyName System.Drawing
$pitch = 64
$scale = 2
$sheets = Get-ChildItem (Join-Path $Root "assets/tiny-swords") -Filter *.png | Sort-Object Name

$csvLines = New-Object System.Collections.Generic.List[string]
$csvLines.Add("sheet,col,row,name,category")
$tableRows = New-Object System.Collections.Generic.List[string]
$cards = New-Object System.Collections.Generic.List[string]

foreach ($file in $sheets) {
  $bmp = [System.Drawing.Bitmap]::new($file.FullName)
  $cols = $bmp.Width / $pitch
  $rows = $bmp.Height / $pitch
  $labels = New-Object System.Text.StringBuilder

  for ($row = 0; $row -lt $rows; $row++) {
    for ($col = 0; $col -lt $cols; $col++) {
      $count = 0
      for ($y = 0; $y -lt 8; $y++) {
        for ($x = 0; $x -lt 8; $x++) {
          $px = $bmp.GetPixel($col * $pitch + $x * 8 + 4, $row * $pitch + $y * 8 + 4)
          if ($px.A -ge 10) { $count++; if ($count -ge 1) { break } }
        }
        if ($count -gt 0) { break }
      }
      if ($count -eq 0) { continue }

      $key = "$col,$row"
      $left = $col * $pitch * $scale
      $top = $row * $pitch * $scale
      $size = $pitch * $scale
      [void]$labels.AppendFormat('<div class="cell" style="left:{0}px;top:{1}px" title="{2} ({3})">{2} ({3})</div>', $left, $top, $file.Name, $key)
      $csvLines.Add(("{0},{1},{2},," -f $file.Name, $col, $row))
      [void]$tableRows.Add(('<tr><td>{0}</td><td>{1}</td><td><input data-cell="{0}" data-coord="{1}"></td><td><select><option></option><option>tile</option><option>building</option><option>unit</option><option>prop</option><option>frame</option></select></td></tr>' -f $file.Name, $key))
    }
  }

  $width = $cols * $pitch * $scale
  $height = $rows * $pitch * $scale
  $url = ($file.FullName -replace '\\', '/')
  [void]$cards.Add(('<section><h2>{0} - {1}x{2} grid</h2><div class="sheet"><img src="file:///{3}" style="width:{4}px;height:{5}px"><div class="overlay">{6}</div></div></section>' -f $file.Name, $cols, $rows, $url, $width, $height, $labels.ToString()))
  $bmp.Dispose()
}

$header = @'
<!doctype html>
<meta charset="utf-8">
<title>Sprite sheet validation pass</title>
<style>
  body { font-family: ui-sans-serif, system-ui, sans-serif; background:#14171f; color:#e8e6df; margin:24px; }
  h2 { font-size:14px; margin:20px 0 8px; color:#c6f0db; }
  .sheet { position:relative; }
  .sheet img { image-rendering:pixelated; background:#1d2129; }
  .overlay { position:absolute; inset:0; }
  .cell { position:absolute; width:128px; height:128px; outline:1px solid rgba(198,240,219,.4);
          font-size:10px; padding:2px; background:rgba(22,28,46,.5); }
  table { border-collapse:collapse; margin:12px 0 24px; font-size:13px; }
  th, td { border:1px solid #3a4150; padding:4px 8px; }
  input { width:180px; background:#1d2129; color:#e8e6df; border:1px solid #3a4150; padding:4px; }
  button { background:#2f966a; color:#fff; border:0; padding:8px 12px; cursor:pointer; }
  .note { color:#b6a66a; font-size:13px; max-width:70ch; }
</style>
<h1>Sprite sheet validation pass</h1>
<p class="note">Every row is one populated cell, keyed by sheet + coordinate. Fill the Name box, press
Copy CSV, and paste the result back. Naming is a human call: the pipeline can verify a name resolves
to a real cell, but it cannot infer what a cell depicts.</p>
<table><thead><tr><th>Sheet</th><th>Cell (col,row)</th><th>Name</th><th>Category</th></tr></thead><tbody>
'@

$script = @'
</tbody></table>
<button onclick="copyCsv()">Copy CSV</button>
<h2>Sheets</h2>
<script>
function copyCsv(){
  const rows = ['sheet,col,row,name,category'];
  document.querySelectorAll('tbody tr').forEach(tr => {
    const c = tr.querySelectorAll('td');
    rows.push('"' + c[0].textContent + '","' + c[1].textContent + '",' +
              c[2].querySelector('input').value + ',' + c[3].querySelector('select').value);
  });
  navigator.clipboard.writeText(rows.join('\n'));
}
</script>
'@

$html = $header + ($tableRows -join "`n") + $script + ($cards -join "`n")
Set-Content -Path (Join-Path $Root "assets/atlas-manifest.csv") -Value ($csvLines -join "`n") -Encoding utf8
Set-Content -Path (Join-Path $Root "docs/evidence/contact-sheet.html") -Value $html -Encoding utf8
"rows: " + ($csvLines.Count - 1)
