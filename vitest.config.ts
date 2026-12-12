import { defineConfig } from "vitest/config";

/**
 * 单测配置：组件与页面行为跑在 jsdom 里，纯函数测试也在同一环境（差别可忽略）。
 *
 * 覆盖率门槛是验收指标之一（§1.7 第 2 条），阈值改动要同步任务文档。
 */
export default defineConfig({
  test: {
    environment: "jsdom",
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
