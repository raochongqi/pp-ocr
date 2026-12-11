# Chrome 69 内核下 MUI v5 / v6 / v7 各要打多少补丁

> 前提（用户给定，不再论证）：目标 Android WebView = Chrome 69；React 19；用户已在别的应用里用过 MUI，可用性成立。
> 本文只回答一件事：三版默认产物里有哪些东西 Chrome 69 不认，各要几条补丁。

## 结论

- **按补丁条数：v5 最少，1 条（纯视觉）**；v6 是 2 条（都纯视觉）+ 1 条构建配置；v7 与 v6 相同，只多 1 条「开了 `nativeColor` 才出现」的条件项。
- 三版都**不需要运行时 polyfill**：产物里没有 Chrome 69 缺失的运行时 API（`ResizeObserver` 64、`IntersectionObserver` 51 都够；React 19 的 `queueMicrotask` 自带 Promise 回退），不需要 `core-js` / plugin-legacy。
- 唯一的**语法**差异：v5 的发行产物不含 ?. / ??（Chrome 69 能直接解析）；v6/v7 含 ?. 177/184 处、?? 110/115 处、??= 1 处，靠 `build.target: ['chrome69']` 降级。本仓库已有该配置，实测 Vite 8.4.2 会把 node_modules 里的 ?./?? 降成 ES5。
- 真正要人工降级的只有 4 类 CSS 选择器/值：:not(a, b)（三版都有，2 条规则）、`:where()`（v6/v7，4 条规则）、`:has()`（v6/v7，仅 CSS 变量主题）、`color-mix()`（v7，仅 `nativeColor`）。前两类丢掉的是视觉规则，不影响布局和交互；`@layer` / `@container` / flex gap 全部 opt-in，不用就不输出。
- 因此三版都不会因 Chrome 69 白屏或抛错；补丁量的差别只有「几条视觉规则」。版本选择更该看维护状态与 API，不该由这份补丁数决定。

## 证据

