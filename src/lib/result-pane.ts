/**
 * 结果区该显示什么（用户 2026-12-12T16:36「a可以」）。
 *
 * 三种「空」互不相同，别在 JSX 里散着判：
 * - 没识别过：提示一句 + 「去导入」按钮；
 * - 识别完但 0 行：给一句话说没识别到文字，**不显示「0 行 0 s」这类数字**；
 * - 有结果：正常列表。
 *
 * 竖屏抽屉收起时不渲染结果区，由抽屉自己门控，不在这里判。
 */

/** 结果区的四种呈现 */
export type ResultPaneState = "never" | "empty" | "list";

/**
 * 算结果区该给哪一态。
 *
 * @param input screen 三态与行数
 * @returns never（没识别过）/ empty（识别完 0 行）/ list（有行）
 */
export function resolveResultPane(input: { screen: "picker" | "running" | "result"; lineCount: number }): ResultPaneState {
  if (input.screen !== "result") return "never";
  return input.lineCount === 0 ? "empty" : "list";
}
