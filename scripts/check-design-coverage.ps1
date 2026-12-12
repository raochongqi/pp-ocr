<#
.SYNOPSIS
  UI 设计规格覆盖核对：把源码里数得出来的界面事实与设计规格对账。

.DESCRIPTION
  从 src/App.tsx 与 src/styles.css 里抽出可机械枚举的界面事实——组件函数名、状态字段名、
  动画关键帧名、具名常量——逐条检查它们是否出现在设计规格 .docs/design/ui-design-spec/spec.md 里。
  任何一条没出现都算遗漏：说明规格漏写了这个组件、状态、动画或常量。

  这个脚本只核对「有没有写到」，不判断「写得对不对」。写法是否覆盖全部行为，仍由人读规格判断。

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

$appPath = Join-Path $RepoRoot "src/App.tsx"
$cssPath = Join-Path $RepoRoot "src/styles.css"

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

$appText = Read-Required $appPath "前端组件源码"
$cssText = Read-Required $cssPath "样式表"
$specText = Read-Required $Spec "设计规格"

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

$components = Get-Tokens $appText '(?m)^function ([A-Z]\w*)'
$states = Get-Tokens $appText 'const \[(\w+), set'
$keyframes = Get-Tokens $cssText '@keyframes ([\w-]+)'
$constants = Get-Tokens $appText 'const (WIDE|IMPORT_H|DRAWER_RATIO)\b'

$groups = @(
  @{ Name = "组件"; Tokens = $components },
  @{ Name = "状态"; Tokens = $states },
  @{ Name = "动画"; Tokens = $keyframes },
  @{ Name = "常量"; Tokens = $constants }
)

$total = 0
$hit = 0
$missing = @()

foreach ($g in $groups) {
  $inGroup = 0
  $groupHit = 0
  foreach ($t in $g.Tokens) {
    $inGroup++
    $total++
    $pattern = '(?<![\w-])' + [regex]::Escape($t) + '(?![\w-])'
    if ($specText -match $pattern) {
      $hit++
      $groupHit++
    } else {
      $missing += ("{0}：{1}" -f $g.Name, $t)
    }
  }
  Write-Output ("{0} {1}/{2}" -f $g.Name, $groupHit, $inGroup)
}

if ($total -eq 0) {
  Write-Output "✗ 没有从源码里抽到任何界面事实，检查正则是否与当前源码结构匹配"
  exit 3
}

if ($missing.Count -eq 0) {
  Write-Output "覆盖 100%：$hit/$total"
  exit 0
}

Write-Output "覆盖 $hit/$total：以下界面事实没有写进规格"
foreach ($m in $missing) { Write-Output ("  - " + $m) }
exit 1
