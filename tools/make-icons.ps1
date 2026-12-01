# Vygeneruje ikony aplikace Forma (PNG) do složky icons/
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $out | Out-Null

function New-Icon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.Clear([System.Drawing.Color]::FromArgb(255, 14, 15, 18))

  $lime = [System.Drawing.Color]::FromArgb(255, 200, 242, 90)
  $track = [System.Drawing.Color]::FromArgb(255, 33, 36, 43)
  $w = $size * 0.075
  $r = $size * 0.30
  $c = $size / 2
  $rect = New-Object System.Drawing.RectangleF ($c - $r), ($c - $r), (2 * $r), (2 * $r)

  $pt = New-Object System.Drawing.Pen $track, $w
  $g.DrawEllipse($pt, $rect)
  $pl = New-Object System.Drawing.Pen $lime, $w
  $pl.StartCap = 'Round'; $pl.EndCap = 'Round'
  $g.DrawArc($pl, $rect, -90, 290)

  $font = New-Object System.Drawing.Font 'Segoe UI Black', ($size * 0.30), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
  $brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 244, 245, 247))
  $g.DrawString('F', $font, $brush, (New-Object System.Drawing.RectangleF 0, ($size * 0.01), $size, $size), $sf)

  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

New-Icon 180 (Join-Path $out 'apple-touch-icon.png')
New-Icon 192 (Join-Path $out 'icon-192.png')
New-Icon 512 (Join-Path $out 'icon-512.png')
