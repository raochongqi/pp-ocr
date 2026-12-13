import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";

/** 下拉超过这个位移就收起（设计稿 §2.9，单位 px，手势阈值不改成比例） */
export const CLOSE_THRESHOLD = 60;
/** 把手命中区 = 5μ（设计稿 §2.9） */
const HIT = 40;

/** 结果抽屉（设计稿 §2.9） */
export type SheetProps = {
  /** 抽屉高；0 表示不在结果态 */
  height: number;
  /** 是否显示把手（竖屏结果态） */
  handle: boolean;
  /** 下拉超过阈值时回调，由 App 回选择器 */
  onDragClose: () => void;
  /**
   * 拖动中上报抽屉当前高度，松手报 null。
   *
   * 抽屉自己不动尺寸（仍只位移），上层拿这个数重算取景区高，于是取景区底边跟着抽屉上沿走。
   *
   * @param height 当前高度 = 静止高度 − 本次拖动的总位移；null 表示拖动结束
   */
  onDragHeight?: (height: number | null) => void;
  children: ReactNode;
};

/**
 * 竖屏结果抽屉：高度 2H/3，顶边落在 H/3；把手可下拉收起。
 *
 * 触摸监听挂在 document 上：Android WebView 里元素级手势收不到，这是现状实现
 * 踩过的坑。下拉只位移抽屉，抽屉自己的高度不变；位移折算成当前高度报给上层，
 * 由上层让取景区长到抽屉上沿。松手 ≤ 阈值回弹、> 阈值收起，两者都走 MUI 的 220ms 补间。
 *
 * @param props 高度、把手、收起回调和拖动高度回调
 */
export function Sheet(props: SheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);
  const startRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  // 拖动过程中回调只在事件里用，用 ref 拿最新值，免得每次高度变化都重挂监听
  const heightRef = useRef(props.height);
  heightRef.current = props.height;
  const onDragHeightRef = useRef(props.onDragHeight);
  onDragHeightRef.current = props.onDragHeight;
  // 本次拖动的起点高度：位移是从起点算的总量，不能拿上一次上报的结果再减一遍
  const startHRef = useRef(0);

  /** 位移既写到抽屉上（跟手），也折算成当前高度报给上层 */
  const applyDrag = useCallback((dy: number) => {
    const el = sheetRef.current;
    if (el) el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
    onDragHeightRef.current?.(dy > 0 ? Math.max(0, startHRef.current - dy) : null);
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
      applyDrag(Math.max(0, touch.clientY - startRef.current));
    };
    const onEnd = (event: TouchEvent) => {
      if (!activeRef.current) return;
      activeRef.current = false;
      setDragging(false);
      const touch = event.changedTouches[0];
      const moved = Math.max(0, (touch ? touch.clientY : startRef.current) - startRef.current);
      // 等这一帧把补间重新打开再清位移与上报结束：同步清会撞在 transition: none 上，
      // 抽屉瞬回、取景区却按 220ms 补间，两边对不上（松手后图片会缩一下）
      requestAnimationFrame(() => {
        if (activeRef.current) return;
        const el = sheetRef.current;
        if (el) el.style.transform = "";
        onDragHeightRef.current?.(null);
      });
      if (moved > CLOSE_THRESHOLD) props.onDragClose();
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
  }, [props.handle, props.onDragClose, applyDrag]);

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