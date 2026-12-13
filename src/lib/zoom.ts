/**
 * 取景区缩放的数值规则（用户 2026-12-13T20:20 第 6 条）。
 *
 * 图片先按设计稿适配（§2.2：缩放比 = min(可用宽/图宽, 可用高/图高, 1)，不放大），
 * 用户缩放是叠在适配结果上的第二层。所以这里的「倍数 1×」= 适配后的尺寸，不是图片原始像素。
 *
 * 平移量 (`x` / `y`) 是**屏幕像素**，含义是「图片中心相对取景区中心的位移」：
 * 正 x = 图片向右移。边界规则只有一条：图比取景区大的那一半才可以移动，
 * 因此 1×（或某一边放大后仍比取景区窄）时该方向恒为 0，图不会拖出留白。
 */

/** 缩放状态：倍数 + 平移（屏幕像素，见文件头） */
export type ZoomView = { scale: number; x: number; y: number };

/** 尺寸（宽高，CSS px） */
export type Size = { w: number; h: number };

/** 取景区内的一个点（相对取景区左上角，CSS px） */
export type Point = { x: number; y: number };

/** 最小倍数：1× 就是适配尺寸，再小等于让图浮在取景区里 */
export const ZOOM_MIN = 1;
/** 最大倍数：4× 已能看清框线与字缘，再放大会糊成一片 */
export const ZOOM_MAX = 4;

/**
 * 把倍数夹进 [1, 4]。
 *
 * @param scale 候选倍数
 * @returns 夹紧后的倍数
 */
export function clampScale(scale: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
}

/**
 * 把状态夹回允许范围：倍数夹进 [1, 4]，平移夹进「图边不出取景区」的那半幅。
 *
 * 1× 一律回到居中（x = y = 0），因为适配后的图不会比取景区大。
 *
 * @param view 候选状态
 * @param content 图片适配后的尺寸（未缩放的 w / h）
 * @param viewport 取景区尺寸
 * @returns 夹紧后的状态
 */
export function clampView(view: ZoomView, content: Size, viewport: Size): ZoomView {
  const scale = clampScale(view.scale);
  if (scale <= ZOOM_MIN) return { scale: ZOOM_MIN, x: 0, y: 0 };
  const halfX = Math.max(0, (content.w * scale - viewport.w) / 2);
  const halfY = Math.max(0, (content.h * scale - viewport.h) / 2);
  return {
    scale,
    x: Math.min(halfX, Math.max(-halfX, view.x)),
    y: Math.min(halfY, Math.max(-halfY, view.y)),
  };
}

/**
 * 以取景区里的某一点为锚点缩放：锚点下的那一点在缩放前后停在原处。
 *
 * 双指捏合传双指中点、滚轮传指针位置，于是「手指按住哪里就从哪里放大」。
 *
 * @param input 当前状态、目标倍数、锚点、内容与取景区尺寸
 * @returns 夹紧后的新状态
 *
 * @example
 * const next = zoomAround({ view, nextScale: 2, anchor: mid, content, viewport });
 */
export function zoomAround(input: {
  view: ZoomView;
  nextScale: number;
  anchor: Point;
  content: Size;
  viewport: Size;
}): ZoomView {
  const scale = clampScale(input.nextScale);
  const from = clampScale(input.view.scale);
  const ratio = scale / from;
  // 图片中心的屏幕坐标；锚点相对它的偏移按比例放大，锚点自己因此不动
  const centerX = input.viewport.w / 2 + input.view.x;
  const centerY = input.viewport.h / 2 + input.view.y;
  return clampView(
    {
      scale,
      x: input.anchor.x - (input.anchor.x - centerX) * ratio - input.viewport.w / 2,
      y: input.anchor.y - (input.anchor.y - centerY) * ratio - input.viewport.h / 2,
    },
    input.content,
    input.viewport,
  );
}

/**
 * 平移一次（单指拖动 / 鼠标按住拖动）。
 *
 * @param input 当前状态、本次位移、内容与取景区尺寸
 * @returns 夹紧后的新状态
 */
export function panBy(input: { view: ZoomView; dx: number; dy: number; content: Size; viewport: Size }): ZoomView {
  return clampView(
    { scale: clampScale(input.view.scale), x: input.view.x + input.dx, y: input.view.y + input.dy },
    input.content,
    input.viewport,
  );
}