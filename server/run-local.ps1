# Local API server
Set-Location $PSScriptRoot

if (Test-Path .env) {
    Get-Content .env -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)$') {
            Set-Item -Path "env:$($matches[1].Trim())" -Value $matches[2].Trim()
        }
    }
}

if (-not (Test-Path .venv)) {
    python -m venv .venv
}

.\.venv\Scripts\Activate.ps1
$env:NO_PROXY = "localhost,127.0.0.1"
pip install -r requirements.txt -q

if (-not $env:DATA_API_KEY) { $env:DATA_API_KEY = "dev-local-key-change-me" }
if (-not $env:BATTERY_DB_PATH) { $env:BATTERY_DB_PATH = Join-Path $PSScriptRoot "data\battery.db" }

Write-Host "API:  http://127.0.0.1:8000"
Write-Host "Docs: http://127.0.0.1:8000/docs"
if ($env:DEEPSEEK_API_KEY) {
    Write-Host "LLM:  DeepSeek ($env:DEEPSEEK_MODEL)"
} else {
    Write-Host "LLM:  not configured (copy .env.example to .env)"
}

python main.py
