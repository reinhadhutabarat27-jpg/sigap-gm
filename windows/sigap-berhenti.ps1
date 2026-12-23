# Menghentikan server lokal SIGAP-GM dari folder ini saja (dipakai pemasang saat memperbarui / menghapus).
$f = Join-Path $PSScriptRoot 'sigap-server.ps1'
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($f) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
