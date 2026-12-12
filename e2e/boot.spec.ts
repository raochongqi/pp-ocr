import { expect, test } from "@playwright/test";

/**
 * 启动冒烟：只验证「真浏览器里能起、关键入口在」。
 *
 * 功能覆盖全部在 jsdom 集成测试里（`npm test`，模拟后端 API）；
 * 真正的全路径 e2e（真 WebView / 真 Tauri 命令）是另一支任务。
 */
// 浏览器默认主题跟随系统；断言「初始是浅色」就得先固定系统偏好

test.use({ colorScheme: "light" });

test("应用能在浏览器里启动，顶栏与三个导入入口可见", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("topbar")).toBeVisible();
  await expect(page.getByText("PP-OCRv6")).toBeVisible();
  await expect(page.getByTestId("import-camera")).toBeVisible();
  await expect(page.getByTestId("import-file")).toBeVisible();
  await expect(page.getByTestId("import-clipboard")).toBeVisible();
});

test("主题按钮切换后记住选择", async ({ page }) => {
  await page.goto("/");
  const button = page.getByTestId("btn-theme");
  await expect(button).toHaveAttribute("aria-label", "切换到深色");
  await button.click();
  await expect(button).toHaveAttribute("aria-label", "切换到浅色");
  expect(await page.evaluate(() => localStorage.getItem("ppocr-theme"))).toBe("dark");
});