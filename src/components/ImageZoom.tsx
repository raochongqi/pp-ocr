import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import { ZOOM_MIN, clampView, panBy, zoomAround, type Size, type ZoomView } from "../lib/zoom";

/** 拖过这个距离（CSS px）就不再当成点击：手指抖一下不该勾选框线 */
const CLICK_SLOP = 6;
/** 滚轮的放大速率：一格（deltaY≈100）约 16%，指数映射让放大与缩小手感对称 */
const WHEEL_RATE = 0.0015;

/** 取景区当前的放大倍数；Provider 之外按 1×（适配态）算 */
const ZoomScaleContext = createContext(1);

/**
 * 读取所在 ImageZoom 的当前放大倍数（1×–4×）。
 *
 * 供需要随缩放换算法的内容使用：例如矢量识别框把描边按 1 / 倍数 反向补偿，
 * 整层被 CSS scale() 放大后屏幕上仍恒为 1 CSS px。
 *
 * @returns 当前放大倍数
 */
export function useZoomScale(): number {
  return useContext(ZoomScaleContext);
}

/** 取景区的手势缩放层（用户 2026-12-13T20:20 第 6 条） */
export type ImageZoomProps = {
  children: ReactNode;
  /** 内容（图片适配后）的宽高：未缩放时的尺寸 */
  contentW: number;
  contentH: number;
  /** 取景区宽高：平移边界的基准 */
  viewportW: number;
  viewportH: number;
};

/**
 * 把取景区内容包进一层可缩放、可平移的容器。
 *
 * 双指捏合以双指中点为锚点、滚轮以指针为锚点；放大后单指（鼠标）拖动平移。
 * 手势结束后若移动超过 {@link CLICK_SLOP}，随之合成的 click 会被吞掉——
 * 否则拖完了还会顺手勾选一条框线。
 *
 * 手势监听不用 React 的 `onWheel`/`onTouchMove`：前者在根容器上是被动监听，
 * `preventDefault()` 无效（页面会跟着滚/缩放）。
 *
 * @param props 内容尺寸、取景区尺寸与内容
 */
