# 应用图标（PP-OCRv6）

设计源图与生成说明。**图标文件本身不进 git**（`.gitignore` 覆盖 `src-tauri/icons/` 与安卓 `res/mipmap-*/`），
所以换机器、新克隆、或合并到主仓之后，都要按这里的命令重新生成一次——源图在 git 里，生成物不在。

## 文件

| 路径 | 是什么 | 进 git |
|---|---|---|
| `icon.svg` | 设计源图（用户 2026-12-13 提供，逐字节未改）：取景框四角 +「A」，单色 `#107CEE`，viewBox 1024 | 是 |
| `DESIGN.lock` | 设计锁：源图 sha256 + 用户批准原话 | 是 |
| `scripts/gen-app-icon.ps1` | 生成器：出全套位图，可选装回原位 | 是 |
| `src-tauri/icons/`（16 个） | 桌面图标集（ico / icns / 多尺寸 png / Appx 方块） | 否 |
| `src-tauri/gen/android/app/src/main/res/mipmap-*/`（15 个） | 安卓 launcher 三件套 × 五档密度 | 否 |

## 怎么替换（一条命令）

```powershell
# 生成并装到 src-tauri/icons 与安卓 res/mipmap-*（用源图原色 #107CEE）
.\scripts\gen-app-icon.ps1 -Install
```

只生成不安装：` .\scripts\gen-app-icon.ps1 `，产物在 `.dsh-tmp/app-icon/gen/107CEE/raw`。

脚本做的事：读 `icon.svg` → 按 `-Ink` 换 `fill` → 调 `npx tauri icon` → 把 `icon.icns` 的条目排序（见「已知」）→
只拷与工程同名的 16 个桌面文件与 15 个安卓文件（`tauri icon` 多产的 `64x64.png`、`mipmap-anydpi-v26/ic_launcher.xml`、
`values/ic_launcher_background.xml` 一概不要，避免改动安卓资源结构与引入未忽略的文件）。

## 深浅两种容器

源图是纯色路径、没有底板，可见性取决于容器底色：

| 墨色 | #ffffff | #f3f3f3（Win 浅色任务栏） | #202020（Win 深色任务栏） | #121212（深色应用底） |
|---|---|---|---|---|
| `#107CEE` 源色 | 4.09:1 | 3.68:1 | 3.99:1 | 4.59:1 |
| `#FFFFFF` 白墨 | 1.00:1 | 1.11:1 | 16.29:1 | 18.73:1 |

WCAG 非文本对比度门槛是 3:1。源色在浅色与深色容器**都过线**，所以默认装源色；
白墨只在深色容器里可用（浅色容器上 1.0–1.1，等于看不见），要换就：

```powershell
.\scripts\gen-app-icon.ps1 -Ink "#FFFFFF" -Install
```

两版几何完全相同，只换 `fill`。16 / 24 / 32 px 的真实像素见过程证据 `.dsh-tmp/app-icon/evidence/pixels.html`
（随 worktree 消失，长期留存靠重跑脚本）。

## 校验

```powershell
# 1) 文件齐套：16 + 15
(Get-ChildItem src-tauri\icons -File).Count                                     # 16
(Get-ChildItem -Path src-tauri\gen\android\app\src\main\res -Directory -Filter 'mipmap-*' |
  ForEach-Object { Get-ChildItem $_.FullName -Filter *.png }).Count               # 15

# 2) ICO 内含 6 个尺寸、ICNS 首 4 字节为 icns
python -c "from PIL import Image; print(sorted(Image.open(r'src-tauri/icons/icon.ico').info['sizes']))"

# 3) 图标不进 git
git status --porcelain      # 不应出现 src-tauri/icons 或 res/mipmap-*
```

### 可复现性：重跑一次，31 个文件逐字节相同

```powershell
.\scripts\gen-app-icon.ps1 -Out .dsh-tmp\app-icon\repro      # 重新生成到临时目录
```

```python
import hashlib, pathlib
repo = pathlib.Path(".")                      # 仓库根
raw  = repo / ".dsh-tmp/app-icon/repro/raw"
sha  = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
pairs = [(p, raw / p.name) for p in sorted((repo / "src-tauri/icons").iterdir())]
for d in sorted((repo / "src-tauri/gen/android/app/src/main/res").glob("mipmap-*")):
    pairs += [(p, raw / "android" / d.name / p.name) for p in sorted(d.glob("*.png"))]
print("不一致:", [a.name for a, b in pairs if sha(a) != sha(b)], "共", len(pairs), "个")
```

预期：`不一致: [] 共 31 个`。整文件比就够——`icon.icns` 的容器条目已由脚本排序，不再随运行变化。

## 已知

- `npx tauri icon` **直接产出**的 `icon.icns` 每次条目顺序都不同（编码器内部用哈希表迭代），整文件 sha256 随之变化。
  脚本在拷文件之前把容器条目按类型名排序并自检（12 条：`ic07`–`ic14`、`il32`、`is32`、`l8mk`、`s8mk`），
  所以**走脚本**可复现；绕过脚本直接调 CLI，就不要拿整文件 hash 判等。
- macOS 的 `.icns` 只验过格式，本机没有 macOS，没打过包。
- 安卓走的是 legacy 方形 PNG（工程里没有 `mipmap-anydpi-v26/`）。用户 2026-12-13 决定不做自适应图标；
  `ic_launcher_foreground.png` 因此仍不被任何资源引用，但按「同名同密度」的替换口径照样生成。