# BatterySee local dev: API + frontend
# Usage: .\start-dev.ps1

$root = $PSScriptRoot
$serverDir = Join-Path $root "server"
$apiScript = Join-Path $serverDir "run-local.ps1"

function Test-Port([int]$port) {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    return [bool]$conn
}

Write-Host "=== BatterySee Dev ===" -ForegroundColor Cyan

if (Test-Port 8000) {
    Write-Host "[OK] API  http://127.0.0.1:8000" -ForegroundColor Green
} else {
    Write-Host "[..] Starting API..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", $apiScript
    Start-Sleep -Seconds 4
}

if (Test-Port 5173) {
    Write-Host "[OK] Web  http://127.0.0.1:5173" -ForegroundColor Green
} else {
    Write-Host "[..] Starting frontend..." -ForegroundColor Yellow
    $feCmd = "Set-Location -LiteralPath '$root'; npm run dev"
    Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $feCmd
    Start-Sleep -Seconds 3
}

Write-Host ""
Write-Host "Open in browser: http://127.0.0.1:5173" -ForegroundColor White
Write-Host "API docs:        http://127.0.0.1:8000/docs" -ForegroundColor DarkGray
Write-Host "n8n (optional):  http://localhost:5678" -ForegroundColor DarkGray