export function ImageZoom(props: ImageZoomProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<ZoomView>({ scale: ZOOM_MIN, x: 0, y: 0 });
  /** 双指起始时的状态：全程按起始值算，避免增量误差滚雪球 */
  const pinchRef = useRef<{ distance: number; from: ZoomView } | null>(null);
  /** 单指拖动上一次的指针位置 */
  const panRef = useRef<{ x: number; y: number } | null>(null);
  /** 鼠标拖动上一次的指针位置（桌面端；null = 没在拖） */
  const mouseRef = useRef<{ x: number; y: number } | null>(null);
  /** 本次手势累计位移（判「这是拖动还是点击」） */
  const movedRef = useRef(0);
  /** 这一轮 click 要不要吞掉 */
  const swallowRef = useRef(false);
  /** 手势回调里要读当前倍数：state 在闭包里会过期 */
  const viewRef = useRef(view);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  // 取景区尺寸变了（旋转、抽屉拖动）就把状态夹回允许范围，别让图滑出裁剪区
  useEffect(() => {
    const content: Size = { w: props.contentW, h: props.contentH };
    const viewport: Size = { w: props.viewportW, h: props.viewportH };
    setView((prev) => clampView(prev, content, viewport));
  }, [props.contentW, props.contentH, props.viewportW, props.viewportH]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const content: Size = { w: props.contentW, h: props.contentH };
    const viewport: Size = { w: props.viewportW, h: props.viewportH };
    /** 屏幕坐标 → 取景区内坐标 */
    const anchorAt = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };
    /** 两指距离；完全重合时给 1，避免除以 0 */
    const spanOf = (a: globalThis.Touch, b: globalThis.Touch) =>
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
    /**
     * 两个入口共用的平移步进：手指拖动与鼠标拖动都走这里，边界规则只有一份。
     *
     * @param dx 本次水平位移（CSS px，正 = 向右拖）
     * @param dy 本次垂直位移
     */
    const panStep = (dx: number, dy: number) => {
      movedRef.current += Math.abs(dx) + Math.abs(dy);
      setView((prev) => panBy({ view: prev, dx, dy, content, viewport }));
    };

    const onStart = (event: TouchEvent) => {
      movedRef.current = 0;
      if (event.touches.length >= 2) {
        const a = event.touches[0];
        const b = event.touches[1];
        pinchRef.current = { distance: spanOf(a, b), from: viewRef.current };
        panRef.current = null;
        movedRef.current = CLICK_SLOP + 1;
        return;
      }
      const touch = event.touches[0];
      panRef.current = touch && viewRef.current.scale > ZOOM_MIN ? { x: touch.clientX, y: touch.clientY } : null;
    };

    const onMove = (event: TouchEvent) => {
      const pinch = pinchRef.current;
      if (pinch && event.touches.length >= 2) {
        if (event.cancelable) event.preventDefault();
        const a = event.touches[0];
        const b = event.touches[1];
        const nextScale = (pinch.from.scale * spanOf(a, b)) / pinch.distance;
        const anchor = anchorAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
        setView(zoomAround({ view: pinch.from, nextScale, anchor, content, viewport }));
        return;
      }
      const last = panRef.current;
      const touch = event.touches[0];
      if (!last || !touch) return;
      if (event.cancelable) event.preventDefault();
      const dx = touch.clientX - last.x;
      const dy = touch.clientY - last.y;
      panRef.current = { x: touch.clientX, y: touch.clientY };
      panStep(dx, dy);
    };

    const onEnd = (event: TouchEvent) => {
      if (event.touches.length >= 2) return;
      pinchRef.current = null;
      if (event.touches.length > 0) return;
      panRef.current = null;
      swallowRef.current = movedRef.current > CLICK_SLOP;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.cancelable) event.preventDefault();
      const nextScale = viewRef.current.scale * Math.exp(-event.deltaY * WHEEL_RATE);
      const anchor = anchorAt(event.clientX, event.clientY);
      setView((prev) => zoomAround({ view: prev, nextScale, anchor, content, viewport }));
    };

    /** 鼠标按下：只有在放大态才开始拖，1× 时拖动无动作 */
    const onMouseDown = (event: MouseEvent) => {
      // 每一次按下都重新计位移：上一次拖动的标记不许留到这一次点击上
      movedRef.current = 0;
      if (event.button !== 0 || viewRef.current.scale <= ZOOM_MIN) return;
      // 不取消默认行为的话，拖图片会变成拖选页面文字
      if (event.cancelable) event.preventDefault();
      mouseRef.current = { x: event.clientX, y: event.clientY };
      movedRef.current = 0;
    };

    const onMouseMove = (event: MouseEvent) => {
      const last = mouseRef.current;
      if (!last) return;
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      mouseRef.current = { x: event.clientX, y: event.clientY };
      panStep(dx, dy);
    };

    /**
     * 松手（可能落在取景区外）结束拖动，并按下这次位移重算「算不算点击」。
     *
     * 无条件重算：如果只在「真的在拖」时才写，上一次拖动留下的标记会一直挂着——
     * 松手落在取景区外时浏览器不会补一次 click，标记就没人清，缩回 1× 后第一次点框线会被吞掉。
     */
    const onMouseUp = () => {
      mouseRef.current = null;
      swallowRef.current = movedRef.current > CLICK_SLOP;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    // 移动与松手挂到 document：拖到取景区外也不会断手
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
  }, [props.contentW, props.contentH, props.viewportW, props.viewportH]);

  return (
    <Box
      ref={rootRef}
      data-testid="zoom"
      onClickCapture={(event) => {
        if (!swallowRef.current) return;
        swallowRef.current = false;
        event.stopPropagation();
        event.preventDefault();
      }}
      sx={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        // 手势在取景区内自己处理：页面不许缩放，浏览器也不该接这一片
        touchAction: "none",
      }}
    >
      <Box
        data-testid="zoom-inner"
        // 状态同时写一份到 data-*：jsdom 的 CSS 解析会丢掉 translate 的第二个参数，
        // 单测与设备侧探针（CDP 读属性）都靠这三个数判「放大到几倍、移了多少」
        data-zoom-scale={view.scale}
        data-zoom-x={view.x}
        data-zoom-y={view.y}
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        // 这一层不要加 will-change: transform（或 translateZ(0) 等合成提示）：旧 WebView 69 上它会把图层
        // 锁成按 1× 光栅化的合成层，放大只拉伸旧位图而发糊；去掉后浏览器按当前倍数从原图重光栅化（现代 Chromium 本就会自行重光栅化，但这一层不需要合成提示）
        sx={{ flex: "0 0 auto" }}
      >
        <ZoomScaleContext.Provider value={view.scale}>{props.children}</ZoomScaleContext.Provider>
      </Box>
    </Box>
  );
}