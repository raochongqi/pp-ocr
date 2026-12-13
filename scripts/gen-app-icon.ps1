# 从设计源图生成一套应用图标（桌面 16 个 + 安卓 15 个），可选装回工程原位。
#
# 默认源图：.docs/design/icon-plate/mock.svg —— 满幅圆角白底（rx 224）+ 用户 2026-12-13 提供的字形
# （缩到 94% 居中），viewBox 1024，白底 #FFFFFF，字形 #107CEE。
# 字形原图（无底板）另存 .docs/design/app-icon/icon.svg，可用 -Source 指回去。
# 图标文件本身不进 git（.gitignore 覆盖 src-tauri/icons/ 与 android res/mipmap-*/），
# 所以换机器或新克隆要重跑本脚本，生成物才会回到原位。
#
# 用法：
#   .\gen-app-icon.ps1                                         # 默认源图，原色 #107CEE，出到 .dsh-tmp/app-icon/gen/107CEE
#   .\gen-app-icon.ps1 -Source .docs\design\app-icon\icon.svg   # 用无底板的旧源图
#   .\gen-app-icon.ps1 -Install                                # 生成并装到 src-tauri/icons 与安卓 res/mipmap-*
#
# -Ink 替换源图里除 id="plate" 以外的所有 fill（当前 mock.svg 里那就是字形）；白底与墨色同色时发警告、不拦。
#
# 依赖：node_modules 里的 @tauri-apps/cli（调用 npx tauri icon）。

param(
    [string]$Source = "",
    [string]$Ink = "#107CEE",
    [string]$Out = "",
    [switch]$Install
)

$ErrorActionPreference = "Stop"

# 大端读 32 位整数：ICNS 容器里所有长度都是大端，BitConverter 是小端，不能直接用。
function Read-BeUInt32([byte[]]$Bytes, [int]$Offset) {
    return ([uint32]$Bytes[$Offset] -shl 24) -bor ([uint32]$Bytes[$Offset + 1] -shl 16) -bor
           ([uint32]$Bytes[$Offset + 2] -shl 8) -bor [uint32]$Bytes[$Offset + 3]
}

# npx tauri icon 每次写出的 ICNS 条目顺序不同（内部哈希表迭代），整文件 sha256 也就每次都变。
# 这里按类型名排序重写一遍，让同一份源图得到逐字节相同的 icon.icns——「重跑一次生成，文件全等」
# 这条验收靠它成立。条目内容不动，只调顺序。
function Sort-IcnsEntries([string]$Path) {
    $bytes = [System.IO.File]::ReadAllBytes($Path)
    if ([System.Text.Encoding]::ASCII.GetString($bytes, 0, 4) -ne "icns") { throw "不是 ICNS 容器：$Path" }
    $total = Read-BeUInt32 $bytes 4
    $entries = @{}
    $i = 8
    while ($i -lt $total) {
        $name = [System.Text.Encoding]::ASCII.GetString($bytes, $i, 4)
        $len = Read-BeUInt32 $bytes ($i + 4)
        if ($len -lt 8 -or ($i + $len) -gt $bytes.Length) { throw "ICNS 条目长度非法：$name=$len" }
        $payload = New-Object byte[] ($len - 8)
        [Array]::Copy($bytes, $i + 8, $payload, 0, $len - 8)
        $entries[$name] = $payload
        $i += $len
    }
    if ($entries.Count -eq 0) { throw "ICNS 里没有条目：$Path" }

    $body = New-Object System.Collections.Generic.List[byte]
    foreach ($name in ($entries.Keys | Sort-Object)) {
        $payload = $entries[$name]
        $len = [uint32](8 + $payload.Length)
        $b0 = [byte](($len -shr 24) -band 0xFF)
        $b1 = [byte](($len -shr 16) -band 0xFF)
        $b2 = [byte](($len -shr 8) -band 0xFF)
        $b3 = [byte]($len -band 0xFF)
        $body.AddRange([byte[]][System.Text.Encoding]::ASCII.GetBytes($name))
        $body.AddRange([byte[]]@($b0, $b1, $b2, $b3))
        $body.AddRange($payload)
    }
    $size = [uint32](8 + $body.Count)
    $s0 = [byte](($size -shr 24) -band 0xFF)
    $s1 = [byte](($size -shr 16) -band 0xFF)
    $s2 = [byte](($size -shr 8) -band 0xFF)
    $s3 = [byte]($size -band 0xFF)
    $out = New-Object System.Collections.Generic.List[byte]
    $out.AddRange([byte[]]@(0x69, 0x63, 0x6E, 0x73, $s0, $s1, $s2, $s3))
    $out.AddRange($body)
    [System.IO.File]::WriteAllBytes($Path, $out.ToArray())

    # 自检：重写后的容器必须还能按同样的规则读回，条目内容逐个不变
    $check = [System.IO.File]::ReadAllBytes($Path)
    $written = Read-BeUInt32 $check 4
    if ($written -ne $out.Count) { throw "ICNS 重写后长度不符：$Path（头 $written / 实际 $($out.Count)）" }
    $i = 8
    $seen = 0
    while ($i -lt $check.Length) {
        $name = [System.Text.Encoding]::ASCII.GetString($check, $i, 4)
        $len = Read-BeUInt32 $check ($i + 4)
        if (-not $entries.ContainsKey($name)) { throw "ICNS 重写后出现未知条目：$name" }
        $payload = New-Object byte[] ($len - 8)
        [Array]::Copy($check, $i + 8, $payload, 0, $len - 8)
        if ([System.Convert]::ToBase64String($payload) -ne [System.Convert]::ToBase64String($entries[$name])) { throw "ICNS 重写后条目内容变了：$name" }
        $seen++
        $i += $len
    }
    if ($seen -ne $entries.Count) { throw "ICNS 重写后条目数不符：$seen / $($entries.Count)" }
    return $entries.Count
}

