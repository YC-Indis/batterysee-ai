# BatterySee one-click dev — API + Web
# Usage:
#   .\start-dev.ps1               start API + Web
#   .\start-dev.ps1 -OpenBrowser  start and open the cockpit
#   .\start-dev.ps1 -Restart      force restart API + Web
#   .\start-dev.ps1 -ShowWindows  show service console windows

param(
    [switch]$Restart,
    [switch]$ShowWindows,
    [switch]$OpenBrowser
)

. "$PSScriptRoot\scripts\dev-common.ps1"

$root = Get-ProjectRoot
$windowStyle = if ($ShowWindows) { "Normal" } else { "Hidden" }

Write-Host "=== BatterySee Dev ===" -ForegroundColor Cyan

if ($Restart) {
    Write-Host "[..] Restart requested - stopping 8000 / 5173..." -ForegroundColor Yellow
    Stop-PortListener -Port 8000 | Out-Null
    Stop-PortListener -Port 5173 | Out-Null
    Start-Sleep -Seconds 2
}

# --- API (port open != healthy; old API without new routes is restarted) ---
$apiOk = Test-BatteryApiReady
if ($apiOk -and -not $Restart) {
    Write-Host "[OK] API  http://127.0.0.1:8000" -ForegroundColor Green
}
else {
    if (Test-PortListening -Port 8000) {
        Write-Host "[!!] Port 8000 in use but API stale/outdated - restarting..." -ForegroundColor Yellow
        Stop-PortListener -Port 8000 | Out-Null
        Start-Sleep -Seconds 2
    }
    else {
        Write-Host "[..] Starting API..." -ForegroundColor Yellow
    }
    $api = Start-BatteryApiProcess -Root $root -WindowStyle $windowStyle
    if (Wait-BatteryApiReady) {
        Write-Host "[OK] API  http://127.0.0.1:8000  (PID $($api.Pid))" -ForegroundColor Green
    }
    else {
        Write-Host "[FAIL] API did not become ready. Log: $($api.ErrLog)" -ForegroundColor Red
        Write-Host "       Try: .\stop-dev.ps1  then  .\start-dev.ps1 -Restart" -ForegroundColor Yellow
        exit 1
    }
}

# --- Frontend ---
if ((Test-PortListening -Port 5173) -and -not $Restart) {
    Write-Host "[OK] Web  http://127.0.0.1:5173" -ForegroundColor Green
}
else {
    if (Test-PortListening -Port 5173) {
        Stop-PortListener -Port 5173 | Out-Null
        Start-Sleep -Seconds 1
    }
    Write-Host "[..] Starting frontend..." -ForegroundColor Yellow
    $web = Start-BatteryWebProcess -Root $root -WindowStyle $windowStyle
    if (Wait-FrontendReady) {
        Write-Host "[OK] Web  http://127.0.0.1:5173  (PID $($web.Pid))" -ForegroundColor Green
    }
    else {
        Write-Host "[WARN] Frontend slow or failed. Log: $($web.ErrLog)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Cockpit:  http://127.0.0.1:5173" -ForegroundColor White
Write-Host "API docs: http://127.0.0.1:8000/docs" -ForegroundColor DarkGray
Write-Host "Status:   .\status-dev.ps1     Stop: .\stop-dev.ps1" -ForegroundColor DarkGray
Write-Host "Keys:     fill platform RapidAPI keys on the cockpit's Content Search page" -ForegroundColor DarkGray

if ($OpenBrowser) {
    Start-Process "http://127.0.0.1:5173"
}
