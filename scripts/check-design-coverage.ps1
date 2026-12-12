<#
.SYNOPSIS
  UI 设计规格覆盖核对：把源码里数得出来的界面事实与设计规格、样张对账。

.DESCRIPTION
  做四件事：
  1. 从 src/App.tsx 与 src/styles.css 抽出可机械枚举的界面事实——组件函数名、状态字段名、动画关键帧名、具名常量——逐条检查是否出现在设计规格 spec.md 里；
  2. 从 spec.md 的 §4.2 抽出动效编号（A1…），检查动效样张 motion.html 里每条都有演示；
  3. 从 spec.md 的 §3.2 抽出界面变换编号（T1…），检查 motion.html 里每条都有说明；
  4. 从 spec.md 的 §5 抽出边界小节号（5.1…），检查边界样张 edges.html 里每节都有对应样张。

  这个脚本只核对「有没有写到、有没有对应样张」，不判断「写得对不对」。行为是否正确仍由人读规格判断。

.PARAMETER RepoRoot
  仓库根目录，默认取本脚本所在目录的上一级。

.PARAMETER Spec
  设计规格路径，默认 <RepoRoot>/.docs/design/ui-design-spec/spec.md。

.EXAMPLE
  pwsh -NoProfile -File scripts/check-design-coverage.ps1
  → 覆盖 100%，退出码 0

.EXAMPLE
  pwsh -NoProfile -File scripts/check-design-coverage.ps1 -Spec .docs/design/ui-design-spec/spec.md
  → 指定另一份规格做比对

.OUTPUTS
  末行是汇总：全中时为「覆盖 100%」，有漏项时为「覆盖 n/m：…」。退出码 0 全覆盖、1 有漏项、3 缺文件。
#>
param(
  [string]$RepoRoot = "",
  [string]$Spec = ""
)

$ErrorActionPreference = "Stop"

if ($RepoRoot -eq "") {
  $RepoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
}
if ($Spec -eq "") {
  $Spec = Join-Path $RepoRoot ".docs/design/ui-design-spec/spec.md"
}

<#
.SYNOPSIS
  读取文件全文，文件不存在时以退出码 3 结束。
.PARAMETER Path
  文件路径。
.PARAMETER Label
  出错时打印的用途说明。
#>
function Read-Required([string]$Path, [string]$Label) {
  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
    Write-Output "✗ 找不到 $Label：$Path"
    exit 3
  }
  return Get-Content -Raw -LiteralPath $Path
}

<#
.SYNOPSIS
  用正则从文本里取唯一匹配项（去重、排序）。
.PARAMETER Text
  待扫描的文本。
.PARAMETER Pattern
  带一个捕获组的正则。
#>
function Get-Tokens([string]$Text, [string]$Pattern) {
  $found = @()
  foreach ($m in [regex]::Matches($Text, $Pattern)) {
    $found += $m.Groups[1].Value
  }
  return @($found | Sort-Object -Unique)
}

$appPath = Join-Path $RepoRoot "src/App.tsx"
$cssPath = Join-Path $RepoRoot "src/styles.css"
$motionPath = Join-Path $RepoRoot ".docs/design/ui-design-spec/motion.html"
$edgesPath = Join-Path $RepoRoot ".docs/design/ui-design-spec/edges.html"

$appText = Read-Required $appPath "前端组件源码"
$cssText = Read-Required $cssPath "样式表"
$specText = Read-Required $Spec "设计规格"
$motionText = Read-Required $motionPath "动效样张"
$edgesText = Read-Required $edgesPath "边界样张"

# ── 一、源码事实 → 规格正文 ─────────────────────────────
$sourceGroups = @(
  @{ Name = "组件"; Tokens = (Get-Tokens $appText '(?m)^function ([A-Z]\w*)') },
  @{ Name = "状态"; Tokens = (Get-Tokens $appText 'const \[(\w+), set') },
  @{ Name = "动画"; Tokens = (Get-Tokens $cssText '@keyframes ([\w-]+)') },
  @{ Name = "常量"; Tokens = (Get-Tokens $appText 'const (WIDE|IMPORT_H|DRAWER_RATIO)\b') }
)

# ── 二、规格编号 → 样张 ─────────────────────────────────
$sampleGroups = @(
  @{ Name = "动效样张"; Tokens = (Get-Tokens $specText '\| (A\d+) \|'); Text = $motionText; Attr = 'data-anim' },
  @{ Name = "变换说明"; Tokens = (Get-Tokens $specText '\| (T\d+) \|'); Text = $motionText; Attr = 'data-trans' },
  @{ Name = "边界样张"; Tokens = (Get-Tokens $specText '(?m)^### (5\.\d) '); Text = $edgesText; Attr = 'data-sec' }
)

$total = 0
$hit = 0
$missing = @()

foreach ($g in $sourceGroups) {
  $inGroup = 0
  $groupHit = 0
  foreach ($t in $g.Tokens) {
    $inGroup++
    $total++
    $pattern = '(?<![\w-])' + [regex]::Escape($t) + '(?![\w-])'
    if ($specText -match $pattern) { $hit++; $groupHit++ }
    else { $missing += ("{0}：{1}" -f $g.Name, $t) }
  }
  Write-Output ("{0} {1}/{2}" -f $g.Name, $groupHit, $inGroup)
}

foreach ($g in $sampleGroups) {
  $inGroup = 0
  $groupHit = 0
  foreach ($t in $g.Tokens) {
    $inGroup++
    $total++
    $needle = '{0}="{1}"' -f $g.Attr, $t
    if ($g.Text.Contains($needle)) { $hit++; $groupHit++ }
    else { $missing += ("{0}：{1}" -f $g.Name, $t) }
  }
  Write-Output ("{0} {1}/{2}" -f $g.Name, $groupHit, $inGroup)
}

if ($total -eq 0) {
  Write-Output "✗ 没有抽到任何事实或编号，检查正则是否与当前源码 / 规格结构匹配"
  exit 3
}

if ($missing.Count -eq 0) {
  Write-Output "覆盖 100%：$hit/$total"
  exit 0
}

Write-Output "覆盖 $hit/$total：以下条目没有落点"
foreach ($m in $missing) { Write-Output ("  - " + $m) }
exit 1
