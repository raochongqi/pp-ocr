import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "./theme";
import { computeLayout, readLayoutEnv } from "./lib/layout";
import { readStoredMode, resolveThemeMode, supportsSystemTheme, toggleMode, writeStoredMode } from "./lib/theme-mode";
import * as ipc from "./ipc";
import { DEMO_IMAGE, demoResult } from "./lib/demo";
import { copyPayload, statusText, type ViewMode } from "./lib/result";
import type { Line } from "./data";
import { TopBar } from "./components/TopBar";
import { Stage } from "./components/Stage";
import { ImportPanel, type PickSource } from "./components/ImportPanel";
import { RunningBlock } from "./components/RunningBlock";
import { ErrorBar } from "./components/ErrorBar";
import { DropHint } from "./components/DropHint";
import { SettingsPopover } from "./components/SettingsPopover";
import { CameraView } from "./components/CameraView";
import { SideColumn, type SideTab } from "./components/SideColumn";
import { Sheet } from "./components/Sheet";
import { ResultHead } from "./components/ResultHead";
import { ResultList } from "./components/ResultList";
import { Foot } from "./components/Foot";

/** 三态迁移（设计稿 §3.2） */
type Screen = "picker" | "running" | "result";

/** 浏览器里跑 dev / 测试时，识别用演示数据代替；延时只为让「识别中」可见 */
export const DEMO_DELAY_MS = 1600;

/** 结果元信息 */
type Meta = { rows: number; seconds: number; width: number; height: number };

/** 演示用的初始元信息 */
const EMPTY_META: Meta = { rows: 0, seconds: 0, width: 1200, height: 1700 };

/** 运行时读一次安全区；读不到按 0 降级——不同设备手势 / 三键导航高度不同，不写死 */
function readSafeArea(): { top: number; bottom: number } {
  const probe = (side: "top" | "bottom") => {
    const el = document.createElement("div");
    el.style.cssText = `position:fixed;${side}:0;left:0;width:1px;height:env(safe-area-inset-${side}, 0px);`;
    document.body.appendChild(el);
    const size = el.getBoundingClientRect().height;
    el.remove();
    return size;
  };
  return { top: probe("top"), bottom: probe("bottom") };
}

/** 把 MUI 调色板里的颜色转成系统栏要的 0xRRGGBB */
function colorToInt(hex: string): number {
  return parseInt(hex.replace("#", "").slice(0, 6), 16) || 0;
}

