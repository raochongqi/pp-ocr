<#
.SYNOPSIS
  重入探针：按用户的复现序列「启动应用 → 点返回 → 再进入」连续跑 N 轮，判定重入后的界面是否正常。

.DESCRIPTION
  与冷启动探针（scripts/crash-probe.ps1）测的不是一件事：这里测的是「返回之后重新进入」。

  判据三条，任一不成立都算重入失败。三个量的含义固定（别按直觉猜）：
  1) `RustWebView`：重入后 `dumpsys activity top` 的视图层级里必须有 com.ppocr.shell.RustWebView。
     有 = WebView 被建出来了；没有 = Activity 是空壳（就是用户看到的白屏）。
  2) 颜色档：截图的**内容区**（掐掉上下各 12%、左右各 5% 的系统栏与边缘）按 RGB 各 8 档量化，
     数不重复的档位数。实测参考值：纯底色白屏 0–2 档（-MinColors 默认 6 就会判红）；
     应用正常界面 6–9 档；系统启动器/应用抽屉 40 档以上。所以 41 档不是「更好」，
     它说明取到的是启动器画面而不是本应用 —— 这类轮次会先被第 3 条判掉。
  3) 顶层是不是本应用：`dumpsys activity top` 里必须有 `ACTIVITY com.ppocr.shell`。
     没有就说明重入后顶层是别的界面（常见是启动器），无论颜色档多高都判 blank。
  崩溃另用 crash 缓冲判（Fatal signal / FATAL EXCEPTION）。
  每轮还会打印「返回后 pid」与「重入 pid」：两者相同说明进程被复用（旧包会走坏掉的热启动路径），
  返回后 pid 为空说明进程已结束（本支修法下就是这样，重入即冷启动）。

.PARAMETER Device
  adb 序列号。默认 emulator-5554（Android 8 / WebView 69，崩溃高发的那台）。

.PARAMETER Runs
  轮数。默认 10。

.PARAMETER HoldSeconds
  第一次进入后停留多久再按返回。默认 4 秒。

.PARAMETER BackWaitSeconds
  按返回后等多久再重新进入。默认 2 秒。

.PARAMETER WaitSeconds
  重新进入后最多等多久让界面画出来（WebView 出现 + 颜色档数达标）。默认 15 秒。

.PARAMETER MinColors
  内容区至少要有的颜色档数（RGB 各 8 档量化）。整屏纯底色是 1–2 档。默认 6。

.PARAMETER OutDir
  截图目录。默认 .dsh-tmp/q07-startup-crash/evidence。

.OUTPUTS
  逐轮一行；末行 RESULT device=<序列号> runs=<N> ok=<n> blank=<n> crash=<n>。ok 不等于 runs 时 exit 1。

.EXAMPLE
  pwsh -NoProfile -File scripts/reentry-probe.ps1 -Device emulator-5554 -Runs 10

.EXAMPLE
  pwsh -NoProfile -File scripts/reentry-probe.ps1 -Device emulator-5556 -Runs 10 -OutDir .dsh-tmp/q07-startup-crash/evidence/5556
#>
param(
    [string]$Device = "emulator-5554",
    [int]$Runs = 10,
    [int]$HoldSeconds = 4,
    [int]$BackWaitSeconds = 2,
    [int]$WaitSeconds = 15,
    [int]$MinColors = 6,
    [string]$OutDir = ".dsh-tmp/q07-startup-crash/evidence"
)

$ErrorActionPreference = "Continue"
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $OutDir | Out-Null

function Get-Pid([string]$dev) {
    return ((adb -s $dev shell pidof com.ppocr.shell 2>&1) -join "").Trim()
}

function Get-TopDump([string]$dev) {
    return ((adb -s $dev shell dumpsys activity top 2>&1) -join [Environment]::NewLine)
}

function Get-CrashLines([string]$dev) {
    return @(adb -s $dev logcat -b crash -d 2>&1 | Select-String -Pattern "Fatal signal|FATAL EXCEPTION")
}

# 内容区（掐掉系统栏）里的颜色档数：纯底色页面只有 1–2 档，真界面远不止。
function Get-ContentColors([string]$png) {
    $bmp = [System.Drawing.Bitmap]::FromFile((Resolve-Path $png))
    try {
        $buckets = New-Object "System.Collections.Generic.HashSet[int]"
        $x0 = [int]($bmp.Width * 0.05); $x1 = [int]($bmp.Width * 0.95)
        $y0 = [int]($bmp.Height * 0.12); $y1 = [int]($bmp.Height * 0.88)
        $stepX = [Math]::Max(1, [int](($x1 - $x0) / 40))
        $stepY = [Math]::Max(1, [int](($y1 - $y0) / 60))
        for ($y = $y0; $y -lt $y1; $y += $stepY) {
            for ($x = $x0; $x -lt $x1; $x += $stepX) {
                $c = $bmp.GetPixel($x, $y)
                $null = $buckets.Add((($c.R -shr 5) -shl 6) -bor (($c.G -shr 5) -shl 3) -bor ($c.B -shr 5))
            }
        }
        return $buckets.Count
    } finally { $bmp.Dispose() }
}

