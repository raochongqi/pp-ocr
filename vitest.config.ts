import { defineConfig } from "vitest/config";

/**
 * 单测配置：组件与页面行为跑在 jsdom 里，纯函数测试也在同一环境（差别可忽略）。
 *
 * `isolate: false` 让同一个 worker 复用一份 jsdom，而不是每个测试文件新建一次——
 * 34 个文件建 34 次环境，实测占掉约 45% 的运行时间。代价是跨文件状态（localStorage、
 * 定时器、MUI 主题）会残留，所以每个用例必须自己清理，跑全绿才算数。
 *
 * 覆盖率门槛是验收指标之一（§1.7 第 2 条），阈值改动要同步任务文档。
 */
export default defineConfig({
  test: {
    environment: "jsdom",
    pool: "threads",
    isolate: false,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    setupFiles: ["src/test/setup.ts"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: ["src/**/*.test.ts", "src/**/*.test.tsx", "src/test/**", "src/main.tsx", "src/vite-env.d.ts"],
      thresholds: { lines: 85, statements: 85, functions: 80, branches: 80 },
    },
  },
});
