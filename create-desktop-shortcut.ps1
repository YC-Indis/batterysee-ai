# Desktop shortcut: BatterySee Dev (health-checked start)
$root = $PSScriptRoot
$startScript = Join-Path $root "start-dev.ps1"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "BatterySee Dev.lnk"

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "powershell.exe"
$shortcut.Arguments = "-NoExit -ExecutionPolicy Bypass -File `"$startScript`" -OpenBrowser"
$shortcut.WorkingDirectory = $root
$shortcut.Description = "BatterySee: start API + frontend (health check)"
$shortcut.Save()

Write-Host "Desktop shortcut:" $shortcutPath
Write-Host "Tip: run .\stop-dev.ps1 to stop all dev processes."
