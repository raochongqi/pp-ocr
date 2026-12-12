# 任务文档：q07-startup-crash

状态：进行中
分支：`task/q07-startup-crash`
worktree：`F:/programing/ocr2_wt/q07-startup-crash`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：q07-startup-crash」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-11-12T23:20）：
「<逐字复制，不要改写>」

作品件：<路径 / 无>

完成判据：「<用户怎么判断这件事做完了；逐字原话，或从 lead 给的选项里选的那一项>」
```

## §0 原始材料

```
用户原话（2026-12-12T17:30）：
「不只是模拟器，我之前把迁移之前的旧版本发给同事测试，结果他第一次使用就卡退了。。。」

用户原话（2026-12-12T19:29）：
「你都看到了，这应用就是有bug，大概1/4的概率出现点进去就闪退的情况，还有概率出现你刚才这种卡住的情况，这subagent那里都出现过」

用户原话（2026-12-12T20:1x，本次派活的复现步骤）：
「不等了，派下一个任务去调查闪退问题，据我观察，启动应用，然后点返回，再进入，这样操作几次就很有可能卡住或闪退。状态栏那个批准了」

复现步骤（用户给的，逐字）：启动应用 → 点返回 → 再进入，重复几次 → 很可能卡住或闪退。
已知：迁移前（ocr1）的构建在同事真机上首次使用即崩，属既有缺陷；平板模拟器（Android 8 / WebView 69）比新系统模拟器频繁。

lead 已抓到的证据（供核对，不要当结论）：
- emulator-5554（Android 8.0 / WebView 69），`pm clear` 后冷启动，3 次崩 1 次：
  `Fatal signal 11 (SIGSEGV), fault addr 0x4, tid (RenderThread)`，
  栈：`RefBase::incStrong → BpGraphicBufferProducer::connect → Surface::connect →
  Surface::hook_perform → eglCreateWindowSurface → EglManager::createSurface →
  OpenGLPipeline::setSurface → CanvasContext::setSurface → Bridge_initialize`，
  即 WebView 在 RenderThread 上创建 EGL window surface 时解引用空指针。
- 另一份：ORT 的 `SIGABRT`（destroyed mutex，Thread-2），由 owner 在 §2.6 记录。
- 崩溃后 ActivityManager `Force finishing activity` 并弹崩溃对话框。
- 现场日志与 tombstone 曾存于 `F:\programing\ocr2\_wt...`（随 worktree 消失）；当前可从模拟器重新抓。

完成判据：「启动应用，然后点返回，再进入，这样操作几次就很有可能卡住或闪退」——按这个操作序列复现，并给出可验证的修复。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：<T1 / T2 / T3> —— <一行理由>

目标：<一句话，用户视角：他能做什么 / 看到什么变了>

### 1.1 需求（每条带来源）

<!-- 三段式来源：设计稿 / 用户原话 / 建议·待批。没来源的去「建议」区，不进执行范围。
     用户说「那个按钮 / 那个图标」时，必须指认到具体控件（截图或 file:line）；指认不到就是阻塞，不许猜。 -->

- <一条要求> [→ 用户原话 2026-11-12T23:20]