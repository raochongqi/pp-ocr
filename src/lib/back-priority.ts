/**
 * 返回键与 Esc 共用的一套优先级（用户 2026-12-12T15:18 定：「系统返回键与 Esc 同义」）。
 *
 * 顺序：最上层浮层 → 结果 → 页签 → 交还系统。两个入口都只调 {@link resolveBack}，
 * 于是「Esc 关浮层」和「返回键关浮层」不可能走出两套行为。
 */

/** 按下返回 / Esc 时的界面事实 */
export type BackState = {
  /** 相机层开着 */
  cameraOpen: boolean;
  /** 设置浮层开着 */
  settingsOpen: boolean;
  /** 形态：竖屏抽屉 / 左右分栏 */
  mode: "drawer" | "panes";
  /** 三态：选择器 / 识别中 / 结果 */
  screen: "picker" | "running" | "result";
  /** 分栏形态右栏停在哪个页签 */
  tab: "import" | "result";
};

/** 这一下返回该落到哪一档 */
export type BackAction =
  /** 关相机层 */
  | "close-camera"
  /** 关设置浮层 */
  | "close-settings"
  /** 回选择器：结果收掉，图片与选中状态一并复位 */
  | "back-to-picker"
  /** 右栏切回「导入」页签，结果留着 */
  | "switch-to-import"
  /** 前端没得可做：交还系统（Android 退出应用；Esc 什么都不做） */
  | "system";

/**
 * 算这一下返回 / Esc 该做什么。
 *
 * @param state 当前界面事实
 * @returns 该执行的动作
 */
export function resolveBack(state: BackState): BackAction {
  if (state.cameraOpen) return "close-camera";
  if (state.settingsOpen) return "close-settings";
  if (state.mode === "drawer") return state.screen === "picker" ? "system" : "back-to-picker";
  // 分栏形态没有「选择器态」可回：结果在自己的页签里，返回只需要把页签拨回「导入」
  return state.tab === "import" ? "system" : "switch-to-import";
}
