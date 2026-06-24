# 本机 -> 腾讯云服务器：上传并解压
# 用法: .\scripts\deploy-upload.ps1

$ErrorActionPreference = "Stop"
$HostIP = "124.156.203.234"
$User = "ubuntu"
$Package = Join-Path $env:USERPROFILE "Desktop\battery-deploy.tgz"
$ProjectRoot = Split-Path $PSScriptRoot -Parent

if (-not (Test-Path $Package)) {
    Write-Host "打包中..."
    Push-Location $ProjectRoot
    tar -czf $Package `
        --exclude=node_modules `
        --exclude=server/.venv `
        --exclude=server/data `
        --exclude=server/__pycache__ `
        --exclude=.git `
        --exclude=dist `
        --exclude=demo `
        .
    Pop-Location
}

Write-Host "上传到 ${User}@${HostIP} ...（请输入密码）"
scp $Package "${User}@${HostIP}:~/battery-deploy.tgz"

Write-Host "远程解压..."
$remote = "mkdir -p ~/battery-overseas-ai && cd ~/battery-overseas-ai && tar -xzf ~/battery-deploy.tgz && ls -la"
ssh "${User}@${HostIP}" $remote

Write-Host ""
Write-Host "上传完成。请在服务器执行:"
Write-Host "  cd ~/battery-overseas-ai && sudo docker compose up -d --build"
Write-Host "浏览器: http://${HostIP}:8080"
