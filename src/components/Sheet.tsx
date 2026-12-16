import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";

/** 把手命中区 = 5μ（设计稿 §2.9） */
const HIT = 40;

/**
 * 本次拖动的实时抽屉高：起点高 − 位移，上下夹在 0..maxHeight。
 *
 * @param startH 本次拖动起点档位高
 * @param dy 从按下算起的位移（向下为正）
 * @param maxH 向上拖动上限
 * @returns 实时抽屉高（0 = 拖到了屏幕底部）
 */
function liveHeightAt(startH: number, dy: number, maxH: number): number {
  return Math.min(Math.max(startH - dy, 0), maxH);
}

/** 结果抽屉（设计稿 §2.9；停靠档位见用户 2026-12-16T13:4x 批准的 9 条验收） */
export type SheetProps = {
  /** 本次渲染的抽屉高：结果态静止 = 档位静止高，向上拖动中 = max(档位静止高, 实时高)；0 表示不在结果态 */
  height: number;
  /** 向上拖动上限（2/3 档的高）；向上拖不会高过它 */
  maxHeight: number;
  /** 是否显示把手（竖屏结果态） */
  handle: boolean;
  /**
   * 松手时上报实时抽屉高（已夹在 0..maxHeight）。
   *
   * 落点由上层决定：低于关闭阈值就回选择器，否则在低、高两档里取最近的一档。
   *
   * @param liveHeight 松手时的实时抽屉高；0 表示拖到了屏幕底部
   */
  onDragRelease: (liveHeight: number) => void;
  /**
   * 拖动中上报抽屉当前高度，松手报 null。
   *
   * 上层拿这个数重算取景区高（取景区底边跟着抽屉上沿走），并在结果态把它当成渲染高：
   * 向上抬时 height 从档位静止高长到实时高（底边仍在底部），向下拖时只位移不改高度。
   *
   * @param height 当前高度 = 起点档位高 − 本次拖动的总位移（夹在 0..maxHeight）；null 表示拖动结束
   */
  onDragHeight?: (height: number | null) => void;
  children: ReactNode;
};

/**
 * 竖屏结果抽屉：当前档位静止高（2/3 档或下档），把手可上下拖动。
 *
 * 触摸监听挂在 document 上：Android WebView 里元素级手势收不到，这是现状实现
 * 踩过的坑。向下拖时只把抽屉往下位移（高度不变）；向上抬时不做位移，由上层把 height
 * 传成实时高，抽屉从底部长高——底边始终贴住应用底部，不会把下面的导入面板露出来。
 * 位移折算成当前高度报给上层，由上层让取景区跟着抽屉上沿走。松手把实时高交给上层，
 * 由上层按关闭阈值与档位吸附决定落点；位移在下一帧清掉、走现有 220ms 补间。
 *
 * @param props 当前渲染高、拖动上限、把手、松手回调和拖动高度回调
 */
export function Sheet(props: SheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);
  const startRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  // 拖动过程中回调只在事件里用，用 ref 拿最新值，免得每次高度变化都重挂监听
  const heightRef = useRef(props.height);
  heightRef.current = props.height;
  const maxHRef = useRef(props.maxHeight);
  maxHRef.current = props.maxHeight;
  const onDragHeightRef = useRef(props.onDragHeight);
  onDragHeightRef.current = props.onDragHeight;
  const onDragReleaseRef = useRef(props.onDragRelease);
  onDragReleaseRef.current = props.onDragRelease;
  // 本次拖动的起点高度：位移是从起点算的总量，不能拿上一次上报的结果再减一遍
  const startHRef = useRef(0);

  /**
   * 位移既写到抽屉上（跟手），也折算成当前高度报给上层；上下都夹在 0..maxHeight。
   *
   * 位移只向下（offset ≥ 0）：向上抬时位移为 0，底边固定在底部，由上层用实时高把高度长高，
   * 所以底边不会离开应用底部、把下面的导入面板露出来。
   */
  const applyDrag = useCallback((dy: number) => {
    const liveH = liveHeightAt(startHRef.current, dy, maxHRef.current);
    const offset = Math.max(0, startHRef.current - liveH);
    const el = sheetRef.current;
    if (el) el.style.transform = offset === 0 ? "" : `translateY(${offset}px)`;
    onDragHeightRef.current?.(liveH);
  }, []);

  useEffect(() => {
    if (!props.handle) return;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      const top = sheetRef.current?.getBoundingClientRect().top ?? 0;
      if (touch.clientY >= top - 10 && touch.clientY <= top + HIT) {
        activeRef.current = true;
        startRef.current = touch.clientY;
        startHRef.current = heightRef.current;
        setDragging(true);
      }
    };
    const onMove = (event: TouchEvent) => {
      if (!activeRef.current) return;
      const touch = event.touches[0];
      if (!touch) return;
      if (event.cancelable) event.preventDefault();
      applyDrag(touch.clientY - startRef.current);
    };
    const onEnd = (event: TouchEvent) => {
      if (!activeRef.current) return;
      activeRef.current = false;
      setDragging(false);
      const touch = event.changedTouches[0];
      const moved = (touch ? touch.clientY : startRef.current) - startRef.current;
      const liveH = liveHeightAt(startHRef.current, moved, maxHRef.current);
      // 等这一帧把补间重新打开再清位移与上报结束：同步清会撞在 transition: none 上，
      // 抽屉瞬回、取景区却按 220ms 补间，两边对不上（松手后图片会缩一下）
      requestAnimationFrame(() => {
        if (activeRef.current) return;
        const el = sheetRef.current;
        if (el) el.style.transform = "";
        onDragHeightRef.current?.(null);
      });
      onDragReleaseRef.current(liveH);
    };
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, [props.handle, applyDrag]);

  // 拖动中被 Esc / 返回打断时收不到 touchend：退出结果态时把位移清掉，
  // 否则下次打开抽屉还是偏的（实测复现：卡在 +120px）
  useEffect(() => {
    if (props.handle) return;
    const el = sheetRef.current;
    if (el) el.style.transform = "";
  }, [props.handle]);

  const open = props.height > 0;

  return (
    <Box
      ref={sheetRef}
      data-testid="sheet"
      data-sheet-h={Math.round(props.height)}
      sx={(theme) => ({
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        // 取景区会拖长到抽屉上沿并压在导入面板之上，抽屉得再压一层（顶边阴影才不被盖住）
        zIndex: 2,
        height: props.height,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        bgcolor: "background.paper",
        boxShadow: props.height > 0 ? 8 : 0,
        // 圆角由主题决定（设计稿 §2.9：圆角 / 阴影交给 MUI），不写死
        borderTopLeftRadius: Number(theme.shape.borderRadius) * 3,
        borderTopRightRadius: Number(theme.shape.borderRadius) * 3,
        willChange: "transform",
        transition: dragging ? "none" : "height 220ms ease-out, transform 220ms ease-out",
      })}
    >
      {open && props.handle && (
        <Box
          data-testid="sheet-handle"
          sx={{ height: 26, flex: "0 0 auto", display: "flex", justifyContent: "center", alignItems: "flex-start", cursor: "grab", touchAction: "none", userSelect: "none" }}
        >
          <Box sx={{ width: 34, height: 3, borderRadius: 2, bgcolor: "divider", mt: 1 }} />
        </Box>
      )}
      {open && props.children}
    </Box>
  );
}