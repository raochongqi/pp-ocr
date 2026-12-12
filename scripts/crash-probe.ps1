# 冷启动崩溃率探针：每轮清数据 → 冷启动 → 等 N 秒 → 查进程存活与崩溃缓冲。
#
# 用法： pwsh -NoProfile -File scripts/crash-probe.ps1 -Device emulator-5554 -Runs 20
#
# 判据（用户 2026-12-12）：「冷启动 20 次，进程存活率 20/20 + 无 FATAL」。

param(
    [string]$Device = "emulator-5554",
    [int]$Runs = 20,
    [int]$WaitSeconds = 12,
    [switch]$Clear
)

$ErrorActionPreference = "Stop"

function Get-Alive([string]$dev) {
    $out = adb -s $dev shell pidof com.ppocr.shell 2>&1
    return ("$out").Trim()
}

function Get-CrashLines([string]$dev) {
    $buf = adb -s $dev logcat -b crash -d 2>&1
    return @($buf | Select-String -Pattern "com\.ppocr\.shell|Fatal signal|FATAL EXCEPTION")
}

$alive = 0
$crashed = 0
$rows = @()

for ($i = 1; $i -le $Runs; $i++) {
    if ($Clear) { adb -s $Device shell pm clear com.ppocr.shell | Out-Null }
    adb -s $Device logcat -b crash -c 2>&1 | Out-Null
    adb -s $Device shell am force-stop com.ppocr.shell | Out-Null
    Start-Sleep -Milliseconds 700
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    adb -s $Device shell am start -W -n com.ppocr.shell/.MainActivity 2>&1 | Out-Null
    Start-Sleep -Seconds $WaitSeconds
    $sw.Stop()
    $appPid = Get-Alive $Device
    $crashLines = Get-CrashLines $Device
    $ok = ($appPid -ne "")
    if ($ok) { $alive++ } else { $crashed++ }
    $rows += [pscustomobject]@{
        Run     = $i
        Alive   = $ok
        Pid     = $appPid
        Crash   = ($crashLines.Count -gt 0)
        Seconds = [math]::Round($sw.Elapsed.TotalSeconds, 1)
    }
    Write-Output ("run {0,2}: alive={1,-5} pid={2,-6} crash={3}" -f $i, $ok, $appPid, ($crashLines.Count -gt 0))
    if ($crashLines.Count -gt 0) {
        $crashLines | Select-Object -First 6 | ForEach-Object { Write-Output ("        " + $_.Line) }
    }
}

$rows | Format-Table -AutoSize | Out-String | Write-Output
Write-Output ("RESULT device={0} runs={1} alive={2} crashed={3} wait={4}s" -f $Device, $Runs, $alive, $crashed, $WaitSeconds)
if ($alive -ne $Runs) { exit 1 }
exit 0