/** 应用外壳：状态、布局与三态迁移都在这一层，组件只负责摆与报回调 */
export default function App() {
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [safe, setSafe] = useState({ top: 0, bottom: 0 });
  const [storedMode, setStoredMode] = useState(() => readStoredMode(window.localStorage));
  const [systemDark, setSystemDark] = useState(false);
  const [mqSupported, setMqSupported] = useState(false);

  const [screen, setScreen] = useState<Screen>("picker");
  const [image, setImage] = useState("");
  const [meta, setMeta] = useState<Meta>(EMPTY_META);
  const [lines, setLines] = useState<Line[]>([]);
  const [regions, setRegions] = useState<ipc.Region[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(-1);
  const [copiedAll, setCopiedAll] = useState(false);
  const [view, setView] = useState<ViewMode>("para");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [model, setModel] = useState<ipc.ModelKind>(() => (window.localStorage.getItem("ppocr.model") === "small" ? "small" : "tiny"));
  const [layoutOn, setLayoutOn] = useState(() => window.localStorage.getItem("ppocr.layout") !== "off");
  const [layoutPhase, setLayoutPhase] = useState<"loading" | "ready" | "off">("loading");
  const [ocrReady, setOcrReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [dropOver, setDropOver] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<SideTab>("import");

  const copyTimer = useRef<number | undefined>(undefined);
  const copyAllTimer = useRef<number | undefined>(undefined);
  /** 识别在跑 */
  const busyRef = useRef(false);
  /** 取图器已经打开：挡住入口连点（从点击那一刻上锁，不等取图回来） */
  const pickingRef = useRef(false);

  /** 导入面板实测高（内容撑开，量多少算多少） */
  const [importPanelH, setImportPanelH] = useState(0);
  const importRef = useRef<HTMLDivElement | null>(null);

  const themeMode = resolveThemeMode(storedMode, mqSupported, systemDark);
  const theme = useMemo(() => createAppTheme(themeMode), [themeMode]);
  const layout = useMemo(
    () =>
      computeLayout(
        readLayoutEnv({
          width: viewport.width,
          height: viewport.height,
          userAgent: navigator.userAgent,
          safeTop: safe.top,
          safeBottom: safe.bottom,
        }),
        { importPanelH },
      ),
    [viewport, safe, importPanelH],
  );

  // 量导入面板：面板是内容撑开的，布局拿它的实测高算取景区与底层垫高
  useEffect(() => {
    const el = importRef.current;
    if (!el) return;
    const measure = () => setImportPanelH(el.clientHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [screen]);

  // 视口变化：旋转 / 窗口缩放只换骨架，不丢状态（设计稿 §1.4）
  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    setSafe(readSafeArea());
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 系统深浅色：能力检测 + 监听，手动覆盖过就不再跟随
  useEffect(() => {
    const mq = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    setMqSupported(supportsSystemTheme(mq));
    setSystemDark(Boolean(mq?.matches));
    if (!mq || typeof mq.addEventListener !== "function") return;
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // 主题落到系统栏（仅 Android 生效，失败不影响界面）
  useEffect(() => {
    if (!ipc.isTauri()) return;
    ipc
      .setSystemBars({ color: colorToInt(theme.palette.background.default), light: themeMode !== "dark" })
      .catch(() => {});
  }, [themeMode, theme]);

  // 记住两项设置
  useEffect(() => {
    window.localStorage.setItem("ppocr.model", model);
    setOcrReady(false);
  }, [model]);

  useEffect(() => {
    window.localStorage.setItem("ppocr.layout", layoutOn ? "on" : "off");
    // 关掉版面锁行视图；重新打开不清结果，视图回段落（设计稿 §3.4）
    setView(layoutOn ? "para" : "line");
  }, [layoutOn]);

  // 版面模型在后台准备，界面轮询状态
  useEffect(() => {
    if (!ipc.isTauri()) {
      setLayoutPhase("off");
      return;
    }
    let stopped = false;
    const tick = async () => {
      try {
        const phase = await ipc.appPhase(model);
        if (stopped) return;
        setOcrReady(phase.ocr);
        setLayoutPhase(phase.layout);
        if (!phase.ocr || (layoutOn && phase.layout === "loading")) window.setTimeout(tick, 600);
      } catch {
        if (!stopped) setLayoutPhase("off");
      }
    };
    void tick();
    return () => {
      stopped = true;
    };
  }, [model, layoutOn]);

  const loading = ipc.isTauri() ? !ocrReady || (layoutOn && layoutPhase === "loading") : false;
  const running = screen === "running";

  /** 回选择器（T5）：清结果与选择态，图片保留 */
  const reset = useCallback(() => {
    setScreen("picker");
    setLines([]);
    setRegions([]);
    setSelected(new Set());
    setCopied(-1);
    setExpanded(new Set());
    setView("para");
    setTab("import");
  }, []);

  /**
   * 跑一次识别：先把图摆上去再进识别态，失败回选择器并显示错误（T1 / T3）。
   *
   * @param dataUrl 图片的 data URL
   */
  const processDataUrl = useCallback(
    async (dataUrl: string) => {
      setError("");
      busyRef.current = true;
      const effective = dataUrl || DEMO_IMAGE;
      try {
        const dims = await ipc.imageSize(effective);
        setImage(effective);
        // 解码失败：保留原图占位并给一句话，不推进到识别（设计稿 §5.2）
        if (ipc.isTauri() && dims.w === 0) {
          setError("图片读不出来，换一张试试");
          setScreen("picker");
          return;
        }
        setMeta((prev) => ({ ...prev, width: dims.w, height: dims.h }));
        setScreen("running");
        // 识别中自动切到结果页签，并在那里显示识别中块（设计稿 §2.4）
        setTab("result");
        if (!ipc.isTauri()) {
          await new Promise((resolve) => setTimeout(resolve, DEMO_DELAY_MS));
          const demo = demoResult();
          setLines(demo.lines);
          setRegions(demo.regions);
          setMeta(demo.meta);
        } else {
          const out = await ipc.recognizeDataUrl({ dataUrl, model, layout: layoutOn });
          setRegions(out.regions || []);
          setLines(
            out.result.lines.map((line) => ({
              id: line.index,
              text: line.text,
              score: line.score,
              box: { x: line.x, y: line.y, w: line.w, h: line.h },
            })),
          );
          setMeta({
            rows: out.result.lines.length,
            seconds: Number((out.result.elapsed_ms / 1000).toFixed(2)),
            width: out.result.width,
            height: out.result.height,
          });
        }
        setSelected(new Set());
        setCopied(-1);
        setExpanded(new Set());
        setView(layoutOn ? "para" : "line");
        setScreen("result");
        setTab("result");
      } catch (e) {
        setError(String(e));
        setScreen("picker");
        setTab("import");
      } finally {
        busyRef.current = false;
      }
    },
    [layoutOn, model],
  );

  /**
   * 从某个入口取图并识别。
   *
   * @param source camera 相机、album 相册 / 文件、clipboard 剪贴板
   */
  const runOcr = useCallback(
    async (source: PickSource = "album") => {
      // 识别中或取图器已经打开，一律忽略（设计稿 §5.8）
      if (busyRef.current || pickingRef.current) return;
      if (source === "camera") {
        setSettingsOpen(false);
        setCameraOpen(true);
        return;
      }
      pickingRef.current = true;
      try {
        if (!ipc.isTauri()) {
          await processDataUrl("");
          return;
        }
        const dataUrl = source === "clipboard" ? await ipc.readClipboardImage() : await ipc.pickImageAsDataUrl();
        if (!dataUrl) {
          if (source === "clipboard") setError("剪贴板里没有图片");
          return;
        }
        await processDataUrl(dataUrl);
      } catch (e) {
        // 用户在系统选择器里点了取消，不算错误
        const message = String(e);
        if (!message.includes("cancelled") && !message.includes("canceled")) setError(message);
        setScreen("picker");
      } finally {
        pickingRef.current = false;
      }
    },
    [processDataUrl],
  );

  /** 沿用当前图片重跑一次（也是识别入口：识别中 / 取图器打开时不可再触发，§5.8） */
  const rerun = useCallback(() => {
    if (!image || busyRef.current || pickingRef.current) return;
    pickingRef.current = true;
    void processDataUrl(image).finally(() => {
      pickingRef.current = false;
    });
  }, [image, processDataUrl]);

  const toggle = useCallback((id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleExpand = useCallback((order: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(order)) next.delete(order);
      else next.add(order);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setSelected((prev) => (prev.size === lines.length && lines.length > 0 ? new Set() : new Set(lines.map((line) => line.id))));
  }, [lines]);

  /** 写剪贴板；失败时给错误条（设计稿 §5.3） */
  const copyText = useCallback(async (text: string) => {
    try {
      await ipc.writeClipboard(text);
    } catch {
      setError("复制失败");
    }
  }, []);

  const copyLine = useCallback(
    (id: number) => {
      const line = lines.find((item) => item.id === id);
      if (line) void copyText(line.text);
      setCopied(id);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied((current) => (current === id ? -1 : current)), 1500);
    },
    [copyText, lines],
  );

  const copyAll = useCallback(() => {
    void copyText(copyPayload(lines, selected));
    setCopiedAll(true);
    window.clearTimeout(copyAllTimer.current);
    copyAllTimer.current = window.setTimeout(() => setCopiedAll(false), 1500);
  }, [copyText, lines, selected]);

  const toggleTheme = useCallback(() => {
    const next = toggleMode(themeMode);
    setStoredMode(next);
    writeStoredMode(window.localStorage, next);
  }, [themeMode]);

  const changeModel = useCallback((next: ipc.ModelKind) => {
    // 同档位连点不重复重建引擎（设计稿 §5.8）
    setModel((current) => (current === next ? current : next));
  }, []);

  // Esc：先关最上层浮层，其次回选择器（设计稿 §3.2）
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (cameraOpen) {
        setCameraOpen(false);
        return;
      }
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (screen !== "picker") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cameraOpen, settingsOpen, screen, reset]);

  // 桌面粘贴：Ctrl+V 与 paste 事件；识别中不可再触发（设计稿 §5.8）
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (running) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void ipc.blobToDataUrl(file).then(processDataUrl).catch((e) => setError(String(e)));
          }
          return;
        }
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "v") return;
      if (running) return;
      event.preventDefault();
      void runOcr("clipboard");
    };
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [processDataUrl, runOcr, running]);

  const drawerH = layout.mode === "drawer" && screen === "result" ? layout.drawerH : 0;
  const stageH =
    layout.mode === "panes" ? layout.bodyH : screen === "result" ? layout.stageH : layout.pickerStageH;
  const basePad = layout.mode === "drawer" && screen === "result" ? layout.basePad : 0;
  const showViews = layoutOn && regions.length > 0;
  const allSelected = lines.length > 0 && selected.size === lines.length;
  const importPanel = (
    <ImportPanel
      hasImage={image !== ""}
      android={/Android/i.test(navigator.userAgent)}
      disabled={running}
      onRerun={rerun}
      onPick={(source) => void runOcr(source)}
    />
  );
  const runningBlock = <RunningBlock safeBottom={safe.bottom} onCancel={reset} />;
  const resultPane = (
    <>
      <ResultHead
        lineCount={lines.length}
        regionCount={regions.length}
        seconds={meta.seconds}
        view={view}
        showViews={showViews}
        allSelected={allSelected}
        onView={setView}
        onToggleAll={toggleAll}
      />
      <ResultList
        view={view}
        lines={lines}
        regions={regions}
        selected={selected}
        copied={copied}
        expanded={expanded}
        onToggle={toggle}
        onCopy={copyLine}
        onToggleExpand={toggleExpand}
      />
      <Foot disabled={lines.length === 0} copiedAll={copiedAll} safeBottom={safe.bottom} onCopyAll={copyAll} />
    </>
  );
  const sideResult = screen === "running" ? runningBlock : resultPane;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        data-testid="app"
        data-mode={layout.mode}
        data-screen={screen}
        onDragOver={(event) => {
          if (Array.from(event.dataTransfer.types).includes("Files")) {
            event.preventDefault();
            if (!running) setDropOver(true);
          }
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setDropOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDropOver(false);
          if (running) return;
          const file = Array.from(event.dataTransfer.files).find((item) => item.type.startsWith("image/"));
          if (file) void ipc.blobToDataUrl(file).then(processDataUrl).catch((e) => setError(String(e)));
        }}
        sx={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden", bgcolor: "background.default" }}
      >
        <TopBar
          status={statusText(!loading, running)}
          loading={loading}
          running={running}
          dark={themeMode === "dark"}
          height={layout.topBarH}
          safeTop={safe.top}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => {
            setCameraOpen(false);
            setSettingsOpen(true);
          }}
        />
        <ErrorBar message={error} onClose={() => setError("")} topBarH={layout.topBarH} />
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", position: "relative" }}>
          {layout.mode === "panes" ? (
            <>
              <Stage
                screen={screen}
                image={image}
                imgW={meta.width}
                imgH={meta.height}
                lines={lines}
                regions={regions}
                view={view}
                expanded={expanded}
                selected={selected}
                android={/Android/i.test(navigator.userAgent)}
                onPickRegion={(region) => region.lines.forEach((index) => {
                  const line = lines[index];
                  if (line && !selected.has(line.id)) toggle(line.id);
                })}
                onPickBox={toggle}
              />
              <SideColumn
                width={layout.sideW}
                tab={tab}
                onTab={setTab}
                importContent={<Box ref={importRef} data-testid="import-slot">{importPanel}</Box>}
                resultContent={sideResult}
              />
            </>
          ) : (
            <>
              <Box sx={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                <Box
                  data-testid="base"
                  sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, pb: `${basePad}px`, transition: basePad > 0 ? "padding-bottom 220ms ease-out" : "none" }}
                >
                  <Box data-testid="stage-slot" data-stage-h={Math.round(stageH)} sx={{ height: stageH, flex: "0 0 auto", minHeight: 0, display: "flex", transition: "height 220ms ease-out" }}>
                    <Stage
                      screen={screen}
                      image={image}
                      imgW={meta.width}
                      imgH={meta.height}
                      lines={lines}
                      regions={regions}
                      view={view}
                      expanded={expanded}
                      selected={selected}
                      android={/Android/i.test(navigator.userAgent)}
                      onPickRegion={(region) => region.lines.forEach((index) => {
                        const line = lines[index];
                        if (line && !selected.has(line.id)) toggle(line.id);
                      })}
                      onPickBox={toggle}
                    />
                  </Box>
                  <Box
                    ref={importRef}
                    data-testid="import-slot"
                    data-import-h={importPanelH}
                    sx={{ flex: "0 0 auto", maxHeight: "66%", overflowY: "auto", bgcolor: "background.paper" }}
                  >
                    {running ? runningBlock : importPanel}
                  </Box>
                </Box>
                <Sheet height={drawerH} handle={drawerH > 0} safeBottom={safe.bottom} onDragClose={reset}>
                  {resultPane}
                </Sheet>
              </Box>
            </>
          )}
        </Box>
        <SettingsPopover
          open={settingsOpen}
          model={model}
          layoutOn={layoutOn}
          onModel={changeModel}
          onLayout={setLayoutOn}
          onClose={() => setSettingsOpen(false)}
        />
        {cameraOpen && (
          <CameraView
            safeBottom={safe.bottom}
            onCapture={(dataUrl) => {
              setCameraOpen(false);
              void processDataUrl(dataUrl);
            }}
            onClose={() => setCameraOpen(false)}
          />
        )}
        {dropOver && <DropHint />}
      </Box>
    </ThemeProvider>
  );
}