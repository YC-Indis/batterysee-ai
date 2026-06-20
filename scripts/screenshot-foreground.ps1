# scripts/screenshot-foreground.ps1 - 激活浏览器窗口并截图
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

# 找到 Chrome 窗口
$chrome = Get-Process -Name "chrome" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -ne "" } | Select-Object -First 1

if ($chrome) {
    Write-Output "Found Chrome: $($chrome.MainWindowTitle)"
    [Win32]::ShowWindow($chrome.MainWindowHandle, 3)  # SW_MAXIMIZE
    [Win32]::SetForegroundWindow($chrome.MainWindowHandle)
} else {
    Write-Output "No Chrome window found"
}

Start-Sleep -Seconds 8  # 等待页面完全渲染

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bmp)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)

$out = "E:\Battery overseas AI\preview-screenshot.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bmp.Dispose()

Write-Output "Saved: $out ($((Get-Item $out).Length) bytes)"
