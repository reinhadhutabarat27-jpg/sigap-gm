# SIGAP-GM untuk Windows - server lokal kecil (tanpa instalasi apa pun).
# Melayani folder "app" di http://localhost:8787 lalu membuka aplikasi di Edge/Chrome.
# localhost dianggap aman oleh browser: GPS, kamera, offline & "Instal aplikasi" berfungsi.
param([int]$Port = 8787, [switch]$Sembunyi) # -Sembunyi: dipakai pintasan hasil pemasang (tanpa jendela hitam)
$ErrorActionPreference = 'Stop'
$root = Join-Path (Split-Path -Parent $PSScriptRoot) 'app'
if (-not (Test-Path (Join-Path $root 'index.html'))) { $root = Split-Path -Parent $PSScriptRoot }
$root = [IO.Path]::GetFullPath($root)
$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.json'='application/json';
  '.webmanifest'='application/manifest+json'; '.png'='image/png'; '.jpg'='image/jpeg'; '.svg'='image/svg+xml'; '.ico'='image/x-icon';
  '.mp4'='video/mp4'; '.txt'='text/plain; charset=utf-8'; '.apk'='application/vnd.android.package-archive'; '.zip'='application/zip' }
function Buka($url) {
  if ($env:SIGAP_NO_BROWSER -eq '1') { return }
  $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  $chrome = @("$env:ProgramW6432\Google\Chrome\Application\chrome.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($edge) { Start-Process $edge "--app=$url" } elseif ($chrome) { Start-Process $chrome "--app=$url" } else { Start-Process $url }
}
function Pesan($t) {
  if ($Sembunyi) { Add-Type -AssemblyName System.Windows.Forms; [void][Windows.Forms.MessageBox]::Show($t, 'SIGAP-GM') } else { Write-Host $t; Read-Host 'Tekan Enter untuk keluar' }
}
$ciri = [Uri]::EscapeDataString($root)
$l = $null
foreach ($p in $Port..($Port + 10)) {
  try { $l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:$p/"); $l.Start(); $Port = $p; break } catch { $l = $null }
  # port terpakai: bila oleh SIGAP-GM sendiri, cukup buka lagi (pindah port = data di browser tampak kosong)
  $r = $null; try { $r = Invoke-WebRequest "http://localhost:$p/config.js" -UseBasicParsing -TimeoutSec 4 } catch { }
  if ($r -and "$($r.Content)" -match 'SIGAP_CONFIG') {
    if ("$($r.Headers['X-Sigap'])" -eq $ciri) { Buka "http://localhost:$p/"; exit 0 }
    Pesan 'SIGAP-GM dari folder lain masih berjalan. Tutup jendela hitamnya (atau mulai ulang laptop), lalu buka SIGAP-GM lagi.'; exit 0
  }
}
if (-not $l) { Pesan 'Gagal membuka port lokal 8787-8797.'; exit 1 }
$url = "http://localhost:$Port/"
Write-Host ''
Write-Host '  SIGAP-GM berjalan di' $url -ForegroundColor Cyan
Write-Host '  Biarkan jendela ini terbuka selama memakai aplikasi. Tutup jendela ini untuk berhenti.'
Write-Host ''
Buka $url
while ($l.IsListening) {
  try {
    $ctx = $l.GetContext(); $res = $ctx.Response
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if ($path.EndsWith('/')) { $path += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root ($path.TrimStart('/') -replace '/', [IO.Path]::DirectorySeparatorChar)))
    if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
      $ext = [IO.Path]::GetExtension($file).ToLower(); $res.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
      $res.Headers.Add('Cache-Control', 'no-cache'); $res.Headers.Add('X-Sigap', $ciri)
      $fs = [IO.File]::OpenRead($file); $res.ContentLength64 = $fs.Length
      try { $fs.CopyTo($res.OutputStream) } finally { $fs.Close() }
    } else { $res.StatusCode = 404; $b = [Text.Encoding]::UTF8.GetBytes('404'); $res.OutputStream.Write($b, 0, $b.Length) }
    $res.OutputStream.Close()
  } catch { }
}
