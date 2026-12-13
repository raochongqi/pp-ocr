/**
 * 前端到 Tauri 的唯一出口。
 *
 * 命令名、参数名、回包类型都集中在这里：组件不再直接 import
 * `@tauri-apps/*`，接缝测试（`src/ipc.contract.test.ts`）也能只盯这一个文件。
 * 浏览器里跑 dev / e2e 时没有 Tauri，`isTauri()` 为假，调用方走演示数据。
 */
import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { listen as tauriListen } from "@tauri-apps/api/event";
import { open as tauriOpen } from "@tauri-apps/plugin-dialog";
import { readFile as tauriReadFile } from "@tauri-apps/plugin-fs";
import { readImage as tauriReadImage, writeText as tauriWriteText } from "@tauri-apps/plugin-clipboard-manager";

/** 识别模型档位 */
export type ModelKind = "tiny" | "small";

/** 后端回包：选中的图片 */
export type PickedImage = {
  /** data:image/png;base64,... 用于预览 */
  data_url: string;
  width: number;
  height: number;
  /** 源文件路径（Android 上是缓存副本） */
  path: string;
};

/** 后端回包：一行文字（坐标是归一化的） */
export type OcrLine = { index: number; text: string; score: number; x: number; y: number; w: number; h: number };

/** 后端回包：一次识别 */
export type OcrResult = { lines: OcrLine[]; elapsed_ms: number; width: number; height: number };

/** 版面区域：归一化包围盒 + 落在其中的行下标 */
export type Region = { order: number; class: string; x: number; y: number; w: number; h: number; lines: number[] };

/** 后端回包：recognize_data_url 的完整结果 */
export type RecognizeOut = { image: PickedImage; result: OcrResult; regions: Region[] };

/**
 * 识别引擎的准备阶段。
 *
 * 三态必须能分开：「还在加载」与「加载失败」共用一句话时，用户永远不知道
 * 切档到底成没成功。
 */
export type OcrPhase = "idle" | "loading" | "ready" | "failed";

/** 后端回包：模型准备状态 */
export type AppPhase = { ocr: OcrPhase; ocr_error: string | null; layout: "loading" | "ready" | "off" };

/** 前端会调用的后端命令名（与 src-tauri/src/lib.rs 的 generate_handler! 一一对应） */
export const COMMANDS = {
  appPhase: "app_phase",
  warmupModel: "warmup_model",
  recognizeDataUrl: "recognize_data_url",
  setSystemBars: "set_system_bars",
  setBackConsumable: "set_back_consumable",
  systemInsets: "system_insets",
} as const;

/** 是否运行在 Tauri 里；浏览器里跑 dev / e2e 时为假 */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/**
 * 查模型准备状态。
 *
 * @param model 当前档位（决定识别引擎是否就绪）
 * @returns 识别引擎与版面模型的阶段
 */
export function appPhase(model: ModelKind): Promise<AppPhase> {
  return tauriInvoke<AppPhase>(COMMANDS.appPhase, { model });
}

/**
 * 让后端按指定档位准备识别引擎。
 *
 * 加载本身可能几秒级，进度用 appPhase 轮询；失败时 Promise reject，原因可读。
 *
 * @param model 目标档位
 */
export function warmupModel(model: ModelKind): Promise<void> {
  return tauriInvoke<void>(COMMANDS.warmupModel, { model });
}

/**
 * 对一张 data URL 图片跑识别（含版面分析）。
 *
 * @param input 图片、档位、是否做版面分析
 * @returns 原图、文字行、版面区域
 */
export function recognizeDataUrl(input: { dataUrl: string; model: ModelKind; layout: boolean }): Promise<RecognizeOut> {
  return tauriInvoke<RecognizeOut>(COMMANDS.recognizeDataUrl, {
    dataUrl: input.dataUrl,
    model: input.model,
    layout: input.layout,
  });
}

/** 系统栏配色：两条栏各自的底色与图标亮度 */
export type SystemBars = {
  /** 状态栏 0xRRGGBB，与顶栏同色 */
  status: number;
  /** 导航栏 0xRRGGBB，与页面底色同色 */
  nav: number;
  /** 状态栏用深色图标（底色浅时 true） */
  statusLight: boolean;
  /** 导航栏用深色图标（底色浅时 true） */
  navLight: boolean;
};

