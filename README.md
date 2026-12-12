# PP-OCRv6 离线识别

PaddleOCR 的 Tauri 外壳：版面分析 + 文字识别全部在本机完成，不联网。
Android（arm64）与 Windows（x64）两个产物，Rust 侧推理内核与平台无关。

当前体积：Android 包 76.0 MB，Windows 免安装 exe 71.7 MB。

## 包内容

| 模型 | 用途 | 大小 | 说明 |
| --- | --- | --- | --- |
| PP-DocLayoutV4（int8 权重量化） | 版面分区 | 37.1 MB | 原 60.4 MB，Gemm 权重压成 int8，激活保持 fp32 |
| PP-OCRv6 Small det | 文字检测 | 9.4 MB | |
| PP-OCRv6 Small rec（int8） | 文字识别 | 12.4 MB | 原 20.2 MB，输出与原模型逐字一致 |
| 字典 | 解码 | 0.09 MB | 首字节不能是换行，多一行会让整图变乱码 |

三个模型构建期用 zstd 压缩后编进二进制，首次启动解压到应用数据目录，
运行时不需要网络。

## 构建

```powershell
# Windows 免安装 exe
npm run tauri build -- --no-bundle

# Android arm64：先出未签名包，再用脚本 strip / 对齐 / 签名
npm run tauri android build -- --target aarch64
.\scripts\pack-android.ps1 `
  -InputApk src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk `
  -OutputApk ..\dist-ppocr\PP-OCRv6-arm64.apk
```

`pack-android.ps1` 会 strip `libc++_shared.so`（ORT/NDK 给的是带符号版本，8.8 MB → 1.2 MB），
重新按页对齐后签名——少了这一步包会大 7 MB 以上。

## 本地必需资源

模型与图标不进 git（会随版本更换），但必须留在工作区，缺了构建直接失败：

- `src-tauri/resources/models/`、`models/` —— 模型发布包；缺了 `build.rs` panic「读模型 … 失败」。
- `src-tauri/icons/`、`src-tauri/gen/android/app/src/main/res/mipmap-*/` —— 应用图标（当前是 Tauri 原版，待换成自己的）；缺了 Windows 资源嵌入失败，安卓则 manifest 找不到 mipmap。

## 测试

```powershell
npm test            # 纯逻辑单测 + 权限契约测试
npm run test:e2e    # 界面端到端（浏览器模式，演示数据）
cd src-tauri; cargo test --test ocr_models --test merge
```

| 层 | 覆盖 |
| --- | --- |
| `src/lib/*.test.ts` | 视图分组、复制内容、状态文案 |
| `src/lib/tauri-contract.test.ts` | capabilities 权限是否覆盖前端用到的插件能力、前端调用的命令是否都注册 |
| `tests/ocr_models.rs` | 模型解压落盘与复用、字典格式 |
| `tests/merge.rs` | 段落合并规则 |
| `e2e/app.spec.ts` | 三视图切换、展开、勾选、复制反馈 |

单跑一次真实识别（要一张带文字的图）：

```powershell
$env:PPOCR_SAMPLE='C:\path\to\sample.png'
$env:PPOCR_EXPECT='通知'
cargo test --test ocr_models ocr_sample -- --ignored --nocapture
```

浏览器模式的 E2E 用演示数据，验证不了真实 IPC（权限、剪贴板、对话框），
那部分由契约测试与 Rust 集成测试兜底；真机 E2E 需要 `tauri-driver`，尚未接入。

## 量化记录

版面模型的 int8 是权重量化：Gemm 权重按输出通道压成 int8，激活保持 fp32。
校准与验证数据集来自 DocLayNet-small（76 页校准 / 20 页留出）：
留出集 298 个参考框命中 295（99.0%），类别一致 292/295，平均 IoU 0.974；
真文档上与量化前的区域数、类别、顺序完全一致。

试过但放弃的路子：整模型静态量化（激活也量化）体积更小（35.5 MB），
但置信度从 0.99 崩到 0.0017，直接 0 检测。
