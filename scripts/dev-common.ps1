# Shared helpers for BatterySee local dev (ASCII only — avoid encoding issues in PowerShell)

function Get-ProjectRoot {
    $dir = Split-Path -Parent $PSScriptRoot
    if (Test-Path (Join-Path $dir "package.json")) { return $dir }
    return (Get-Location).Path
}

function Stop-PortListener {
    param([int]$Port)
    $killed = @()
    $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    foreach ($c in ($conns | Select-Object -Property OwningProcess -Unique)) {
        $owningPid = $c.OwningProcess
        if (-not $owningPid) { continue }
        $proc = Get-Process -Id $owningPid -ErrorAction SilentlyContinue
        if ($proc) {
            Stop-Process -Id $owningPid -Force -ErrorAction SilentlyContinue
            $killed += "$($proc.ProcessName)($owningPid):$Port"
        }
    }
    return $killed
}

function Test-PortListening {
    param([int]$Port)
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Invoke-DevHttp {
    param(
        [string]$Uri,
        [string]$Method = "GET",
        [string]$Body = $null,
        [int]$TimeoutSec = 4
    )
    try {
        $params = @{
            Uri             = $Uri
            Method          = $Method
            UseBasicParsing  = $true
            TimeoutSec      = $TimeoutSec
        }
        if ($Body) {
            $params.Body = $Body
            $params.ContentType = "application/json"
        }
        $resp = Invoke-WebRequest @params
        return @{ Ok = $true; Status = [int]$resp.StatusCode; Content = $resp.Content }
    }
    catch {
        $code = $null
        if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
        return @{ Ok = $false; Status = $code; Content = $_.Exception.Message }
    }
}

function Test-BatteryApiReady {
    param([string]$Base = "http://127.0.0.1:8000")
    $health = Invoke-DevHttp -Uri "$Base/health"
    if (-not $health.Ok -or $health.Status -ne 200) { return $false }

    $openapi = Invoke-DevHttp -Uri "$Base/openapi.json" -TimeoutSec 8
    if (-not $openapi.Ok) { return $false }
    # 必须包含较新的接口（diagnostics / memory），否则视为旧版 API，需要重启
    return (($openapi.Content -match 'collect/start') -and ($openapi.Content -match 'diagnostics'))
}

function Wait-BatteryApiReady {
    param(
        [int]$Seconds = 45,
        [string]$Base = "http://127.0.0.1:8000"
    )
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-BatteryApiReady -Base $Base) { return $true }
        Start-Sleep -Milliseconds 800
    }
    return $false
}

function Ensure-ServerVenv {
    param([string]$ServerDir)
    $venvPy = Join-Path $ServerDir ".venv\Scripts\python.exe"
    if (-not (Test-Path $venvPy)) {
        Write-Host "[..] Creating Python venv..." -ForegroundColor Yellow
        Push-Location $ServerDir
        python -m venv .venv
        Pop-Location
    }
    $req = Join-Path $ServerDir "requirements.txt"
    $stamp = Join-Path $ServerDir ".venv\.deps-installed"
    if ((-not (Test-Path $stamp)) -or ((Get-Item $req).LastWriteTimeUtc -gt (Get-Item $stamp).LastWriteTimeUtc)) {
        Write-Host "[..] Installing Python deps (once)..." -ForegroundColor Yellow
        & $venvPy -m pip install -r $req -q 2>$null
        if ($LASTEXITCODE -eq 0) {
            New-Item -ItemType File -Path $stamp -Force | Out-Null
        }
    }
    return $venvPy
}

function Load-ServerEnv {
    param([string]$ServerDir)
    $envFile = Join-Path $ServerDir ".env"
    if (-not (Test-Path $envFile)) { return }
    Get-Content $envFile -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)$') {
            Set-Item -Path "env:$($matches[1].Trim())" -Value $matches[2].Trim()
        }
    }
}

function Start-BatteryApiProcess {
    param(
        [string]$Root,
        [ValidateSet("Hidden", "Normal", "Minimized")]
        [string]$WindowStyle = "Hidden"
    )
    $serverDir = Join-Path $Root "server"
    $logDir = Join-Path $serverDir "logs"
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null

    Load-ServerEnv -ServerDir $serverDir
    $python = Ensure-ServerVenv -ServerDir $serverDir

    if (-not $env:DATA_API_KEY) { $env:DATA_API_KEY = "dev-local-key-change-me" }
    if (-not $env:BATTERY_DB_PATH) { $env:BATTERY_DB_PATH = Join-Path $serverDir "data\battery.db" }
    $env:NO_PROXY = "localhost,127.0.0.1"
    $env:UVICORN_RELOAD = "1"

    $outLog = Join-Path $logDir "api.out.log"
    $errLog = Join-Path $logDir "api.err.log"
    $pidFile = Join-Path $logDir "api.pid"

    $proc = Start-Process `
        -FilePath $python `
        -ArgumentList "main.py" `
        -WorkingDirectory $serverDir `
        -WindowStyle $WindowStyle `
        -PassThru `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog

    Set-Content -Path $pidFile -Value $proc.Id -Encoding ASCII
    return @{
        Pid    = $proc.Id
        OutLog = $outLog
        ErrLog = $errLog
    }
}

function Start-BatteryWebProcess {
    param(
        [string]$Root,
        [ValidateSet("Hidden", "Normal", "Minimized")]
        [string]$WindowStyle = "Hidden"
    )
    $logDir = Join-Path $Root "server\logs"
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
    $outLog = Join-Path $logDir "web.out.log"
    $errLog = Join-Path $logDir "web.err.log"
    $pidFile = Join-Path $logDir "web.pid"

    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npm) { throw "npm not found. Install Node.js first." }

    $proc = Start-Process `
        -FilePath $npm.Source `
        -ArgumentList "run", "dev" `
        -WorkingDirectory $Root `
        -WindowStyle $WindowStyle `
        -PassThru `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog

    Set-Content -Path $pidFile -Value $proc.Id -Encoding ASCII
    return @{
        Pid    = $proc.Id
        OutLog = $outLog
        ErrLog = $errLog
    }
}

function Wait-FrontendReady {
    param([int]$Seconds = 40)
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-PortListening -Port 5173) {
            $p = Invoke-DevHttp -Uri "http://127.0.0.1:5173/" -TimeoutSec 3
            if ($p.Ok) { return $true }
        }
        Start-Sleep -Milliseconds 800
    }
    return $false
}
