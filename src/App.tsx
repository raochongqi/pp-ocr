import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { open as tauriOpen } from "@tauri-apps/plugin-dialog";
import { readFile as tauriReadFile } from "@tauri-apps/plugin-fs";
import { writeText as tauriWriteText } from "@tauri-apps/plugin-clipboard-manager";
import { DEMO_LINES, DEMO_META, type Line } from "./data";
import { copyPayload, regionLabel, statusText } from "./lib/result";

/** 是否运行在 Tauri 里（浏览器里跑 dev 时走演示数据） */
const IN_TAURI = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

type PickedImage = { data_url: string; width: number; height: number; path: string };
type OcrLine = { index: number; text: string; score: number; x: number; y: number; w: number; h: number };
type OcrResult = { lines: OcrLine[]; elapsed_ms: number; width: number; height: number };

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  return tauriInvoke<T>(cmd, args);
}

/** 把 Blob 读成 data URL */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** 读 data URL 的自然尺寸 */
function imageSize(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 1, h: 1 });
    img.src = dataUrl;
  });
}

/** 弹系统选图器，把选中的文件读成 data URL（Android 走 SAF，桌面走系统对话框） */
/** 从剪贴板读图并转成 data URL；剪贴板里没有图片时返回 null */
export async function readClipboardImage(): Promise<string | null> {
  const { readImage } = await import("@tauri-apps/plugin-clipboard-manager");
  let img;
  try {
    img = await readImage();
  } catch {
    // 剪贴板里不是图片时插件会直接报错，这里当成「没有图片」
    return null;
  }
  if (!img) return null;
  const [raw, size] = await Promise.all([img.rgba(), img.size()]);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const data = ctx.createImageData(size.width, size.height);
  data.data.set(raw);
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL("image/png");
}

async function pickAsDataUrl(): Promise<string | null> {
  const picked = await tauriOpen({
    multiple: false,
    directory: false,
  });
  if (!picked || typeof picked !== "string") return null;
  const bytes = await tauriReadFile(picked);
  const blob = new Blob([new Uint8Array(bytes)]);
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

type Screen = "picker" | "running" | "result";

/** 版面区域：归一化包围盒 + 落在其中的行下标 */
type Region = {
  order: number;
  class: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: number[];
};

/** recognize_data_url 的完整回包 */
type RecognizeOut = { image: PickedImage; result: OcrResult; regions: Region[] };

/** 是否运行在 Android 上 */
const IS_ANDROID = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

/** 断点：与设计稿一致，780 逻辑像素 */
const WIDE = 780;
/** 导入面板固定高度：取景区高度 = min(窗口 − 抽屉高, 窗口 − 这个值) */
const IMPORT_H = 300;
/** 抽屉静止时占 body 的高度比例 */
const DRAWER_RATIO = 0.55;

function useIsWide() {
  const [wide, setWide] = useState(() => window.innerWidth >= WIDE);
  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= WIDE);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return wide;
}

/** 顶栏：标题 + 状态点 + 模型段控 */
/** 设置浮层：识别模型档位与版面识别开关 */
function SettingsPanel(props: {
  model: "tiny" | "small";
  layoutOn: boolean;
  onModel: (m: "tiny" | "small") => void;
  onLayout: (on: boolean) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="scrim" onClick={props.onClose} />
      <div className="settings" role="dialog" aria-label="设置">
        <div className="set-head">
          <span>设置</span>
          <button onClick={props.onClose}>完成</button>
        </div>
        <div className="set-row">
          <div>
            <div className="k">识别模型</div>
            <div className="h">轻量快 2—3 倍，标准更准</div>
          </div>
          <div className="set-seg">
            <button className={props.model === "tiny" ? "on" : ""} onClick={() => props.onModel("tiny")}>
              轻量
            </button>
            <button className={props.model === "small" ? "on" : ""} onClick={() => props.onModel("small")}>
              标准
            </button>
          </div>
        </div>
        <div className="set-row">
          <div>
            <div className="k">版面识别</div>
            <div className="h">关闭后只显示行视图</div>
          </div>
          <button className={"sw" + (props.layoutOn ? "" : " off")} onClick={() => props.onLayout(!props.layoutOn)} aria-label="版面识别">
            <i />
          </button>
        </div>
      </div>
    </>
  );
}

function Bar(props: {
  /** 状态文案：离线 / 加载模型中 / 识别中 */
  status: string;
  /** 模型是否还在加载（绿点呼吸） */
  loading: boolean;
  busy: boolean;
  dark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <header className="bar">
      <span className="bar-name">PP-OCRv6</span>
      <i className={"bar-dot" + (props.loading ? " loading" : "")} />
      <span className="bar-status">{props.status}</span>
      <div className="bar-grow" />
      <button className="bar-menu" onClick={props.onOpenSettings} aria-label="设置">
        ···
      </button>
      <button className="bar-theme" onClick={props.onToggleTheme} aria-label={props.dark ? "切换到浅色" : "切换到深色"}>
        {props.dark ? "☀" : "☾"}
      </button>
      {props.busy && <div className="bar-sweep" />}
    </header>
  );
}

