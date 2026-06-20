# 带代理启动 n8n（国内访问 RapidAPI 需要）
# 用法：先改 n8n/config/proxy.json 里的端口，再运行本脚本

$proxyFile = Join-Path $PSScriptRoot "config\proxy.json"
$proxy = "http://127.0.0.1:7890"
if (Test-Path $proxyFile) {
    $cfg = Get-Content $proxyFile -Raw | ConvertFrom-Json
    if ($cfg.http_proxy) { $proxy = $cfg.http_proxy }
}

Write-Host "Using proxy: $proxy"
$env:HTTP_PROXY = $proxy
$env:HTTPS_PROXY = $proxy
$env:ALL_PROXY = $proxy
$env:NO_PROXY = "localhost,127.0.0.1"

n8n start
