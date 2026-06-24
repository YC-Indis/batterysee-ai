# Show BatterySee local dev status
. "$PSScriptRoot\scripts\dev-common.ps1"

$root = Get-ProjectRoot
Write-Host "=== BatterySee Status ===" -ForegroundColor Cyan
Write-Host "Project: $root"
Write-Host ""

function Show-Service {
    param([string]$Name, [int]$Port, [scriptblock]$ExtraCheck)
    $listening = Test-PortListening -Port $Port
    if (-not $listening) {
        Write-Host "[OFF] $Name (port $Port)" -ForegroundColor Red
        return
    }
    $msg = "[ON ] $Name (port $Port)"
    if ($ExtraCheck) {
        $detail = & $ExtraCheck
        if ($detail) { $msg += " - $detail" }
    }
    Write-Host $msg -ForegroundColor Green
}

Show-Service "API" 8000 {
    if (Test-BatteryApiReady) { "routes OK (incl. trigger)" }
    else { "WARN: old/stale API — run .\stop-dev.ps1 then .\start-dev.ps1" }
}

Show-Service "Frontend" 5173 {
    $r = Invoke-DevHttp -Uri "http://127.0.0.1:5173/"
    if ($r.Ok) { "http://127.0.0.1:5173" }
}

$logDir = Join-Path $root "server\logs"
if (Test-Path $logDir) {
    Write-Host ""
    Write-Host "Logs:" -ForegroundColor DarkGray
    Get-ChildItem $logDir -Filter "*.log" -ErrorAction SilentlyContinue | ForEach-Object {
        Write-Host "  $($_.FullName)" -ForegroundColor DarkGray
    }
}
