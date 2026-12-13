import { vi } from "vitest";
import { render } from "@testing-library/react";
import App from "../App";

/** 集成测试里可编程的后端替身 */
const backend = vi.hoisted(() => ({
  /** 是否假装跑在 Tauri 里 */
  tauri: false,
  recognize: vi.fn(),
  imageSize: vi.fn(),
  blobToDataUrl: vi.fn(),
  writeClipboard: vi.fn(),
  readClipboardImage: vi.fn(),
  pickImageAsDataUrl: vi.fn(),
  appPhase: vi.fn(),
  warmupModel: vi.fn(),
  setSystemBars: vi.fn(),
  setBackConsumable: vi.fn(),
  systemInsets: vi.fn(),
  /** 捕获 listenBack 的回调，用例里手动触发返回键 */
  backHandler: null as null | (() => void),
}));

vi.mock("../ipc", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../ipc")>();
  return {
    ...actual,
    isTauri: () => backend.tauri,
    imageSize: backend.imageSize,
    blobToDataUrl: backend.blobToDataUrl,
    writeClipboard: backend.writeClipboard,
    readClipboardImage: backend.readClipboardImage,
    pickImageAsDataUrl: backend.pickImageAsDataUrl,
    appPhase: backend.appPhase,
    warmupModel: backend.warmupModel,
    recognizeDataUrl: backend.recognize,
    setSystemBars: backend.setSystemBars,
    setBackConsumable: backend.setBackConsumable,
    systemInsets: backend.systemInsets,
    listenBack: async (handler: () => void) => {
      backend.backHandler = handler;
      return () => {
        backend.backHandler = null;
      };
    },
  };
});

/** 取后端替身（用例里改它的行为） */
export function getBackend() {
  return backend;
}

/** 把后端替身复位到「浏览器演示模式 + 默认回包」 */
export function resetBackend() {
  backend.tauri = false;
  backend.imageSize.mockResolvedValue({ w: 800, h: 1000 });
  backend.blobToDataUrl.mockResolvedValue("data:image/png;base64,AA");
  backend.writeClipboard.mockResolvedValue(undefined);
  backend.readClipboardImage.mockResolvedValue(null);
  backend.pickImageAsDataUrl.mockResolvedValue(null);
  backend.appPhase.mockResolvedValue({ ocr: "ready", ocr_error: null, layout: "ready" });
  backend.warmupModel.mockResolvedValue(undefined);
  backend.setSystemBars.mockResolvedValue(undefined);
  backend.setBackConsumable.mockResolvedValue(undefined);
  backend.systemInsets.mockResolvedValue({ top: 0, bottom: 0, left: 0, right: 0 });
  backend.backHandler = null;
  backend.recognize.mockResolvedValue({
    image: { data_url: "data:image/png;base64,AA", width: 800, height: 1000, path: "/tmp/a.png" },
    result: {
      lines: [
        { index: 1, text: "标题一", score: 0.99, x: 0.1, y: 0.1, w: 0.3, h: 0.05 },
        { index: 2, text: "正文一", score: 0.95, x: 0.1, y: 0.2, w: 0.4, h: 0.05 },
      ],
      elapsed_ms: 1234,
      width: 800,
      height: 1000,
    },
    regions: [{ order: 1, class: "text", x: 0.1, y: 0.1, w: 0.4, h: 0.2, lines: [0, 1] }],
  });
}

/** 设定视口与 UA（App 挂载时读这两处） */
export function setEnv(width: number, height: number, userAgent = "Mozilla/5.0 (Windows NT 10.0)") {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
  Object.defineProperty(window.navigator, "userAgent", { configurable: true, value: userAgent });
}

/** 手机 UA */
export const ANDROID_UA = "Mozilla/5.0 (Linux; Android 9; Pixel 3) AppleWebKit/537.36";

/** 渲染整个应用 */
export function renderApp() {
  return render(<App />);
}