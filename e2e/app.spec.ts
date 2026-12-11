import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/** 打开应用并进入演示结果页 */
async function openResult(page: Page) {
  await page.goto("/");
  await page.locator(".imp:visible").filter({ hasText: "选择文件" }).first().click();
  await expect(page.locator(".sheet-head:visible")).toContainText("14 行", { timeout: 20_000 });
}

/** 当前可见的结果视图切换按钮 */
const tab = (page: Page, name: string) => page.locator(".mini:visible button", { hasText: name }).first();

test("桌面空态列出三个入口", async ({ page }) => {
  await page.goto("/");
  const entries = page.locator(".imp:visible");
  await expect(entries).toHaveCount(3);
  await expect(entries.nth(0)).toContainText("拍照");
  await expect(entries.nth(1)).toContainText("选择文件");
  await expect(entries.nth(2)).toContainText("从剪贴板粘贴");
});

test("结果页默认是段落视图：有段落、没有行、没有分数", async ({ page }) => {
  await openResult(page);
  await expect(page.locator(".para:visible")).toHaveCount(2);
  await expect(page.locator(".lines:visible .row")).toHaveCount(0);
  await expect(page.locator(".sheet-head:visible").locator("xpath=..")).not.toContainText("%");
});

test("段内视图展示全部 14 行与分数", async ({ page }) => {
  await openResult(page);
  await tab(page, "段内").click();
  await expect(page.locator(".lines:visible .row")).toHaveCount(14);
  await expect(page.locator(".sheet-head:visible").locator("xpath=..")).toContainText("%");
});

test("行视图展示 14 行", async ({ page }) => {
  await openResult(page);
  await tab(page, "行").click();
  await expect(page.locator(".rows:visible > .row")).toHaveCount(14);
});

test("复制全部后按钮给出反馈", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openResult(page);
  const copy = page.locator(".sheet-foot:visible button").first();
  await copy.click();
  await expect(copy).toHaveText("已复制");
  await expect(copy).toHaveText("复制全部", { timeout: 4000 });
});

test("勾选某行后只复制勾选内容", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openResult(page);
  await tab(page, "行").click();
  const first = page.locator(".rows:visible > .row").first();
  const text = (await first.locator(".txt").first().innerText()).trim();
  await first.locator(".box-chk").click();
  await page.locator(".sheet-foot:visible button").first().click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.trim()).toBe(text);
});
