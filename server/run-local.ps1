# Run API in THIS terminal (for debugging). Prefer repo root: .\start-dev.ps1
Set-Location $PSScriptRoot

. (Join-Path (Split-Path $PSScriptRoot -Parent) "scripts\dev-common.ps1")

Load-ServerEnv -ServerDir $PSScriptRoot
$python = Ensure-ServerVenv -ServerDir $PSScriptRoot

if (-not $env:DATA_API_KEY) { $env:DATA_API_KEY = "dev-local-key-change-me" }
if (-not $env:BATTERY_DB_PATH) { $env:BATTERY_DB_PATH = Join-Path $PSScriptRoot "data\battery.db" }
$env:NO_PROXY = "localhost,127.0.0.1"
$env:UVICORN_RELOAD = "1"

Write-Host "API:  http://127.0.0.1:8000"
Write-Host "Docs: http://127.0.0.1:8000/docs"
Write-Host "Stop: Ctrl+C  or  ..\stop-dev.ps1"
if ($env:DEEPSEEK_API_KEY) {
    Write-Host "LLM:  DeepSeek ($env:DEEPSEEK_MODEL)"
} else {
    Write-Host "LLM:  not configured (copy .env.example to .env)"
}

& $python main.py
