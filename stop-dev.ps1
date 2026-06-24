# Stop BatterySee local dev processes (API :8000, Web :5173)
. "$PSScriptRoot\scripts\dev-common.ps1"

Write-Host "=== BatterySee Stop ===" -ForegroundColor Cyan

foreach ($port in @(8000, 5173)) {
    $killed = Stop-PortListener -Port $port
    if ($killed.Count) {
        Write-Host "[OK] Stopped port $port : $($killed -join ', ')" -ForegroundColor Green
    }
    else {
        Write-Host "[--] Port $port was not listening" -ForegroundColor DarkGray
    }
}

$logDir = Join-Path (Get-ProjectRoot) "server\logs"
foreach ($name in @("api.pid", "web.pid")) {
    $f = Join-Path $logDir $name
    if (Test-Path $f) { Remove-Item $f -Force -ErrorAction SilentlyContinue }
}

Write-Host "Done. Run .\start-dev.ps1 to start again." -ForegroundColor White
