# scripts/navigate-and-screenshot.ps1
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@

$chrome = Get-Process -Name "chrome" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -ne "" } | Select-Object -First 1

if ($chrome) {
    [Win32]::ShowWindow($chrome.MainWindowHandle, 3)
    [Win32]::SetForegroundWindow($chrome.MainWindowHandle)
}

Start-Sleep 2

# 用 SendKeys 发 Ctrl+Shift+R 强制刷新（忽略缓存）
[System.Windows.Forms.SendKeys]::SendWait("^+r")
Write-Output "Sent Ctrl+Shift+R (hard refresh)"

Start-Sleep 10  # 等待页面完全加载渲染

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bmp)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)

$out = "E:\Battery overseas AI\preview-screenshot.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bmp.Dispose()

Write-Output "Saved: $out ($((Get-Item $out).Length) bytes)"
