# 应用图标（PP-OCRv6）

设计源与生成说明。**图标文件本身不进 git**（`.gitignore` 覆盖 `src-tauri/icons/` 与安卓 `res/mipmap-*/`），
所以换机器、新克隆、或合并到主仓之后，都要按这里的命令重新生成一次——源图在 git 里，生成物不在。

## 文件

| 路径 | 是什么 | 进 git |
|---|---|---|
| `.docs/design/icon-plate/mock.svg` | **生成用的设计源**：满幅圆角白底（rx = 224，边长 21.9%）+ 字形缩到 94% 居中。用户 2026-12-13T23:2x 批准 | 是 |
| `.docs/design/icon-plate/DESIGN.lock` | 设计锁：`mock.svg` 的 sha256 + 批准原话 | 是 |
| `.docs/design/app-icon/icon.svg` | 字形原图（用户 2026-12-13 提供，逐字节未改）：取景框四角 +「A」，单色 `#107CEE`，viewBox 1024，**无底板** | 是 |
| `.docs/design/app-icon/DESIGN.lock` | 上一把锁：锁字形原图 `icon.svg` 的几何与源色 | 是 |
| `scripts/gen-app-icon.ps1` | 生成器：读源图 → 换字形墨色 → 出全套位图，可选装回原位 | 是 |
| `src-tauri/icons/`（16 个） | 桌面图标集（ico / icns / 多尺寸 png / Appx 方块） | 否 |
| `src-tauri/gen/android/app/src/main/res/mipmap-*/`（15 个） | 安卓 launcher 三件套 × 五档密度 | 否 |

## 怎么替换（一条命令）

```powershell
# 生成并装到 src-tauri/icons 与安卓 res/mipmap-*（默认读带白底的 mock.svg，墨色 #107CEE）
.\scripts\gen-app-icon.ps1 -Install
```

只生成不安装：`.\scripts\gen-app-icon.ps1`，产物在 `.dsh-tmp/app-icon/gen/107CEE/raw`。
要用无底板的旧源图：`.\scripts\gen-app-icon.ps1 -Source .docs\design\app-icon\icon.svg -Install`。

脚本做的事：读源图 → 按 `-Ink` 换墨色（除 `id="plate"` 那个元素以外，其余 `fill` 全换；当前 `mock.svg` 里剩下的就是字形）→
调 `npx tauri icon` → 把 `icon.icns` 的容器条目排序（见「已知」）→
只拷与工程同名的 16 个桌面文件与 15 个安卓文件（`tauri icon` 多产的 `64x64.png`、`mipmap-anydpi-v26/ic_launcher.xml`、
`values/ic_launcher_background.xml` 一概不要，避免改动安卓资源结构与引入未忽略的文件）。

## 白底与容器底色

白底是纯白 `#FFFFFF`，能不能看见只取决于它坐在什么底色上（WCAG 对比度，非文本门槛 3:1）：

| 墨 / 底 | #ffffff | #f3f3f3（Win 浅色任务栏） | #202020（Win 深色任务栏） | #121212（深色应用底） |
|---|---|---|---|---|
| 白底 `#FFFFFF` | 1.00:1 | **1.11:1** | 16.29:1 | 18.73:1 |
| 字形 `#107CEE` | 4.09:1 | 3.68:1 | 3.99:1 | 4.59:1 |

读法：**深色容器上白底一眼可见**，这正是加它的原因（图标不再显得空）；
**浅色 / 纯白容器上白底只有 1.00–1.11:1，等于看不见**，那里看到的仍是原来那枚蓝字形——不更差，但也没变好。
用户 2026-12-13T23:2x 看过 A/B/C 三份样张后选了 B（大圆角、字形缩到 94%），并明确不要描边，这个取舍是知情决定。

另一件必然后果：图标变成不透明方块，桌面快捷方式与任务栏不再透出壁纸。

## 安卓侧两个事实

- 走 legacy 方形 PNG（工程里没有 `mipmap-anydpi-v26/`；用户 2026-12-13 决定不做自适应图标）。
- `npx tauri icon` 生成安卓图标时会把整幅缩到画布的 83.3%（`ic_launcher.png`，192 px 档实测 16–176），
  `ic_launcher_round.png` 缩到 91.7%（8–184）。**白底在启动器上不满幅，四周有透明边**；
  要满幅白底得改做自适应图标（前景 + 背景两层），不在本次范围。
- `ic_launcher_foreground.png` 仍不被任何资源引用，但按「同名同密度」的口径照样生成。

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

- **`-Ink` 换的是「除白底以外」的所有 fill**。白墨 `#FFFFFF` 与白底零对比，脚本会发一条警告（不拦）——这个组合没有意义，别再用了。
- **`mock.svg` 必须保持单行（无换行）**：设计锁按工作区字节算 sha256，而 `.gitattributes` 只给 `*.html` / `*.md` 固定了 LF，
  `*.svg` 会被 `core.autocrlf` 在检出时转成 CRLF，hash 因此打偏、闸门 exit 2。单行且无结尾换行时两种检出逐字节相同。
- **`mock.svg` 里的字形 `d` 是从 `icon.svg` 逐字复制来的**：改字形要同时改两份，否则分叉，白底版会留着旧字形。
- **白底挡住 16 px 的一点清晰度**：16 px 的墨量从 57.56（无底板）降到 51.76，是字形缩到 94% 的代价；用户知情批准。
- `npx tauri icon` **直接产出**的 `icon.icns` 每次条目顺序都不同（编码器内部用哈希表迭代）。
  脚本在拷文件之前把容器条目按类型名排序并自检（12 条：`ic07`–`ic14`、`il32`、`is32`、`l8mk`、`s8mk`），
  所以**走脚本**可复现；绕过脚本直接调 CLI，就不要拿整文件 hash 判等。
- 16 px 下「A」的内孔消失、退化成实心三角（单份几何的固有代价，用户 2026-12-13T10:3x 已接受）。
- macOS 的 `.icns` 只验过格式，本机没有 macOS，没打过包。
