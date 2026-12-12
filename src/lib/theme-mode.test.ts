import { describe, expect, it } from "vitest";
import { THEME_KEY, readStoredMode, resolveThemeMode, supportsSystemTheme, toggleMode, writeStoredMode } from "./theme-mode";

/** 最小存储桩 */
const storage = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    data,
  };
};

describe("resolveThemeMode", () => {
  it("手动覆盖优先于系统偏好", () => {
    expect(resolveThemeMode("light", true, true)).toBe("light");
    expect(resolveThemeMode("dark", true, false)).toBe("dark");
  });

  it("没有手动覆盖时跟随系统", () => {
    expect(resolveThemeMode(null, true, true)).toBe("dark");
    expect(resolveThemeMode(null, true, false)).toBe("light");
  });

  it("系统不支持深浅色时降级为浅色", () => {
    expect(resolveThemeMode(null, false, true)).toBe("light");
  });
});

describe("supportsSystemTheme", () => {
  it("matchMedia 缺失或不支持时为假", () => {
    expect(supportsSystemTheme(null)).toBe(false);
    expect(supportsSystemTheme({ media: "not all" } as MediaQueryList)).toBe(false);
    expect(supportsSystemTheme({ media: "" } as MediaQueryList)).toBe(false);
  });

  it("能解析媒体查询时为真", () => {
    expect(supportsSystemTheme({ media: "(prefers-color-scheme: dark)" } as MediaQueryList)).toBe(true);
  });
});

describe("本地存储", () => {
  it("读不到或不合法时当作没有覆盖", () => {
    expect(readStoredMode(null)).toBe(null);
    expect(readStoredMode(storage())).toBe(null);
    expect(readStoredMode(storage({ [THEME_KEY]: "blue" }))).toBe(null);
  });

  it("写入后可读回，键名是 ppocr-theme", () => {
    const s = storage();
    writeStoredMode(s, "dark");
    expect(readStoredMode(s)).toBe("dark");
    expect(s.data[THEME_KEY]).toBe("dark");
  });
});

describe("toggleMode", () => {
  it("两套配色互相切换", () => {
    expect(toggleMode("light")).toBe("dark");
    expect(toggleMode("dark")).toBe("light");
  });
});