# 等本应用拿到焦点，返回它花了多少毫秒；超时返回 -1。
function Wait-Focused([string]$dev, [int]$seconds) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    while ($sw.Elapsed.TotalSeconds -lt $seconds) {
        if ((Get-FocusDump $dev) -match "com\.ppocr\.shell") { return [int]$sw.Elapsed.TotalMilliseconds }
        Start-Sleep -Milliseconds 300
    }
    return -1
}

function Get-FocusDump([string]$dev) {
    return ((adb -s $dev shell dumpsys window 2>&1 | Select-String -Pattern "mCurrentFocus=" | Select-Object -First 1).ToString())
}

$ok = 0; $blank = 0; $crash = 0; $skipped = 0
$rows = @()

for ($i = 1; $i -le $Runs; $i++) {
    adb -s $Device shell am force-stop com.ppocr.shell | Out-Null
    Start-Sleep -Milliseconds 700
    adb -s $Device logcat -b crash -c 2>&1 | Out-Null

    adb -s $Device shell am start -n com.ppocr.shell/.MainActivity | Out-Null
    $focusMs = Wait-Focused $Device 10
    if ($focusMs -lt 0) {
        $skipped++
        Write-Output ("run {0,2}: skip  进入后 10s 内本应用没拿到焦点，跳过这一轮" -f $i)
        $rows += [pscustomobject]@{ Run = $i; Kind = "skip"; ColdPid = ""; AfterBackPid = ""; ReenterPid = ""; Warm = $false; WebViewMs = 0; Colors = 0 }
        continue
    }
    Start-Sleep -Seconds $HoldSeconds
    $coldPid = Get-Pid $Device

    adb -s $Device shell input keyevent KEYCODE_BACK
    Start-Sleep -Seconds $BackWaitSeconds
    $afterBackPid = Get-Pid $Device

    adb -s $Device shell am start -n com.ppocr.shell/.MainActivity | Out-Null
    $shot = Join-Path $OutDir ("reentry-{0}-{1}.png" -f $Device, $i)
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $hasWebView = $false
    $isOurActivity = $false
    $colors = 0
    while ($sw.Elapsed.TotalSeconds -lt $WaitSeconds) {
        Start-Sleep -Milliseconds 400
        $top = Get-TopDump $Device
        $isOurActivity = $top -match "ACTIVITY com\.ppocr\.shell"
        $hasWebView = $hasWebView -or ($top -match "RustWebView")
        if (-not $hasWebView) { continue }
        adb -s $Device exec-out screencap -p > $shot
        $colors = Get-ContentColors $shot
        if ($colors -ge $MinColors) { break }
    }
    $sw.Stop()
    $paintMs = [int]$sw.Elapsed.TotalMilliseconds
    $reenterPid = Get-Pid $Device
    $warm = ($afterBackPid -ne "") -and ($afterBackPid -eq $reenterPid)
    $crashLines = Get-CrashLines $Device

    $kind = "ok"
    $why = ""
    if ($crashLines.Count -gt 0) { $kind = "crash"; $crash++; $why = "crash 缓冲有 FATAL" }
    elseif (-not $isOurActivity) { $kind = "blank"; $blank++; $why = "重新进入后顶层不是本应用" }
    elseif (-not $hasWebView) { $kind = "blank"; $blank++; $why = "等 ${WaitSeconds}s 也没出现 WebView" }
    elseif ($colors -lt $MinColors) { $kind = "blank"; $blank++; $why = "WebView 在，但画面只有 $colors 档颜色" }
    else { $ok++ }

    $mode = if ($warm) { "复用进程" } else { "全新进程" }
    Write-Output ("run {0,2}: {1,-5} 冷启动pid={2,-6} 返回后pid={3,-6} 重入pid={4,-6} {5} 画面出来={6}ms 颜色={7,3}档{8}" -f $i, $kind, $coldPid, $afterBackPid, $reenterPid, $mode, $paintMs, $colors, $(if ($why) { "  ← " + $why } else { "" }))
    if ($crashLines.Count -gt 0) {
        $crashLines | Select-Object -First 4 | ForEach-Object { Write-Output ("        " + $_.Line) }
    }
    $rows += [pscustomobject]@{ Run = $i; Kind = $kind; ColdPid = $coldPid; AfterBackPid = $afterBackPid; ReenterPid = $reenterPid; Warm = $warm; PaintMs = $paintMs; Colors = $colors }
}

$rows | Format-Table -AutoSize | Out-String | Write-Output
Write-Output ("RESULT device={0} runs={1} ok={2} blank={3} crash={4} skip={5}" -f $Device, $Runs, $ok, $blank, $crash, $skipped)
if ($ok -ne $Runs) { exit 1 }
exit 0