$repo = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($Source)) { $Source = ".docs\design\icon-plate\mock.svg" }
$srcSvg = $Source
if (-not [System.IO.Path]::IsPathRooted($srcSvg)) { $srcSvg = Join-Path $repo $srcSvg }
if (-not (Test-Path $srcSvg)) { throw "源图不存在：$srcSvg" }

# 换墨：id="plate" 的白底原样保留，其余 fill 换成 $Ink。
# resvg 按 viewBox 栅格化，源图里 width/height 的声明不影响输出（旧源图声明 128，实测与改成 1024 逐字节相同），
# 所以这里不动尺寸声明。
$text = [System.IO.File]::ReadAllText($srcSvg)
if ($text -notmatch 'fill="') { throw "源图里没有 fill 属性，无法换色：$srcSvg" }
$replInk = 'fill="' + $Ink + '"'

# 白底元素整段摘出来，换色时跳过它，换完原样放回——否则白底也会变成墨色，字形与底同色就看不出字形。
# 注意换的是「除白底以外」的全部 fill：给源图再加带 fill 的元素，它也会跟着换，这里不做字形 id 白名单。
$platePattern = '<[a-zA-Z]+[^>]*\bid="plate"[^>]*/>'
$sourceHasPlate = [regex]::IsMatch($text, $platePattern)
$plateMatch = [regex]::Match($text, $platePattern)
$plate = ""
$plateFill = ""
if ($sourceHasPlate) {
    if (-not $plateMatch.Success) { throw "白底定位失败：$srcSvg" }
    $plate = $plateMatch.Value
    $pm = [regex]::Match($plate, 'fill="([^"]*)"')
    if ($pm.Success) { $plateFill = $pm.Groups[1].Value }
    if ($plateFill -ne "" -and $plateFill -eq $Ink) {
        Write-Warning "字形墨色与白底同色（$Ink）：生成的图标看不出字形"
    }
    $head = $text.Substring(0, $plateMatch.Index) -replace 'fill="[^"]*"', $replInk
    $tail = $text.Substring($plateMatch.Index + $plateMatch.Length) -replace 'fill="[^"]*"', $replInk
    $derived = $head + $plate + $tail
}
else {
    $derived = $text -replace 'fill="[^"]*"', $replInk
}

# 自检：源图本来有白底，产物里那个白底就必须还在、fill 没被换掉。
# 这条能真的失败——把上面的保护逻辑改坏（M1 那种改法）会在这里抛错，而不是静默产出一块墨色底板。
if ($sourceHasPlate -and $plateFill -ne "") {
    $keep = 'id="plate"[^>]*fill="' + [regex]::Escape($plateFill) + '"'
    if (-not [regex]::IsMatch($derived, $keep)) { throw "换墨改坏了白底元素：$srcSvg" }
}
if ($derived -notmatch [regex]::Escape($replInk)) { throw "换墨后源图里找不到 $Ink：$srcSvg" }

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

# 让 icon.icns 可复现（条目排序），见上面的说明
$icnsCount = Sort-IcnsEntries (Join-Path $raw "icon.icns")
Write-Host ("icon.icns 规范化为 {0} 个有序条目" -f $icnsCount)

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