/** 取景区：空态 / 图片 + 检测框 / 识别中 */
function Stage(props: {
  screen: Screen;
  image: string;
  boxes: Line[];
  /** 版面区域；有则画区域框，不画行框 */
  regions: Region[];
  expanded: Set<number>;
  /** 当前视图，决定画区域框还是行框 */
  view: "para" | "inside" | "line";
  /** 点区域框：勾选整段 */
  onPickRegion: (region: Region) => void;
  imgW: number;
  imgH: number;
  onPickBox: (index: number) => void;
  selected: Set<number>;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [props.screen, props.image]);

  const { screen } = props;
  if (screen === "picker" && !props.image) {
    return (
      <div className="stage">
        <div className="stage-inner">
          <i className="tick tl" /><i className="tick tr" /><i className="tick bl" /><i className="tick br" />
          <div className="picker-frame">
            <div className="cross" />
            <div className="t1">此处放置图片</div>
            <div className="t2">{IS_ANDROID ? "从相册选择，或拖进来" : "选择文件、粘贴，或拖进来"}</div>
          </div>
        </div>
      </div>
    );
  }

  // 等比适配：取容器与图片原始尺寸的较小缩放比
  const pad = 16;
  const availW = Math.max(40, box.w - pad * 2);
  const availH = Math.max(40, box.h - pad * 2);
  const iw = props.imgW || 1;
  const ih = props.imgH || 1;
  const scale = Math.min(availW / iw, availH / ih, 1);
  const w = Math.round(iw * scale);
  const h = Math.round(ih * scale);

  return (
    <div className="stage" ref={wrapRef}>
      <div className="stage-inner">
        <i className="tick tl" /><i className="tick tr" /><i className="tick bl" /><i className="tick br" />
        <div className="doc-wrap">
          <div className="doc-frame" style={{ width: w, height: h }}>
            {props.image ? (
              <img className="doc-img" src={props.image} alt="" style={{ width: w, height: h }} />
            ) : (
              <div className="doc-img" style={{ width: w, height: h, background: "#FFFDF6" }} />
            )}
            {screen === "result" && (
              <div className="boxes">
                {props.regions.length > 0 && props.view !== "line"
                  ? props.regions.map((r) => {
                      const active =
                        props.expanded.has(r.order) ||
                        r.lines.some((i) => props.boxes[i] && props.selected.has(props.boxes[i].id));
                      return (
                        <div
                          key={"r" + r.order}
                          className={
                            "rbox" +
                            (r.class === "doc_title" ? " title" : "") +
                            (active ? " active" : "") +
                            (r.lines.every((i) => props.boxes[i] && props.selected.has(props.boxes[i].id)) ? " on" : "")
                          }
                          onClick={() => props.onPickRegion(r)}
                          style={{
                            left: `${r.x * 100}%`,
                            top: `${r.y * 100}%`,
                            width: `${r.w * 100}%`,
                            height: `${r.h * 100}%`,
                          }}
                        />
                      );
                    })
                  : props.boxes.filter((l) => l.box).map((l) => {
                  const b = l.box!;
                  return (
                    <div
                      key={l.id}
                      className={"box" + (props.selected.has(l.id) ? " sel" : "")}
                      style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
                      onClick={() => props.onPickBox(l.id)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 应用内相机：取景预览 + 快门，拍到的帧直接交给识别流程。
 *
 * @param onCapture 拍到一帧（data URL）
 * @param onClose 关闭取景
 */
function CameraView(props: { onCapture: (dataUrl: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setReady(true);
        }
      } catch (e) {
        setError(String(e));
      }
    };
    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const shoot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    props.onCapture(canvas.toDataURL("image/jpeg", 0.92));
  };

  return (
    <div className="cam">
      <video ref={videoRef} className="cam-video" playsInline muted autoPlay />
      <div className="cam-frame">
        <i className="tick tl" /><i className="tick tr" /><i className="tick bl" /><i className="tick br" />
      </div>
      {error && <div className="cam-err">相机打不开：{error}</div>}
      <div className="cam-bar">
        <button className="cam-close" onClick={props.onClose}>关闭</button>
        <button className="cam-shutter" onClick={shoot} disabled={!ready} aria-label="快门">
          <i />
        </button>
        <span className="cam-placeholder" />
      </div>
    </div>
  );
}

/**
 * 一个版面段落在结果区的呈现。
 *
 * - `para`：只显示段落文字，超长时截断并给「展开」，展开后显示完整文字（不出行、不出分数）
 * - `inside`：段头 + 该段全部行（每行带分数、勾选、复制）
 *
 * @param region 段落区域
 * @param lines 该段包含的文字行
 * @param mode 呈现方式
 * @param expanded 段落视图里是否已展开
 * @param selected 已勾选的行 id
 * @param copied 刚复制的行 id
 * @param onToggleExpand 切换展开
 * @param onToggle 勾选某行
 * @param onCopy 复制某行
 */
function ParagraphBlock(props: {
  region: Region;
  lines: Line[];
  mode: "para" | "inside";
  expanded: boolean;
  selected: Set<number>;
  copied: number;
  onToggleExpand: () => void;
  onToggle: (id: number) => void;
  onCopy: (id: number) => void;
}) {
  const textRef = useRef<HTMLDivElement | null>(null);
  const [overflow, setOverflow] = useState(false);
  const text = props.lines.map((l) => l.text).join("");
  const groupOn = props.lines.every((l) => props.selected.has(l.id));
  const canExpand = props.mode === "para" && overflow;

  // 收起态下量一次是否溢出；窗口尺寸变化时重新量
  useEffect(() => {
    if (props.mode !== "para" || props.expanded) return;
    const el = textRef.current;
    if (!el) return;
    const check = () => setOverflow(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [props.mode, props.expanded, text]);

  return (
    <div className={"para" + (props.expanded ? " open" : "") + (groupOn ? " sel" : "")}>
      <div className="prow" onClick={canExpand || (props.mode === "para" && props.expanded) ? props.onToggleExpand : undefined}>
        <span className={"ptag" + (props.region.class === "doc_title" ? " t" : "")}>{regionLabel(props.region.class)}</span>
        <span className="pmeta">{props.lines.length} 行</span>
        <span className="grow" />
        {props.mode === "para" && (props.expanded || canExpand) && (
          <span className="pexp">{props.expanded ? "收起" : "展开"}</span>
        )}
        <button
          className="pcheck"
          onClick={(e) => {
            e.stopPropagation();
            props.lines.forEach((l) => props.onToggle(l.id));
          }}
        >
          <span className={"box-chk" + (groupOn ? " on" : "")} />
        </button>
      </div>
      {props.mode === "para" ? (
        <div
          ref={textRef}
          className={"ptext" + (props.expanded ? "" : " clamp")}
          onClick={canExpand || props.expanded ? props.onToggleExpand : undefined}
        >
          {text}
        </div>
      ) : (
        <div className="lines">
          {props.lines.map((l) => (
            <Row
              key={l.id}
              line={l}
              selected={props.selected.has(l.id)}
              copied={props.copied === l.id}
              onToggle={() => props.onToggle(l.id)}
              onCopy={() => props.onCopy(l.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}


/** 结果里的单行 */
function Row(props: {
  line: Line;
  selected: boolean;
  copied: boolean;
  onToggle: () => void;
  onCopy: () => void;
}) {
  const { line } = props;
  return (
    <div className={"row" + (props.selected ? " sel" : "")}>
      <div className="idx">{String(line.id).padStart(2, "0")}</div>
      <div className="txt">{line.text}</div>
      <div className={"score" + (line.score < 0.98 ? " low" : "")}>{(line.score * 100).toFixed(1)}%</div>
      <button className={"copy-btn" + (props.copied ? " copied" : "")} onClick={props.onCopy} title="复制这一行">
        <svg className="copy" viewBox="0 0 12 13" fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M4 .5h6.5V7M.5 3.5H7v8H.5z" />
        </svg>
        <svg className="check" viewBox="0 0 12 13" fill="none" stroke="#0F8E9B" strokeWidth="1.8">
          <path d="M1 6l3 3.5L10 1.5" />
        </svg>
      </button>
      <div className="chk">
        <span className={"box-chk" + (props.selected ? " on" : "")} onClick={props.onToggle} />
      </div>
    </div>
  );
}

/** 纸面内容（导入 / 识别中 / 结果），手机与桌面共用 */
function SheetBody(props: {
  screen: Screen;
  lines: Line[];
  selected: Set<number>;
  copied: number;
  onToggle: (id: number) => void;
  onToggleAll: () => void;
  onCopy: (id: number) => void;
  onCopyAll: () => void;
  /** 是否刚复制过（按钮反馈） */
  copiedAll: boolean;
  /** 是否显示三视图切换（关掉版面后只留行视图） */
  showViews: boolean;
  onCancel: () => void;
  onPick: (source: "camera" | "album" | "clipboard") => void;
  onRerun?: () => void;
  hasImage?: boolean;
  /** 结果视图：段落或逐行 */
  view: "para" | "inside" | "line";
  onView: (v: "para" | "inside" | "line") => void;
  /** 已展开的段落 */
  expanded: Set<number>;
  onToggleExpand: (order: number) => void;
  desktop: boolean;
  regions: Region[];
  meta: { seconds: number; width: number; height: number };
  onSwap?: () => void;
}) {
  const { screen } = props;
  if (screen === "picker") {
    return (
      <>
        {props.hasImage && props.onRerun && (
          <div className="imp" onClick={props.onRerun}>
            <div className="ic">↻</div>
            <div className="mid">
              <div className="t">重新识别此图片</div>
              <div className="s">沿用当前图片，重跑一遍</div>
            </div>
            <div className="arrow">›</div>
          </div>
        )}
        <div className="imp" onClick={() => props.onPick("camera")}>
          <div className="ic">◎</div>
          <div className="mid">
            <div className="t">拍照</div>
            <div className="s">对准纸张，自动框选</div>
          </div>
          <div className="arrow">›</div>
        </div>
        <div className="imp" onClick={() => props.onPick("album")}>
          <div className="ic">▤</div>
          <div className="mid">
            <div className="t">{props.desktop ? "选择文件" : "从相册选择"}</div>
            <div className="s">PNG · JPG · WEBP</div>
          </div>
          <div className="arrow">›</div>
        </div>
        {!IS_ANDROID && (
        <div className="imp" onClick={() => props.onPick("clipboard")}>
          <div className="ic">▣</div>
          <div className="mid">
            <div className="t">从剪贴板粘贴</div>
            <div className="s">截图后直接粘进来</div>
          </div>
          <div className="arrow">›</div>
        </div>
        )}
        <div className="hint">默认轻量模型，识别每张约 1 秒；可在设置里切到标准模型。</div>
      </>
    );
  }

  if (screen === "running") {
    return (
      <>
        <div className="sheet-head">
          <div className="n">识别中</div>
          <div className="sep" />
          <div className="meta">预计 1—2 秒</div>
        </div>
        <div className="run-line">
          <span className="run-bar" />
        </div>
        <div style={{ flex: 1 }} />
        <div className="sheet-foot">
          <button className="btn ghost" onClick={props.onCancel}>取消识别</button>
        </div>
      </>
    );
  }

  const allSelected = props.lines.length > 0 && props.selected.size === props.lines.length;
  const hasRegions = props.regions.length > 0;
  const paraView = hasRegions && props.view !== "line";

  return (
    <>
      <div className="sheet-head">
        {props.desktop && <button className="swap" onClick={props.onSwap}>换一张</button>}
        {paraView ? (
          <>
            <div className="n">{props.regions.length}</div>
            <div className="u">段</div>
            <div className="sep" />
            <div className="meta">{props.lines.length} 行</div>
          </>
        ) : (
          <>
            <div className="n">{props.lines.length}</div>
            <div className="u">行</div>
          </>
        )}
        <div className="sep" />
        <div className="meta">{props.meta.seconds} s</div>
        <div className="grow" />
        {props.showViews && hasRegions && (
          <div className="mini">
            <button className={props.view === "para" ? "on" : ""} onClick={() => props.onView("para")}>段落</button>
            <button className={props.view === "inside" ? "on" : ""} onClick={() => props.onView("inside")}>段内</button>
            <button className={props.view === "line" ? "on" : ""} onClick={() => props.onView("line")}>行</button>
          </div>
        )}
        <button className="all" onClick={props.onToggleAll}>
          <span className={"box-chk" + (allSelected ? " on" : "")} />全选
        </button>
      </div>
      <div className={"rows" + (paraView ? " para-rows" : "")}>
        {paraView
          ? props.regions.map((r) => {
              const grpLines = r.lines.map((i) => props.lines[i]).filter(Boolean);
              if (grpLines.length === 0) return null;
              return (
                <ParagraphBlock
                  key={r.order}
                  region={r}
                  lines={grpLines}
                  mode={props.view === "inside" ? "inside" : "para"}
                  expanded={props.expanded.has(r.order)}
                  selected={props.selected}
                  copied={props.copied}
                  onToggleExpand={() => props.onToggleExpand(r.order)}
                  onToggle={props.onToggle}
                  onCopy={props.onCopy}
                />
              );
            })
          : props.lines.map((l) => (
              <Row
                key={l.id}
                line={l}
                selected={props.selected.has(l.id)}
                copied={props.copied === l.id}
                onToggle={() => props.onToggle(l.id)}
                onCopy={() => props.onCopy(l.id)}
              />
            ))}
      </div>
      <div className="sheet-foot">
        <button className="btn" onClick={props.onCopyAll}>
          {props.copiedAll ? "已复制" : "复制全部"}
        </button>
      </div>
    </>
  );
}

export default function App() {
  const wide = useIsWide();
  const [screen, setScreen] = useState<Screen>("picker");
  const [lines, setLines] = useState<Line[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(-1);
  /** 「复制全部」刚点过，按钮短暂显示已复制 */
  const [copiedAll, setCopiedAll] = useState(false);
  /** 版面模型阶段：loading / ready / off */
  const [layoutPhase, setLayoutPhase] = useState<"loading" | "ready" | "off">("loading");
  /** 设置浮层是否打开 */
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** 识别模型档位：轻量默认 */
  const [model, setModel] = useState<"tiny" | "small">(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem("ppocr.model") : null;
    return saved === "small" ? "small" : "tiny";
  });
  /** 是否启用版面识别 */
  const [layoutOn, setLayoutOn] = useState(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem("ppocr.layout") : null;
    return saved !== "off";
  });
  /** 识别引擎（标准模型）是否已就绪 */
  const [ocrReady, setOcrReady] = useState(false);
  useEffect(() => {
    if (typeof localStorage !== "undefined") localStorage.setItem("ppocr.model", model);
  }, [model]);

  useEffect(() => {
    if (typeof localStorage !== "undefined") localStorage.setItem("ppocr.layout", layoutOn ? "on" : "off");
    if (!layoutOn) setView("line");
  }, [layoutOn]);

  /** 两个模型都就绪才算加载完成 */
  const loading = IN_TAURI ? !ocrReady || (layoutOn && layoutPhase === "loading") : false;
  /** 结果区视图：段落或逐行 */
  const [view, setView] = useState<"para" | "inside" | "line">("para");
  /** 已展开成行的段落（按阅读顺序号） */
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  /** 版面分段；空表表示没装版面模型，列表按行平铺 */
  const [regions, setRegions] = useState<Region[]>([]);
  /** 相机取景层是否打开 */
  const [cameraOpen, setCameraOpen] = useState(false);
  /** 文件正拖在取景区上方 */
  const [dropOver, setDropOver] = useState(false);
  /** 夜间模式：默认跟随系统，手动切换后记住选择 */
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem("ppocr-theme");
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });
  // 系统栏跟随主题：浅色模式用纸色 + 深色图标，深色模式反之
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (!IN_TAURI) return;
    invoke("set_system_bars", { color: dark ? 0x15171b : 0xe9e4d9, light: !dark }).catch(() => {});
  }, [dark]);

  // 版面模型在后台准备，界面只轮询状态
  useEffect(() => {
    if (!IN_TAURI) {
      setLayoutPhase("off");
      return;
    }
    let stopped = false;
    const tick = async () => {
      try {
        const phase = await invoke<{ ocr: boolean; layout: "loading" | "ready" | "off" }>("app_phase", { model });
        if (stopped) return;
        setOcrReady(phase.ocr);
        setLayoutPhase(phase.layout);
        if (!phase.ocr || (layoutOn && phase.layout === "loading")) window.setTimeout(tick, 600);
      } catch {
        if (!stopped) setLayoutPhase("off");
      }
    };
    tick();
    return () => {
      stopped = true;
    };
  }, [model, layoutOn]);

  // 换档位后引擎要重建，先回到「加载中」
  useEffect(() => {
    setOcrReady(false);
  }, [model]);

  const toggleTheme = useCallback(() => {
    setDark((d) => {
      localStorage.setItem("ppocr-theme", d ? "light" : "dark");
      return !d;
    });
  }, []);
  const [image, setImage] = useState<string>("");
  const [meta, setMeta] = useState(DEMO_META);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(0);
  const draggingRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const busy = screen === "running";

  const reset = useCallback(() => {
    setScreen("picker");
    window.setTimeout(() => {
      setLines([]);
      setSelected(new Set());
      setCopied(-1);
      setRegions([]);
      // 图片保留：回到选择器还能「重新识别此图片」
    }, 220);
  }, []);

  // 状态栏让位：优先用 env(safe-area-inset-top)，取不到时 Android 按 24px 兜底
  useEffect(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top, 0px);";
    document.body.appendChild(probe);
    const inset = probe.getBoundingClientRect().height;
    probe.remove();
    const probeBottom = document.createElement("div");
    probeBottom.style.cssText = "position:fixed;bottom:0;left:0;width:1px;height:env(safe-area-inset-bottom, 0px);";
    document.body.appendChild(probeBottom);
    const insetBottom = probeBottom.getBoundingClientRect().height;
    probeBottom.remove();

    const ua = navigator.userAgent;
    const isAndroid = /Android/i.test(ua);
    const api = Number((ua.match(/Android (\d+)/) || [])[1] || 0);
    const top = inset > 0 ? inset : isAndroid ? 24 : 0;
    // Android 8/9 多是三键导航，需要 48px；10 之后是手势条
    const bottom = insetBottom > 0 ? insetBottom : isAndroid ? (api >= 10 ? 24 : 48) : 0;
    document.documentElement.style.setProperty("--safe-top", `${top}px`);
    document.documentElement.style.setProperty("--safe-bottom", `${bottom}px`);
  }, []);

  // 抽屉下拉：元素级手势在 Android WebView 里收不到，改在 document 上监听，
  // 只认「起点落在抽屉顶部 40px 内」的触摸序列
  useEffect(() => {
    if (wide || screen !== "result") return;
    let active = false;
    let startY = 0;

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const top = sheetRef.current?.getBoundingClientRect().top ?? 0;
      if (t.clientY >= top - 10 && t.clientY <= top + 44) {
        active = true;
        startY = t.clientY;
        draggingRef.current = true;
        setDragging(true);
      }
    };
    const onMove = (e: TouchEvent) => {
      if (!active || !draggingRef.current) return;
      const t = e.touches[0];
      if (!t) return;
      if (e.cancelable) e.preventDefault();
      const el = sheetRef.current;
      if (el) el.style.transform = `translateY(${Math.max(0, t.clientY - startY)}px)`;
    };
    const onEnd = (e: TouchEvent) => {
      if (!active) return;
      active = false;
      draggingRef.current = false;
      setDragging(false);
      const t = e.changedTouches[0];
      const moved = Math.max(0, (t ? t.clientY : startY) - startY);
      if (sheetRef.current) sheetRef.current.style.transform = "";
      if (moved > 60) reset();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, [wide, screen, reset]);

  // Android 返回键：非选择器态一律回选择器
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && screen !== "picker") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, reset]);

  /**
   * 跑一次识别：先把图摆上去再进识别态，失败回到选择器并显示错误。
   * @param dataUrl 图片的 data URL
   */
  const processDataUrl = useCallback(
    async (dataUrl: string) => {
      setError("");
      if (!IN_TAURI) {
        setScreen("running");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          setLines(DEMO_LINES);
          setMeta(DEMO_META);
          // 演示数据：前两行当标题，其余当正文
          setRegions([
            { order: 1, class: "doc_title", x: 0.28, y: 0.06, w: 0.52, h: 0.03, lines: [0, 1] },
            { order: 2, class: "text", x: 0.1, y: 0.12, w: 0.68, h: 0.42, lines: DEMO_LINES.slice(2).map((_, i) => i + 2) },
          ]);
          setScreen("result");
        }, 1600);
        return;
      }

      try {
        // 先把图片摆上去，再进识别态：避免识别过程中画面是空的
        const dims = await imageSize(dataUrl);
        setImage(dataUrl);
        setMeta((m) => ({ ...m, width: dims.w, height: dims.h }));
        setScreen("running");
        const out = await invoke<RecognizeOut>("recognize_data_url", { dataUrl, model, layout: layoutOn });
        const result = out.result;
        setRegions(out.regions || []);
        setLines(
          result.lines.map((l) => ({
            id: l.index,
            text: l.text,
            score: l.score,
            box: { x: l.x, y: l.y, w: l.w, h: l.h },
          })),
        );
        setMeta({
          rows: result.lines.length,
          seconds: Number((result.elapsed_ms / 1000).toFixed(2)),
          width: result.width,
          height: result.height,
        });
        setSelected(new Set());
        setCopied(-1);
        setExpanded(new Set());
        setView("para");
        setScreen("result");
      } catch (e) {
        setError(String(e));
        setScreen("picker");
      }
    },
    [],
  );

  /**
   * 从某个入口取图并识别。
   *
   * @param source camera 相机，album 相册/文件，clipboard 剪贴板
   */
  const runOcr = useCallback(
    async (source: "camera" | "album" | "clipboard" = "album") => {
      if (!IN_TAURI) {
        await processDataUrl("");
        return;
      }
      try {
        // 先取图再切识别态，避免「界面先跳、取图器后弹」
        if (source === "camera") {
          setCameraOpen(true);
          return;
        }

        let dataUrl: string | null;
        if (source === "clipboard") {
          dataUrl = await readClipboardImage();
        } else {
          dataUrl = await pickAsDataUrl();
        }
        if (!dataUrl) {
          if (source === "clipboard") setError("剪贴板里没有图片");
          return;
        }
        await processDataUrl(dataUrl);
      } catch (e) {
        // 用户在相机/选择器里点了取消，不算错误
        const msg = String(e);
        if (!msg.includes("cancelled") && !msg.includes("canceled")) {
          setError(msg);
        }
        setScreen("picker");
      }
    },
    [processDataUrl],
  );

  // 桌面端：Ctrl+V 粘贴图片，或把文件拖到取景区
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            blobToDataUrl(file).then(processDataUrl).catch((err) => setError(String(err)));
          }
          return;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    // WebView 在非可编辑页面上不会把 Ctrl+V 变成 paste 事件，这里直接接管
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        e.preventDefault();
        runOcr("clipboard");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [processDataUrl]);


  /** 沿用当前图片重跑一次识别（不重新选图） */
  const rerun = useCallback(async () => {
    if (!image) return;
    await processDataUrl(image);
  }, [image, processDataUrl]);

  /** 展开/收起某一段 */
  const toggleExpand = useCallback((order: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(order)) next.delete(order);
      else next.add(order);
      return next;
    });
  }, []);

  const toggle = useCallback((id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const copyText = useCallback(async (text: string) => {
    if (IN_TAURI) {
      await tauriWriteText(text);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
    }
  }, []);

  const copyLine = useCallback((id: number) => {
    const line = lines.find((l) => l.id === id);
    if (line) copyText(line.text).catch(() => {});
    setCopied(id);
    window.setTimeout(() => setCopied((c) => (c === id ? -1 : c)), 1500);
  }, [lines, copyText]);

  const copyAll = useCallback(() => {
    copyText(copyPayload(lines, selected)).catch(() => {});
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1500);
  }, [lines, selected, copyText]);

  // ── 手机抽屉：下拉关闭 ─────────────────────────
  const onHandleDown = (e: React.PointerEvent) => {
    // setPointerCapture 让手指滑出把手范围后仍然收得到 move
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* 合成事件没有真实 pointerId，忽略 */
    }
    e.preventDefault();
    dragStart.current = e.clientY;
    draggingRef.current = true;
    setDragging(true);
  };
  const onHandleMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    applyDrag(Math.max(0, e.clientY - dragStart.current));
  };
  const onHandleUp = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    const moved = Math.max(0, e.clientY - dragStart.current);
    applyDrag(0);
    if (moved > 60) reset();
  };

  const bodyH = Math.max(320, window.innerHeight - 54);
  // 抽屉高度：选择器/识别中都是 0（识别中的加载条占导入面板那格），出了结果再从 0 弹上去
  const drawerRest =
    wide || screen !== "result" ? 0 : Math.min(503, bodyH * DRAWER_RATIO);
  const drawerH = wide ? 0 : drawerRest;
  // 取景区 = min(body − 抽屉高, body − 导入面板高)
  const basePad = wide ? 0 : Math.max(0, drawerH - IMPORT_H);

  const sheetStyle = useMemo(() => {
    if (wide) return undefined;
    return { height: drawerH } as React.CSSProperties;
  }, [wide, drawerH]);

  // 拖动时直接改 transform，不逐帧 setState（那是「不跟手」的根因）
  const applyDrag = useCallback((dy: number) => {
    const el = sheetRef.current;
    if (el) el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
  }, []);

  const touchMode = typeof window !== "undefined" && "ontouchstart" in window;
  const dragHandlers = touchMode
    ? {
        onTouchStart: (e: React.TouchEvent) => {
          dragStart.current = e.touches[0].clientY;
          draggingRef.current = true;
          setDragging(true);
        },
        onTouchMove: (e: React.TouchEvent) => {
          if (!draggingRef.current) return;
          applyDrag(Math.max(0, e.touches[0].clientY - dragStart.current));
        },
        onTouchEnd: (e: React.TouchEvent) => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          setDragging(false);
          const moved = Math.max(0, (e.changedTouches[0]?.clientY ?? dragStart.current) - dragStart.current);
          applyDrag(0);
          if (moved > 60) reset();
        },
      }
    : {
        onPointerDown: onHandleDown,
        onPointerMove: onHandleMove,
        onPointerUp: onHandleUp,
        onPointerCancel: onHandleUp,
      };

  const sheet = (
    <div
      ref={sheetRef}
      className={"sheet" + (dragging ? " dragging" : "")}
      style={sheetStyle}
    >
      {!wide && screen === "result" && (
        <div className="sheet-handle" {...dragHandlers}>
          <i />
        </div>
      )}
      <SheetBody
        screen={screen}
        lines={lines}
        selected={selected}
        copied={copied}
        onToggle={toggle}
        onToggleAll={() => setSelected(selected.size === lines.length ? new Set() : new Set(lines.map((l) => l.id)))}
        onCopy={copyLine}
        onCopyAll={copyAll}
        copiedAll={copiedAll}
        showViews={layoutOn}
        onCancel={reset}
        onPick={runOcr}
        onRerun={rerun}
        hasImage={!!image}
        desktop={wide}
        regions={regions}
        view={view}
        onView={setView}
        expanded={expanded}
        onToggleExpand={toggleExpand}
        meta={meta}
        onSwap={reset}
      />
    </div>
  );


  return (
    <div
      className={"app" + (dropOver ? " drop-over" : "")}
      data-theme={dark ? "dark" : "light"}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes("Files")) {
          e.preventDefault();
          setDropOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDropOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDropOver(false);
        const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
        if (file) blobToDataUrl(file).then(processDataUrl).catch((err) => setError(String(err)));
      }}
      style={{ ["--import-h" as string]: `${IMPORT_H}px`, ["--base-pad" as string]: `${basePad}px` }}
    >
      <Bar
        status={statusText(!loading, screen === "running")}
        loading={loading}
        busy={busy}
        dark={dark}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      {settingsOpen && (
        <SettingsPanel
          model={model}
          layoutOn={layoutOn}
          onModel={(m) => {
            setModel(m);
            setOcrReady(false);
          }}
          onLayout={setLayoutOn}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {cameraOpen && (
        <CameraView
          onCapture={(dataUrl) => {
            setCameraOpen(false);
            processDataUrl(dataUrl);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}
      {dropOver && (
        <div className="drop-hint">
          <div className="drop-hint-box">松手放入</div>
        </div>
      )}
      {error && (
        <div className="err show">
          <div className="msg">{error}</div>
          <button className="close" onClick={() => setError("")}>关闭</button>
        </div>
      )}
      <div className="body">
        {wide ? (
          <>
            <Stage
                  screen={screen}
                  image={image}
                  boxes={lines}
                  regions={regions}
                  expanded={expanded}
                  view={view}
                  onPickRegion={(r) => r.lines.forEach((i) => lines[i] && toggle(lines[i].id))}
                  imgW={meta.width}
                  imgH={meta.height}
                  onPickBox={(id) => toggle(id)}
                  selected={selected}
                />
          <div className="side">
            <div className="side-base">
              <SheetBody
                screen={screen === "result" ? "picker" : screen}
                lines={lines}
                selected={selected}
                copied={copied}
                onToggle={toggle}
                onToggleAll={() => {}}
                onCopy={copyLine}
                onCopyAll={copyAll}
          copiedAll={copiedAll}
          showViews={layoutOn}
                onCancel={reset}
                onPick={runOcr}
                onRerun={rerun}
                hasImage={!!image}
                desktop
                regions={regions}
        view={view}
        onView={setView}
        expanded={expanded}
        onToggleExpand={toggleExpand}
                meta={meta}
              />
            </div>
            {screen === "result" && (
            <div className={"side-drawer open"}>
              <SheetBody
                screen={screen}
                lines={lines}
                selected={selected}
                copied={copied}
                onToggle={toggle}
                onToggleAll={() => setSelected(selected.size === lines.length ? new Set() : new Set(lines.map((l) => l.id)))}
                onCopy={copyLine}
                onCopyAll={copyAll}
                copiedAll={copiedAll}
                showViews={layoutOn}
                onCancel={reset}
                onPick={runOcr}
                onRerun={rerun}
                hasImage={!!image}
                desktop
                regions={regions}
                view={view}
                onView={setView}
                expanded={expanded}
                onToggleExpand={toggleExpand}
                meta={meta}
                onSwap={reset}
              />
            </div>
            )}
          </div>
          </>
        ) : (
          <>
            {/* 底层 = 主界面：取景区 + 导入面板，位置从头到尾不变 */}
            <div className={"base" + (dragging ? " dragging" : "")} style={{ paddingBottom: "var(--base-pad)" }}>
              <div className="base-stage">
                <Stage
                  screen={screen}
                  image={image}
                  boxes={lines}
                  regions={regions}
                  expanded={expanded}
                  view={view}
                  onPickRegion={(r) => r.lines.forEach((i) => lines[i] && toggle(lines[i].id))}
                  imgW={meta.width}
                  imgH={meta.height}
                  onPickBox={(id) => toggle(id)}
                  selected={selected}
                />
              </div>
              <div className="base-import">
                <SheetBody
                  screen={screen === "result" ? "picker" : screen}
                  lines={lines}
                  selected={selected}
                  copied={copied}
                  onToggle={toggle}
                  onToggleAll={() => {}}
                  onCopy={copyLine}
                  onCopyAll={copyAll}
                  copiedAll={copiedAll}
                  showViews={layoutOn}
                  onCancel={reset}
                  onPick={runOcr}
                  onRerun={rerun}
                  hasImage={!!image}
                  desktop={false}
                  regions={regions}
                  view={view}
                  onView={setView}
                  expanded={expanded}
                  onToggleExpand={toggleExpand}
                  meta={meta}
                />
              </div>
            </div>
            {/* 抽屉层：只在识别/结果态出现，盖在底层上 */}
            {screen !== "picker" && sheet}
          </>
        )}
      </div>
    </div>
  );
}