import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "./theme";
import { computeLayout, readLayoutEnv, resolveDrawerRelease, type DrawerDetent } from "./lib/layout";
import { readStoredMode, resolveThemeMode, supportsSystemTheme, toggleMode, writeStoredMode } from "./lib/theme-mode";
import { systemBars, topBarColor } from "./lib/system-bars";
import { resolveBack, type BackAction } from "./lib/back-priority";
import { resolveResultPane } from "./lib/result-pane";
import * as ipc from "./ipc";
import { DEMO_IMAGE, demoResult } from "./lib/demo";
import { copyPayload, statusText, toggleGroup, type ViewMode } from "./lib/result";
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

/** 应用外壳：状态、布局与三态迁移都在这一层，组件只负责摆与报回调 */
export default function App() {
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });
  /** 系统栏压住内容的高度（Android 由原生报；浏览器 / 桌面恒 0） */
  const [insets, setInsets] = useState<ipc.SystemInsets>({ top: 0, bottom: 0, left: 0, right: 0 });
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
  /** 复制时去掉行间换行（用户 2026-12-13T23:56 第 4 条）：默认勾上，不持久化（用户 2026-12-14T00:1x「不用」） */
  const [stripLineBreaks, setStripLineBreaks] = useState(true);
  /** 识别框用矢量渲染（用户 2026-12-16T15:41 第 2 条；2026-12-16T16:03 拍板：默认开、记住选择）；只存过 off 才关 */
  const [vectorBoxes, setVectorBoxes] = useState(() => window.localStorage.getItem("ppocr.vectorBoxes") !== "off");
  const [layoutPhase, setLayoutPhase] = useState<"loading" | "ready" | "off">("loading");
  /** 识别引擎的准备阶段：idle / loading / ready / failed */
  const [ocrPhase, setOcrPhase] = useState<ipc.OcrPhase>("idle");
  /** 重试计数：失败后再点一次当前档位会 +1，用来重新发起加载与轮询 */
  const [loadAttempt, setLoadAttempt] = useState(0);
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
  // 拖动中的抽屉高度；null = 没在拖。只用来算取景区高，抽屉自己与导入面板都不动
  const [dragDrawerH, setDragDrawerH] = useState<number | null>(null);
  // 抽屉当前停靠档位：结果出现时是 2/3 档（high），可拖到下档（low）
  const [drawerDetent, setDrawerDetent] = useState<DrawerDetent>("high");
  /**
   * 当前挂载的导入面板盒子。
   *
   * 竖屏与分栏是两处 JSX，换形态时这个盒子会被整个换掉；测量要落在「现在挂在页面上」
   * 的那个元素上，拿它当 effect 的输入，节点一换就会重新接一次。
   */
  const [importEl, setImportEl] = useState<HTMLDivElement | null>(null);

  const themeMode = resolveThemeMode(storedMode, mqSupported, systemDark);
  const theme = useMemo(() => createAppTheme(themeMode), [themeMode]);
  const layout = useMemo(
    () =>
      computeLayout(
        readLayoutEnv({ width: viewport.width, height: viewport.height, userAgent: navigator.userAgent }),
        { importPanelH, insets, dragDrawerH: dragDrawerH ?? undefined, drawerDetent },
      ),
    [viewport, importPanelH, insets, dragDrawerH, drawerDetent],
  );

  // 拖动中被 Esc / 返回打断时不会有 touchend，拖动高会留着；离开结果态就清掉，
  // 否则下次进结果态会从上次那个错位高度开始。档位也回到默认的 2/3 档。
  useEffect(() => {
    if (screen !== "result") {
      setDragDrawerH(null);
      setDrawerDetent("high");
    }
  }, [screen]);

  // 量导入面板：面板是内容撑开的，布局拿它的实测高算取景区与底层垫高。
  // 跟着盒子走而不是只在挂载时抓一次引用：形态切换会把盒子换成另一个节点，
  // 旧节点卸载后 observer 只能量到 0，取景区便不再给导入面板让位（面板被顶出屏幕）。
  useEffect(() => {
    if (!importEl) return;
    const measure = () => setImportPanelH(importEl.clientHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(importEl);
    return () => ro.disconnect();
  }, [importEl]);

  // 视口变化：旋转 / 窗口缩放只换骨架，不丢状态（设计稿 §1.4）
  // 视口与系统栏：mount 与 resize 各读一次；浏览器里没有 Tauri，保持 0/0
  useEffect(() => {
    const read = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      if (!ipc.isTauri()) return;
      void ipc
        .systemInsets()
        .then((next) => {
          setInsets((current) =>
            current.top === next.top && current.bottom === next.bottom && current.left === next.left && current.right === next.right
              ? current
              : next,
          );
        })
        .catch(() => {});
    };
    read();
    // 首次读可能早于 Activity 的窗口 inset 就绪（平板竖屏撞过：读回 0/0，顶栏就一直被状态栏压着），
    // 首帧后再补读一次
    const raf = window.requestAnimationFrame(() => window.requestAnimationFrame(read));
    const timer = window.setTimeout(read, 600);
    window.addEventListener("resize", read);
    window.addEventListener("orientationchange", read);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", read);
      window.removeEventListener("orientationchange", read);
    };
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
  //
  // 首次调用要等首帧之后再发：改状态栏 / 导航栏颜色与 systemUiVisibility 会让窗口标志变化、
  // 触发 Surface 重建，与 WebView 的 RenderThread 正在 eglCreateWindowSurface 撞上就是启动期闪退
  // （真机与模拟器都撞过，栈是 Surface::connect → eglCreateWindowSurface）。启动期不改窗口标志。
  useEffect(() => {
    if (!ipc.isTauri()) return;
    let cancelled = false;
    let timer: number | undefined;
    const apply = () => {
      if (cancelled) return;
      void ipc
        .setSystemBars(
          // 状态栏刷顶栏同色（API 26 上窗口不让 edge-to-edge，透明的状态栏会露出系统不透明底）；导航栏跟随页面底色
          systemBars({ topBar: topBarColor(theme), page: theme.palette.background.default }),
        )
        .catch(() => {});
    };
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        timer = window.setTimeout(apply, 400);
      });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [themeMode, theme]);

  // 记住两项设置
  useEffect(() => {
    window.localStorage.setItem("ppocr.model", model);
    setOcrPhase("idle");
  }, [model]);

  useEffect(() => {
    window.localStorage.setItem("ppocr.layout", layoutOn ? "on" : "off");
    // 关掉版面锁行视图；重新打开不清结果，视图回段落（设计稿 §3.4）
    setView(layoutOn ? "para" : "line");
  }, [layoutOn]);

  useEffect(() => {
    window.localStorage.setItem("ppocr.vectorBoxes", vectorBoxes ? "on" : "off");
  }, [vectorBoxes]);

  // 切档/挂载：先让后端按目标档开始加载，等这次请求落定之后才开始轮询。
  //
  // 轮询不能与请求挤在同一个 tick 上：app_phase 是同步命令、就地执行，warmup_model 要等
  // 异步运行时调度，所以第一次轮询很容易读到上一轮的 failed，然后把自己停死——
  // 后端随后就绪也没人再问（真机复现过：点「重试」后端已就绪，界面仍停在失败态）。
  //
  // 兜底：请求迟迟不回也要开始轮询，否则又变回「永远加载中」。
  useEffect(() => {
    if (!ipc.isTauri()) {
      setLayoutPhase("off");
      return;
    }
    let stopped = false;
    let started = false;
    let poll: number | undefined;

    const tick = async () => {
      if (stopped) return;
      try {
        const phase = await ipc.appPhase(model);
        if (stopped) return;
        setOcrPhase(phase.ocr);
        setLayoutPhase(phase.layout);
        // 失败是终态：轮询到此为止，把原因摆出来等用户重试
        if (phase.ocr === "failed") {
          setError(phase.ocr_error || "模型加载失败");
          return;
        }
        if (phase.ocr !== "ready" || (layoutOn && phase.layout === "loading")) poll = window.setTimeout(tick, 600);
      } catch {
        // 问不到状态也要给出终止态：静默停轮询会让界面永远停在「加载中」
        if (!stopped) {
          setOcrPhase("failed");
          setError("读取模型状态失败，请重试");
        }
      }
    };

    const start = () => {
      if (started || stopped) return;
      started = true;
      void tick();
    };

    const fallback = window.setTimeout(start, 5000);
    void ipc
      .warmupModel(model)
      .catch(() => {
        // 原因由 appPhase 的 ocr_error 带回界面，这里只负责别留未处理的拒绝
      })
      .finally(() => {
        window.clearTimeout(fallback);
        start();
      });

    return () => {
      stopped = true;
      window.clearTimeout(fallback);
      if (poll !== undefined) window.clearTimeout(poll);
    };
  }, [model, layoutOn, loadAttempt]);

  /** 浏览器里没有后端，按就绪处理（演示数据不等人） */
  const modelPhase: ipc.OcrPhase = ipc.isTauri() ? ocrPhase : "ready";
  const layoutLoading = layoutOn && layoutPhase === "loading";
  /** 版面还在准备时顶栏仍说「加载模型中」，与状态点的呼吸保持一致（旧行为） */
  const statusPhase: ipc.OcrPhase = modelPhase === "failed" ? "failed" : layoutLoading ? "loading" : modelPhase;
  // 失败是终态、轮询也停了：别让状态点还在呼吸（否则看起来像还在加载）
  const loading =
    modelPhase === "idle" || modelPhase === "loading" || (layoutLoading && modelPhase !== "failed");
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
   * 抽屉松手：实时高低于关闭阈值就回选择器，否则停到最近的一档。
   *
   * @param liveH 松手时的实时抽屉高（Sheet 已夹在 0..drawerMaxH）
   */
  const handleSheetRelease = useCallback(
    (liveH: number) => {
      const next = resolveDrawerRelease({
        liveHeight: liveH,
        low: layout.drawerMinH,
        high: layout.drawerMaxH,
        contentH: layout.contentH,
      });
      if (next === "close") {
        reset();
        return;
      }
      setDrawerDetent(next);
    },
    [layout.drawerMinH, layout.drawerMaxH, layout.contentH, reset],
  );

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
    setSelected((prev) => toggleGroup(prev, lines.map((line) => line.id)));
  }, [lines]);

  /** 整段切换：段落勾选框用（全选 / 取消，不是逐行取反） */
  const toggleLines = useCallback((ids: number[]) => {
    setSelected((prev) => toggleGroup(prev, ids));
  }, []);

  /**
   * 点图片上段落的框：该段全选 ⇄ 取消（用户 2026-12-13T23:56 第 1、3 条）。
   *
   * @param region 被点的版面区域（lines 是行下标，不是行 id）
   */
  const pickRegion = useCallback(
    (region: ipc.Region) => {
      const ids = region.lines
        .map((index) => lines[index]?.id)
        .filter((id): id is number => id !== undefined);
      setSelected((prev) => toggleGroup(prev, ids));
    },
    [lines],
  );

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
    void copyText(copyPayload(lines, { selected, regions, stripLineBreaks }));
    setCopiedAll(true);
    window.clearTimeout(copyAllTimer.current);
    copyAllTimer.current = window.setTimeout(() => setCopiedAll(false), 1500);
  }, [copyText, lines, regions, selected, stripLineBreaks]);

  const toggleTheme = useCallback(() => {
    const next = toggleMode(themeMode);
    setStoredMode(next);
    writeStoredMode(window.localStorage, next);
  }, [themeMode]);

  const changeModel = useCallback(
    (next: ipc.ModelKind) => {
      // 同档位连点不重复重建引擎（设计稿 §5.8）：段控本来就不会把同值再报一次
      if (next === model) return;
      setError("");
      setModel(next);
    },
    [model],
  );

  /** 重试一次模型加载：失败后由错误条上的「重试」触发 */
  const retryModel = useCallback(() => {
    setError("");
    // 先把本地阶段拨回加载中，避免重试期间界面还挂着上一轮的失败
    setOcrPhase("loading");
    setLoadAttempt((n) => n + 1);
  }, []);

  /** 返回键 / Esc 共用：先关最上层浮层，再看结果与页签，都没有就交还系统（用户 2026-12-12T15:18） */
  const backAction = resolveBack({ cameraOpen, settingsOpen, mode: layout.mode, screen, tab });

  const runBackAction = useCallback(
    (action: BackAction) => {
      switch (action) {
        case "close-camera":
          setCameraOpen(false);
          return;
        case "close-settings":
          setSettingsOpen(false);
          return;
        case "back-to-picker":
          reset();
          return;
        case "switch-to-import":
          setTab("import");
          return;
        case "system":
          return;
      }
    },
    [reset],
  );

  /** 告诉后端这一屏的返回键归不归前端管；管不了就交还系统（Activity finish） */
  const backConsumable = backAction !== "system";
  useEffect(() => {
    if (!ipc.isTauri()) return;
    void ipc.setBackConsumable(backConsumable).catch(() => {});
  }, [backConsumable]);

  useEffect(() => {
    // 浏览器里没有 Tauri 事件；listen 会 reject，被下面的 catch 吞掉
    let stop: (() => void) | undefined;
    let cancelled = false;
    void ipc
      .listenBack(() => runBackAction(backAction))
      .then((unlisten) => {
        if (cancelled) unlisten();
        else stop = unlisten;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [backAction, runBackAction]);

  // Esc 与 Android 返回键同义：同一个 resolveBack 定动作（设计稿 §3.2 + 用户 2026-12-12T15:18）
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      runBackAction(backAction);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [backAction, runBackAction]);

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
  // 抽屉底边钉在底部（Sheet 的 bottom: 0）。向上抬时不再负向位移：结果态把实时高当成渲染高，
  // 由高度从底部长高跟手；非结果态保持 0（关闭回选择器时维持既有 220ms 补间）。
  const sheetH = drawerH > 0 ? Math.max(drawerH, dragDrawerH ?? 0) : drawerH;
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
  const runningBlock = <RunningBlock onCancel={reset} />;
  const resultState = resolveResultPane({ screen, lineCount: lines.length });
  /** 没识别过：一句提示 + 一个「去导入」，不给数字也不给复制按钮（用户 2026-12-12T16:36） */
  const neverResult = (
    <Box
      data-testid="result-never"
      sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", p: 2, "& > *:not(:last-of-type)": { mb: 1.5 } }}
    >
      <Typography variant="body2" color="textSecondary" data-testid="result-never-text">
        还没有识别结果
      </Typography>
      <Button variant="outlined" size="small" data-testid="btn-goto-import" onClick={() => setTab("import")}>
        去导入
      </Button>
    </Box>
  );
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
        onToggleGroup={toggleLines}
        onCopy={copyLine}
        onToggleExpand={toggleExpand}
      />
      <Foot disabled={lines.length === 0} copiedAll={copiedAll} onCopyAll={copyAll} />
    </>
  );
  // 识别完但 0 行：只留列表的空态与禁用按钮，不摆「0 行 0 s」这类数字（§5.1 + 用户 2026-12-12T16:36）
  const emptyResult = (
    <>
      <ResultList
        view={view}
        lines={lines}
        regions={regions}
        selected={selected}
        copied={copied}
        expanded={expanded}
        onToggle={toggle}
        onToggleGroup={toggleLines}
        onCopy={copyLine}
        onToggleExpand={toggleExpand}
      />
      <Foot disabled copiedAll={copiedAll} onCopyAll={copyAll} />
    </>
  );
  const sideResult =
    screen === "running" ? runningBlock : resultState === "never" ? neverResult : resultState === "empty" ? emptyResult : resultPane;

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
          status={statusText(statusPhase, running)}
          loading={loading}
          running={running}
          dark={themeMode === "dark"}
          contentH={layout.topBarContentH}
          topInset={layout.insets.top}
          leftInset={layout.insets.left}
          rightInset={layout.insets.right}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => {
            setCameraOpen(false);
            setSettingsOpen(true);
          }}
        />
        <ErrorBar
          message={error}
          onClose={() => setError("")}
          action={modelPhase === "failed" ? { label: "重试", onClick: retryModel } : undefined}
          topBarH={layout.topBarH}
        />
        <Box
          data-testid="content"
          sx={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            position: "relative",
            // 四边让位：只认算式采信后的 insets（越界时是 0），原生回包不能直接进 padding
            pb: `${layout.insets.bottom}px`,
            pl: `${layout.insets.left}px`,
            pr: `${layout.insets.right}px`,
          }}
        >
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
                vectorBoxes={vectorBoxes}
                android={/Android/i.test(navigator.userAgent)}
                onPickRegion={pickRegion}
                onPickBox={toggle}
              />
              <SideColumn
                width={layout.sideW}
                tab={tab}
                onTab={setTab}
                importContent={
                  // 分栏右栏没有抽屉兜底：矮屏（手机横屏）里让导入页签自己滚动，别把内容挤出屏幕
                  <Box ref={setImportEl} data-testid="import-slot" sx={{ flex: "1 1 0", minHeight: 0, overflowY: "auto", overflowX: "hidden" }}>
                    {importPanel}
                  </Box>
                }
                resultContent={sideResult}
              />
            </>
          ) : (
            <>
              <Box sx={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                <Box
                  data-testid="base"
                  sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, position: "relative" }}
                >
                  <Box
                    data-testid="stage-slot"
                    data-stage-h={Math.round(stageH)}
                    sx={{
                      height: stageH,
                      flex: "0 0 auto",
                      minHeight: 0,
                      display: "flex",
                      transition: dragDrawerH == null ? "height 220ms ease-out" : "none",
                    }}
                  >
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
                      vectorBoxes={vectorBoxes}
                      android={/Android/i.test(navigator.userAgent)}
                      onPickRegion={pickRegion}
                      onPickBox={toggle}
                    />
                  </Box>
                  {/* 弹性垫层：图片区与选图区之间 0 高、会自己吃掉剩余高度的空块（用户 2026-12-13T20:58）。
                      选图区因此贴在内容区底部，图片区变矮时垫层自动变高。拖动时图片区晚一帧，
                      缝里也是垫层的页面底色，而不是选图区。 */}
                  <Box data-testid="base-pad" sx={{ flex: 1, minHeight: 0 }} />
                  <Box
                    ref={setImportEl}
                    data-testid="import-slot"
                    data-import-h={importPanelH}
                    sx={{
                      flex: "0 0 auto",
                      // 识别中块按设计件给 37.5μ = 300；选择器态的导入面板仍由内容撑开
                      height: running ? (theme) => theme.spacing(37.5) : "auto",
                      maxHeight: layout.importMaxH,
                      overflowY: "auto",
                      bgcolor: "background.paper",
                    }}
                  >
                    {running ? runningBlock : importPanel}
                  </Box>
                </Box>
                <Sheet
                  height={sheetH}
                  maxHeight={layout.drawerMaxH}
                  handle={drawerH > 0}
                  onDragRelease={handleSheetRelease}
                  onDragHeight={setDragDrawerH}
                >
                  {resultPane}
                </Sheet>
              </Box>
            </>
          )}
        </Box>
        <SettingsPopover
          open={settingsOpen}
          rightInset={layout.insets.right}
          model={model}
          layoutOn={layoutOn}
          stripLineBreaks={stripLineBreaks}
          vectorBoxes={vectorBoxes}
          onModel={changeModel}
          onLayout={setLayoutOn}
          onStripLineBreaks={setStripLineBreaks}
          onVectorBoxes={setVectorBoxes}
          onClose={() => setSettingsOpen(false)}
        />
        {cameraOpen && (
          <CameraView
            insets={layout.insets}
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