/**
 * 让系统状态栏 / 导航栏跟随应用主题（仅 Android 生效）。
 *
 * @param input 两条栏各自的颜色与图标亮度
 */
export function setSystemBars(input: SystemBars): Promise<void> {
  return tauriInvoke<void>(COMMANDS.setSystemBars, {
    status: input.status,
    nav: input.nav,
    statusLight: input.statusLight,
    navLight: input.navLight,
  });
}

/**
 * 告诉后端「现在按 Android 返回键，我能不能自己处理」。
 *
 * @param consumable 能处理时 true（后端据此消费返回键并投递 app-back）
 */
export function setBackConsumable(consumable: boolean): Promise<void> {
  return tauriInvoke<void>(COMMANDS.setBackConsumable, { consumable });
}

/**
 * 系统栏此刻压住内容的四边高度（CSS px）；系统已让位时全是 0。
 *
 * 四边都要：三键导航在横屏会挪到右侧，那是系统栏（与「刘海/挖孔不做」是两件事）。
 */
export type SystemInsets = { top: number; bottom: number; left: number; right: number };

/**
 * 读系统栏压住内容的高度（仅 Android；其它平台恒 0）。
 *
 * 系统让位时是 0 / 0（Android ≤ 14）；Android 15 起被强制 edge-to-edge 时才有非 0 值。
 */
export function systemInsets(): Promise<SystemInsets> {
  return tauriInvoke<SystemInsets>(COMMANDS.systemInsets, {});
}

/**
 * 订阅 Android 返回键（由 Rust 侧在消费时投递）。
 *
 * @param handler 收到返回键时的处理函数
 * @returns 取消订阅的函数
 */
export async function listenBack(handler: () => void): Promise<() => void> {
  return tauriListen("app-back", () => handler());
}

/**
 * 弹系统选图器并把选中的文件读成 data URL。
 *
 * 取消时返回 null（不算错误，界面不动）。
 */
export async function pickImageAsDataUrl(): Promise<string | null> {
  const picked = await tauriOpen({ multiple: false, directory: false });
  if (!picked || typeof picked !== "string") return null;
  const bytes = await tauriReadFile(picked);
  return blobToDataUrl(new Blob([new Uint8Array(bytes)]));
}

/**
 * 读剪贴板里的图片并转成 data URL。
 *
 * @returns 图片；剪贴板里没有图片时为 null
 */
export async function readClipboardImage(): Promise<string | null> {
  let image;
  try {
    image = await tauriReadImage();
  } catch {
    // 剪贴板里不是图片时插件直接报错，这里当成「没有图片」
    return null;
  }
  if (!image) return null;
  const [raw, size] = await Promise.all([image.rgba(), image.size()]);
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

/**
 * 写文本到剪贴板。
 *
 * 浏览器里跑 dev / 测试时退回 `navigator.clipboard`，调用方只需要关心「写成功没有」。
 *
 * @param text 要复制的文本
 */
export async function writeClipboard(text: string): Promise<void> {
  if (!isTauri()) {
    if (!navigator.clipboard) throw new Error("浏览器不给剪贴板权限");
    await navigator.clipboard.writeText(text);
    return;
  }
  await tauriWriteText(text);
}

/**
 * 把 Blob 读成 data URL。
 *
 * @param blob 图片数据
 * @returns data URL
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** 解码等太久也算读不出来：不要让界面卡在「等图片尺寸」上（设计稿 §5.2） */
const SIZE_TIMEOUT_MS = 3000;

/**
 * 读 data URL 的原始尺寸。
 *
 * 解码失败或超时返回 { w: 0, h: 0 }，由调用方决定怎么提示——静默按 1×1 处理会让
 * 图从界面上消失，规格不允许（设计稿 §5.2）。
 *
 * @param dataUrl 图片
 * @returns 宽高；读不出来时是 0
 */
export function imageSize(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (w: number, h: number) => {
      if (settled) return;
      settled = true;
      resolve({ w, h });
    };
    const timer = setTimeout(() => done(0, 0), SIZE_TIMEOUT_MS);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      done(img.naturalWidth, img.naturalHeight);
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(0, 0);
    };
    img.src = dataUrl;
  });
}
