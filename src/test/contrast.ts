/**
 * 颜色对比度（WCAG 2.x）：验收指标的判定基础。
 *
 * 主题里给的是 `rgba(...)`，它压在底色上才是屏幕上真正看到的颜色，
 * 所以先按 alpha 合成，再按相对亮度算比值——直接拿 rgba 的 RGB 分量算会得到偏高的值。
 */

/** 解析后的颜色：0–255 三分量 + 0–1 的 alpha */
export type Rgba = { r: number; g: number; b: number; a: number };

/**
 * 把 CSS 颜色解析成分量。
 *
 * 支持 `#rgb`、`#rrggbb` 与 `rgb()/rgba()` 三种写法（主题与 computed style 只会产出这三种）。
 *
 * @param css 形如 `#242424`、`rgba(255, 255, 255, 0.72)`、`rgb(25, 118, 210)`
 * @returns 分量与 alpha
 */
export function parseColor(css: string): Rgba {
  const text = css.trim();
  const fn = text.match(/^rgba?\(([^)]+)\)$/);
  if (fn) {
    const parts = fn[1].split(",").map((piece) => Number.parseFloat(piece.trim()));
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }
  const raw = text.replace("#", "");
  const six = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(six)) throw new Error("认不出的颜色：" + css);
  return {
    r: Number.parseInt(six.slice(0, 2), 16),
    g: Number.parseInt(six.slice(2, 4), 16),
    b: Number.parseInt(six.slice(4, 6), 16),
    a: 1,
  };
}

/**
 * 把带 alpha 的前景压到不透明底色上，得到屏幕上实际呈现的颜色。
 *
 * @param fg 前景（可带 alpha）
 * @param bg 底色（应不透明）
 * @returns 不透明的合成色
 */
export function flatten(fg: Rgba, bg: Rgba): Rgba {
  return {
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  };
}

/**
 * WCAG 相对亮度（sRGB，gamma 2.4 分段线性）。
 *
 * @param color 不透明颜色
 * @returns 0–1 的相对亮度
 */
export function relativeLuminance(color: Rgba): number {
  const [r, g, b] = [color.r, color.g, color.b].map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * 两色对比度，保留两位小数（1:1 到 21:1）。
 *
 * @param fg 前景色，可带 alpha
 * @param bg 底色，可带 alpha（带 alpha 时先压到白底上）
 * @returns 对比度倍数，例如 8.69
 */
export function contrastRatio(fg: string, bg: string): number {
  const bgColor = flatten(parseColor(bg), { r: 255, g: 255, b: 255, a: 1 });
  const fgColor = flatten(parseColor(fg), bgColor);
  const high = Math.max(relativeLuminance(fgColor), relativeLuminance(bgColor));
  const low = Math.min(relativeLuminance(fgColor), relativeLuminance(bgColor));
  return Number(((high + 0.05) / (low + 0.05)).toFixed(2));
}
