/**
 * 深 / 浅色的决策与持久化（设计稿 §5.5）。
 *
 * 主题用 MUI 原生调色板，这里只决定「现在该用哪一套」：跟随系统为默认，
 * 用户手动切过就以本地存的为准，清掉那个键就回到跟随系统。
 */

/** 传给 MUI createTheme 的模式 */
export type ThemeMode = "light" | "dark";

/** 本地存的值：null 表示没有手动覆盖过 */
export type StoredMode = ThemeMode | null;

/** 本地存储键：有值即视为用户手动覆盖过（设计稿 §5.5） */
export const THEME_KEY = "ppocr-theme";

/** 系统是否支持 prefers-color-scheme（Chrome 76 起；不支持就降级为浅色） */
export function supportsSystemTheme(mq: Pick<MediaQueryList, "media"> | null | undefined): boolean {
  if (!mq) return false;
  return mq.media !== "not all" && mq.media !== "";
}

/**
 * 决定当前用哪套配色。
 *
 * @param stored 本地存的手动选择
 * @param supported 系统是否支持深浅色偏好
 * @param systemDark 系统当前是否深色
 * @returns 最终模式
 */
export function resolveThemeMode(stored: StoredMode, supported: boolean, systemDark: boolean): ThemeMode {
  if (stored) return stored;
  if (supported && systemDark) return "dark";
  return "light";
}

/**
 * 读本地存的手动选择。
 *
 * @param storage 本地存储（测试可传桩）
 * @returns 存的值；没有或不合法时为 null
 */
export function readStoredMode(storage: Pick<Storage, "getItem"> | null | undefined): StoredMode {
  if (!storage) return null;
  const raw = storage.getItem(THEME_KEY);
  return raw === "dark" || raw === "light" ? raw : null;
}

/**
 * 写入手动选择（点一下主题按钮就等于覆盖系统偏好）。
 *
 * @param storage 本地存储（测试可传桩）
 * @param mode 要记住的模式
 */
export function writeStoredMode(storage: Pick<Storage, "setItem"> | null | undefined, mode: ThemeMode): void {
  storage?.setItem(THEME_KEY, mode);
}

/**
 * 手动切换：把当前模式换成另一套。
 *
 * @param current 当前模式
 * @returns 切换后的模式
 */
export function toggleMode(current: ThemeMode): ThemeMode {
  return current === "dark" ? "light" : "dark";
}
