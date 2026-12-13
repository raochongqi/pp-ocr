# 从设计源图生成一套应用图标（桌面 16 个 + 安卓 15 个），可选装回工程原位。
#
# 源图：.docs/design/app-icon/icon.svg（用户提供的单色路径，viewBox 1024，原色 #107CEE）。
# 图标文件本身不进 git（.gitignore 覆盖 src-tauri/icons/ 与 android res/mipmap-*/），
# 所以换机器或新克隆要重跑本脚本，生成物才会回到原位。
#
# 用法：
#   .\gen-app-icon.ps1                          # 原色 #107CEE，生成到 .dsh-tmp/app-icon/gen/107CEE
#   .\gen-app-icon.ps1 -Ink "#FFFFFF"           # 深色容器（深色任务栏 / 深色壁纸）用的白色墨
#   .\gen-app-icon.ps1 -Install                 # 生成并装到 src-tauri/icons 与安卓 res/mipmap-*
#   .\gen-app-icon.ps1 -Ink "#FFFFFF" -Install  # 装白色版
#
# 依赖：node_modules 里的 @tauri-apps/cli（调用 npx tauri icon）。

param(
    [string]$Ink = "#107CEE",
    [string]$Out = "",
    [switch]$Install
)

$ErrorActionPreference = "Stop"

$repo = Split-Path -Parent $PSScriptRoot
$srcSvg = Join-Path $repo ".docs\design\app-icon\icon.svg"
if (-not (Test-Path $srcSvg)) { throw "源图不存在：$srcSvg" }

# 换墨：把源图里所有 fill 换成目标色；同时把声明的 128 尺寸归一成 1024，
# 免得 resvg 先按 128 栅格化再放大会糊。
$text = [System.IO.File]::ReadAllText($srcSvg)
if ($text -notmatch 'fill="') { throw "源图里没有 fill 属性，无法换色：$srcSvg" }
$derived = $text -replace 'fill="[^"]*"', ('fill="' + $Ink + '"')
$derived = $derived -replace 'width="[^"]*"', 'width="1024"'
$derived = $derived -replace 'height="[^"]*"', 'height="1024"'

$slug = $Ink.TrimStart("#")
if ([string]::IsNullOrWhiteSpace($Out)) { $Out = Join-Path $repo ".dsh-tmp\app-icon\gen\$slug" }
New-Item -ItemType Directory -Force -Path $Out | Out-Null
$derivedPath = Join-Path $Out "icon-$slug.svg"
[System.IO.File]::WriteAllText($derivedPath, $derived)

$raw = Join-Path $Out "raw"
if (Test-Path $raw) { Remove-Item $raw -Recurse -Force }

Push-Location $repo
try {
    & npx tauri icon $derivedPath -o $raw
    if ($LASTEXITCODE -ne 0) { throw "npx tauri icon 失败（exit $LASTEXITCODE）" }
} finally {
    Pop-Location
}

# 与现有工程集合同名的 16 个桌面文件（tauri icon 还会多产 64x64.png，这里不要）
$desktop = @(
    "32x32.png", "128x128.png", "128x128@2x.png", "icon.png", "icon.icns", "icon.ico",
    "StoreLogo.png", "Square30x30Logo.png", "Square44x44Logo.png", "Square71x71Logo.png",
    "Square89x89Logo.png", "Square107x107Logo.png", "Square142x142Logo.png",
    "Square150x150Logo.png", "Square284x284Logo.png", "Square310x310Logo.png"
)
# 安卓 launcher 三件套 × 五档密度（AndroidManifest 引用 @mipmap/ic_launcher）
$android = @("mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi")
$launcher = @("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png")

$missing = @()
foreach ($name in $desktop) { if (-not (Test-Path (Join-Path $raw $name))) { $missing += $name } }
foreach ($d in $android) {
    foreach ($name in $launcher) {
        $p = Join-Path (Join-Path $raw "android\mipmap-$d") $name
        if (-not (Test-Path $p)) { $missing += "mipmap-$d/$name" }
    }
}
if ($missing.Count -gt 0) { throw ("生成的集合缺文件：" + ($missing -join ", ")) }

if (-not $Install) {
    Write-Host "已生成（未安装）：$raw"
    Write-Host ("桌面 {0} 个 + 安卓 {1} 个；要装回原位加 -Install" -f $desktop.Count, ($android.Count * $launcher.Count))
    exit 0
}

$iconsDir = Join-Path $repo "src-tauri\icons"
New-Item -ItemType Directory -Force -Path $iconsDir | Out-Null
foreach ($name in $desktop) { Copy-Item (Join-Path $raw $name) (Join-Path $iconsDir $name) -Force }

$resDir = Join-Path $repo "src-tauri\gen\android\app\src\main\res"
foreach ($d in $android) {
    $dst = Join-Path $resDir "mipmap-$d"
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    foreach ($name in $launcher) { Copy-Item (Join-Path (Join-Path $raw "android\mipmap-$d") $name) (Join-Path $dst $name) -Force }
}

Write-Host "已安装："
Write-Host ("  {0}  ← 桌面 {1} 个" -f $iconsDir, $desktop.Count)
Write-Host ("  {0}\mipmap-*  ← 安卓 {1} 个" -f $resDir, ($android.Count * $launcher.Count))
Write-Host "这些文件被 .gitignore 覆盖，不进提交；换机器重跑本脚本即可。"
