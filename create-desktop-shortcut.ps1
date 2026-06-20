# 创建桌面快捷方式：BatterySee 本地开发
$root = "E:\Battery overseas AI"
$startScript = Join-Path $root "start-dev.ps1"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "BatterySee Dev.lnk"

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "powershell.exe"
$shortcut.Arguments = "-NoExit -ExecutionPolicy Bypass -File `"$startScript`""
$shortcut.WorkingDirectory = $root
$shortcut.Description = "Start BatterySee API and frontend"
$shortcut.Save()

Write-Host "已创建桌面快捷方式:" $shortcutPath