| # | 结论 | 等级 | 证据 |
|---|---|---|---|
| 1 | v5.18.0 的默认产物没有 ?.；?? 仅 1 处且是注释 | 实测 | node `scan-mui-tokens.mjs` extract（脚本见 .dsh-tmp/mui-webview-compat/），material-5.18.0 根 ESM 560 文件 |
| 2 | v6.5.0 含 ?. 177、?? 110、??= 1；v7.3.11 含 ?. 184、?? 115、??= 1 | 实测 | 同上，580 / 645 文件；例 @mui/material@6.5.0/AccordionSummary/AccordionSummary.js:165、@mui/material@6.5.0/Radio/Radio.js:141 |
| 3 | `build.target: ['chrome69']` 会把依赖里的 ?./?? 降成 ES5 | 实测 | .dsh-tmp/mui-webview-compat/`vite-target-test`/dist/assets/index-*.js：fakedep 的 o?.a?.b ?? 42 变成三元表达式 |
| 4 | `cssTarget: 'chrome61'` 不会降级 `:where()` / `:not(a,b)` / `:has()` / flex gap | 实测 | 同一目录 dist/assets/index-*.css，四个特性原样保留 |
| 5 | MUI 默认样式里 Chrome 69 不认识的选择器只有 `:not(a,b)`、`:where()`、`:has()`、`color-mix()` 四类 | 实测 | 扫描输出：v5 只命中 `:not(a,b)` 2 条；v6 另加 `:where()` 4 条 + `:has()` 3 条（`CssBaseline`）；v7 另加 `color-mix()` 6 处（createPalette） |
| 6 | `:not()` 接选择器列表要 Chrome 88 | 文档 | @mdn/browser-compat-data 8.1.13 css.selectors.not.selector_list → chrome 88 |
| 7 | `:where()` 88、:is() 88、`:has()` 105、`@layer` 99、`@container` 105、flex gap 84、aspect-ratio 88、inset 87、:focus-visible 86 | 文档 | 同 BCD：css.selectors.where/is/has、css.at-rules.layer/container、css.properties.gap.flex_context 等 |
| 8 | `color-mix()` / `oklch()` 要 Chrome 111 | 文档 | 同 BCD：css.types.color.color-mix、css.types.color.oklch → chrome 111 |
| 9 | `@layer` / `@container` / flex gap 在 MUI 里都是 opt-in | 实测 | @mui/system@7.3.11/esm/createStyled/createStyled.js:19-22（`theme.modularCssLayers` 才包 layer，见 :180）、.../styleFunctionSx.js:121、.../breakpoints/breakpoints.js:32（container 查询 API）；@mui/system@5.18.0/esm/Stack/createStack.js:100-114（`useFlexGap` 才输出 gap，默认 margin 实现） |
| 10 | Stack 三版默认都是 margin 实现，flex gap 只在 `useFlexGap` 时输出 | 实测 | @mui/material@5.18.0/Stack/Stack.js:71（@default false）、@mui/system@5.18.0/esm/Stack/createStack.js:100、@mui/system@7.3.11/esm/Stack/createStack.js:99 |
| 11 | v6/v7 的 `:where()` 只出现在 CardHeader、ListItemText 的默认样式里（v5 没有） | 实测 | @mui/material@6.5.0/CardHeader/CardHeader.js:67,70、@mui/material@6.5.0/ListItemText/ListItemText.js:47,50；v7 同位置；@mui/material@5.18.0/CardHeader/CardHeader.js:62-68 无该选择器 |
| 12 | v6/v7 的 `:has()` 只在 `theme.colorSchemes`（`CssVarsProvider`）存在时输出，且只写 `color-scheme` | 实测 | @mui/material@6.5.0/CssBaseline/CssBaseline.js:37（条件）、:88/:98/:105（选择器）；`color-scheme` 本身要 Chrome 81（BCD `css.properties.color-scheme`） |
| 13 | v7 的 `color-mix()` 只在 `palette.nativeColor`（或直接给 colorSpace）时生成，默认关闭 | 实测 | @mui/material@7.3.11/esm/styles/createThemeWithVars.js:142-145（if (`nativeColor`) colorSpace = `'oklch'`）、.../createPalette.js:248-250、@mui/material@7.3.11/esm/Link/getTextDecoration.js:8 |
| 14 | MUI / Emotion 11 / Popper 2 / @mui/utils 的产物里没有 Chrome 69 缺失的运行时 API | 实测 | 扫描 @mui/utils@5.17.1/6.4.9/7.3.11（102/104/112 文件）、@emotion/*@11.14.0 浏览器产物、@popperjs/core@2.11.8/lib：globalThis 仅出现在被 typeof globalThis !== 'undefined' 包住的判断里 |
| 15 | React 19 的 react-dom 不再导出 `findDOMNode`，但 MUI 五类过渡都给 RTG 传了 `nodeRef` | 实测 | react-dom@19.3.1/cjs/react-dom.production.js 的 exports 列表无 `findDOMNode`；@mui/material@5.18.0/Fade/Fade.js:110、@mui/material@7.3.11/esm/Slide/Slide.js:198 等 |
| 16 | React 19 生产产物用 `queueMicrotask`（有 Promise 回退）和 `Promise.allSettled`（仅 form action/导航路径） | 实测 | react-dom@19.3.1/cjs/react-dom-client.production.js：typeof `queueMicrotask` === "function" ? `queueMicrotask` : Promise.resolve...；`Promise.allSettled` 在 pendingNavigation 分支 |
| 17 | MUI 的 CSS 由 Emotion 运行时注入，构建期 CSS 管线（含 cssTarget）碰不到它 | 实测 | 见证据 4；MUI 组件样式来自 styled(...)（Emotion），产物不变 |
| 18 | 三版 npm 清单都声明 React 19 兼容 | 文档 | registry.npmjs.org：@mui/material@5.18.0 / @6.5.0 / @7.3.11 的 peerDependencies.react 均为 ^17.0.0 || ^18.0.0 || ^19.0.0；dist-tags 见 https://registry.npmjs.org/-/package/@mui%2fmaterial/dist-tags |

## 补丁清单

### v5.18.0 —— 1 条，纯视觉

| # | 位置 | Chrome 69 的症状 | 补丁 |
|---|---|---|---|
| 1 | Input / FilledInput 的 &:hover:not(.Mui-disabled, .Mui-error):before（2 条规则） | `:not()` 列表要 88，整条规则被丢弃 → 标准/填充输入框 hover 时下划线不变色 | 接受（不影响布局与功能）；或 `GlobalStyles` 补两条旧写法 :hover:not(.Mui-disabled):not(.Mui-error):before |

不需要：语法降级（v5 产物无 ?./??，Chrome 69 可直接解析；保留 build.target 也无害）、运行时 polyfill、:where/:has/color-mix 降级。
避免使用：Stack `useFlexGap`、`theme.modularCssLayers`（会输出 `@layer`，Chrome 99+）。

### v6.5.0 —— 2 条视觉 + 1 条构建配置 + 1 条条件项

| # | 位置 | 症状 | 补丁 |
|---|---|---|---|
| 1 | 同 v5 的 `:not()` 2 条（FilledInput/FilledInput.js:119、Input/Input.js:102） | 同上，纯视觉 | 同上 |
| 2 | CardHeader / ListItemText 的 4 条 :where(& .Mui…) | 选择器整条失效 → 内部 Typography 的 `display:block` 不生效；默认 variant 本来就是块级，视觉≈0 | 接受；或 `GlobalStyles` 补 2 条旧写法（.MuiCardHeader-content .MuiCardHeader-title{`display:block`} 等） |
| 3 | 构建 | 产物含 ?./??/??=，不降级 Chrome 69 直接解析失败（白屏） | `build.target: ['chrome69']`（已有）；dev 模式另需预打包 target，Vite 7 用 `optimizeDeps.esbuildOptions.target`（ocr1/ocr-app-android/vite.config.ts:18-23 已有）；Vite 8 已把该选项标 deprecated（未实测替代写法） |
| 4（条件） | `CssVarsProvider` + `colorSchemes` 时的 `CssBaseline` :root:not(:has(…)) | `color-scheme` 不生效 → 暗色下原生滚动条/表单控件仍是亮色 | 不用 CSS 变量主题就不存在；用的话接受或改 colorSchemeSelector 策略 |

运行时 polyfill：0。

### v7.3.11 —— 2 条视觉 + 1 条构建配置 + 2 条条件项

| # | 位置 | 症状 | 补丁 |
|---|---|---|---|
| 1 | `:not()` 2 条（esm/FilledInput/FilledInput.js:119、esm/Input/Input.js:102） | 同 v5，纯视觉 | 同上 |
| 2 | `:where()` 4 条（esm/CardHeader/CardHeader.js:65,68、esm/ListItemText/ListItemText.js:48,51） | 同 v6，纯视觉 | 同上 |
| 3 | 构建 | ?. 184 / ?? 115 / ??= 1 | 同 v6 |
| 4（条件） | `CssVarsProvider` 的 `:has()` | 同 v6 | 同 v6 |
| 5（条件） | createTheme({ `nativeColor`: true }) 生成的 `color-mix(in oklch, …)` / `oklch(from …)` | Chrome 69 丢弃这些颜色声明 → 调色板大面积掉色 | 不开 `nativeColor` 就没有；要开就得自己算回 rgb |

运行时 polyfill：0。Grid 用 CSS 变量 + calc()（Chrome 49/26 起支持），Stack 与 v5/v6 相同，不需要额外降级。

### 三版共有、不用就不出现的项

| 特性 | Chrome | 触发条件 | 说明 |
|---|---|---|---|
| flex gap | 84 | Stack `useFlexGap`，或自己写进 sx | Stack 默认 margin 实现；ImageList 的 gap 是 grid gap（57 起支持，安全） |
| `@layer` | 99 | `theme.modularCssLayers` / `enableCssLayer` | 三版都有这条路径 |
| `@container` | 105 | 用 theme.breakpoints 的 container 查询 | v6/v7 的 @mui/system 提供，默认不用 |
| CSS 变量 | 49 | `CssVarsProvider` | 69 支持，不是问题；只有 color-mix/light-dark 这类值才是问题 |
| aspect-ratio / inset / translate-rotate-scale 属性 / accent-color | 88/87/104/93 | 自己写进 sx | MUI 默认样式里一个都没用（扫描 0 命中） |

## 方案对比

| 项 | v5 5.18.0 | v6 6.5.0 | v7 7.3.11 | 证据 |
|---|---|---|---|---|
| 默认产物里 69 不认的选择器 | `:not(a,b)` ×2 | `:not(a,b)` ×2 + `:where()` ×4 | 同 v6 | 证据 5/11 |
| 条件性不兼容 | 无 | `:has()`（CSS 变量主题） | `:has()` + `color-mix()`（`nativeColor`） | 证据 12/13 |
| JS 语法降级 | 不需要 | 需要（?./??/??=） | 需要（同左） | 证据 1/2/3 |
| 运行时 polyfill | 0 | 0 | 0 | 证据 14/16 |
| 补丁条数 | **1** | 2 + 1 配置（+1 条件） | 2 + 1 配置（+2 条件） | 上表 |
| 文档声明基线 | Chrome ≥ 90 | Chrome ≥ 109 | Chrome ≥ 109 | [v5](https://v5.mui.com/material-ui/getting-started/supported-platforms/) 90 / [v6](https://v6.mui.com/material-ui/getting-started/supported-platforms/) 109 / [v7](https://v7.mui.com/material-ui/getting-started/supported-platforms/) 109 |
| Grid | 老 Grid（padding 实现）+ `Unstable_Grid2` | 老 Grid + `Grid2` | Grid = 新实现（CSS 变量 + calc）、`GridLegacy` = 老 | 包内目录与 gridGenerator.js |

## 未解决的问题

1. **没有 Chrome 69 实机/模拟器**：选择器被丢弃是 CSS 规范行为（无效选择器整条规则作废）+ BCD 版本号，标为「文档/推断」，没在真机截图验证。验证方式：Android 8/9 设备上开 DevTools 看 `document.styleSheets`，或用 BrowserStack 的旧 WebView 定向包。
2. **没有量化视觉差异**：补 1 条还是 0 条，对最终界面的影响没截图对比；若要，需真机跑同一页面。
3. **Vite 8 的 dev 预打包 target 写法未定**：`optimizeDeps.esbuildOptions` 在 8.4.2 的类型里已标 deprecated（改用 `rolldownOptions`），Vite 7（android 配置）的写法可直接用；dev 模式实际效果未在 Chrome 69 上验证。
4. **维护窗口未核实**：只查到 dist-tags（latest-v5 5.18.0 / latest-v6 6.5.0 / latest-v7 7.3.11，当前主线 9.6.0），三版各自的 EOL/安全支持政策没查。
5. **`@vitejs/plugin-legacy` / `core-js` 是否需要**：按当前产物判断不需要，但没在真机跑过一遍完整构建包。

## 过程产物

.dsh-tmp/mui-webview-compat/（不进 git）：pkgs/、extract/、`scan-mui-tokens.mjs`（扫描脚本）、`vite-target-test`/（target 实验）、README.md（复现命令）。
## 补测：v9.6.0（lead，2026-12-12）

用户定「最新 mui」，而 npm `dist-tags.latest` 是 **9.6.0**（`latest-v7` 才是 7.3.11），本文原结论只覆盖到 v7，故补测 v9.6.0。

方法：`npm pack @mui/material@9.6.0` 解开后扫 1322 个 js/mjs 文件（脚本 `.dsh-tmp/mui-scan/scan.mjs`、`scan2.mjs`，过程产物不入库）。

- 语法：`?.` 766、`??` 248、`??=` 1 —— 靠已有 `build.target: ['chrome69']` 降级（与本页证据 3 同一机制）。
- 现代运行时 API：`Object.hasOwn` / `.at()` / `structuredClone` / `replaceAll` / `findLast` / `Object.groupBy` / `globalThis` / `WeakRef` 全 0；只有 `ResizeObserver`（Chrome 64，够用）。
- CSS（Chrome 69 不认，整条丢弃）：`:where()` 38 处、`:has()` 66 处、`:not(a, b)` 8 处。
  - `:where()` 仍只在 CardHeader / ListItemText 的默认样式里（display 修正）。
  - `:has()` 集中在 CssBaseline（滚动条配色）与 NativeSelectInput（`.MuiInputBase-root:has(> &)` 的宿主内边距）；丢掉是视觉，不是交互。
  - `color-mix()` 14 处、`oklch()` 8 处：都在 `colorSpace` / `nativeColor` 打开时才生成（`createPalette.js` 的 `mixLightOrDark` 与 `createThemeNoVars.js` 的 `alpha()` 变量分支）。**前提：不用 CSS 变量主题、不开 nativeColor**，否则调色板会算成 Chrome 69 不认的颜色值。
- `@layer` / `@container` 仍是 0（opt-in）。

结论：v9.6.0 在 Chrome 69 上不白屏、不抛错；要接受的是 3 类纯视觉规则丢失，需要时用 `GlobalStyles` 补 8 条 `:not(a,b)` 旧写法。选 v9 的代价不比 v7 高一个量级，前提是避开 CSS 变量主题与 nativeColor。
