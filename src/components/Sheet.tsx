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
  safeBottom: number;
  /** 下拉超过阈值时回调，由 App 回选择器 */
  onDragClose: () => void;
  children: ReactNode;
};

/**
 * 竖屏结果抽屉：高度 2H/3，顶边落在 H/3；把手可下拉收起。
 *
 * 触摸监听挂在 document 上：Android WebView 里元素级手势收不到，这是现状实现
 * 踩过的坑。下拉只位移抽屉，底层布局不动；松手 ≤ 阈值回弹、> 阈值收起。
 *
 * @param props 高度、把手与收起回调
 */
export function Sheet(props: SheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);
  const startRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  const applyDrag = useCallback((dy: number) => {
    const el = sheetRef.current;
    if (el) el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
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
      applyDrag(0);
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
        // 收起时不留安全区，否则 0 高的盒子里那 48px 底边距会露出内容
        pb: open ? `${props.safeBottom}px` : 0,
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