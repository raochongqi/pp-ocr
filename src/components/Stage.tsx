import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import type { Line } from "../data";
import type { Region } from "../ipc";
import { ImageZoom, useZoomScale } from "./ImageZoom";

/** 空态取景框宽：min(容器宽 × 70%, 37.5μ)（设计稿 §2.2） */
const FRAME_MAX = 300;
/** 图片四周留白 */
const PAD = 16;

/** 取景区（设计稿 §2.2） */
export type StageProps = {
  /** 选择器 / 识别中 / 结果 */
  screen: "picker" | "running" | "result";
  /** 图片 data URL，空串表示还没选图 */
  image: string;
  /** 图片原始宽高 */
  imgW: number;
  imgH: number;
  /** 识别出的行（用于行框） */
  lines: Line[];
  /** 版面区域（用于区域框） */
  regions: Region[];
  /** 当前视图：行视图只画行框 */
  view: "para" | "inside" | "line";
  /** 已展开的段落顺序号 */
  expanded: Set<number>;
  /** 已勾选的行 id */
  selected: Set<number>;
  /** 识别框用矢量（SVG）渲染：屏幕线宽恒为 1 CSS px，不随放大变粗（用户 2026-12-16T15:41 第 2 条） */
  vectorBoxes: boolean;
  /** 平台是手机时换副文案 */
  android: boolean;
  onPickRegion: (region: Region) => void;
  onPickBox: (lineId: number) => void;
};

/** 空态：虚线取景框 + 十字 + 主副文案 + 四角角标 */
function EmptyState(props: { android: boolean; availableW: number }) {
  // Chrome 69 没有 CSS min() / aspect-ratio，宽度与高度都在 JS 里算好
  const frameW = Math.min(Math.max(props.availableW * 0.7, 120), FRAME_MAX);
  return (
    <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Box
        data-testid="stage-empty"
        sx={{
          // 尺寸按文字规格（用户 2026-12-12：「这个按文字稿」）：宽 min(容器宽 × 70%, 37.5μ)、高 = 宽 × 3/4。
          // 不能用 CSS min()：Chrome 69 不支持（平板 WebView 69 上整块塌成文本宽，真机截图见过）
          width: frameW,
          height: frameW * 0.75,
          border: 1,
          borderStyle: "dashed",
          borderColor: "divider",
          borderRadius: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          "& > *:not(:last-of-type)": { mb: 1.25 },
          px: 2,
        }}
      >
        <Box sx={(theme) => ({ position: "relative", width: theme.spacing(1.75), height: theme.spacing(1.75) })}>
          <Box sx={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: "1px", bgcolor: "primary.main" }} />
          <Box sx={{ position: "absolute", top: "50%", left: 0, right: 0, height: "1px", bgcolor: "primary.main" }} />
        </Box>
        <Typography variant="subtitle1">此处放置图片</Typography>
        <Typography variant="caption" color="textSecondary" sx={{ textAlign: "center" }}>
          {props.android ? "拍照或从相册选择" : "选择文件、粘贴，或拖进来"}
        </Typography>
      </Box>
    </Box>
  );
}

/** 四角角标：只是取景语汇，不接收事件；边长 1.5μ、内距 1.75μ */
function Corners() {
  const corners: Array<{ x: "left" | "right"; y: "top" | "bottom" }> = [
    { x: "left", y: "top" },
    { x: "right", y: "top" },
    { x: "left", y: "bottom" },
    { x: "right", y: "bottom" },
  ];
  return (
    <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none" }}>
      {corners.map(({ x, y }) => (
        <Box
          key={x + y}
          sx={(theme) => ({
            position: "absolute",
            width: theme.spacing(1.5),
            height: theme.spacing(1.5),
            borderColor: "primary.main",
            [x]: theme.spacing(1.75),
            [y]: theme.spacing(1.75),
            [x === "left" ? "borderLeft" : "borderRight"]: 1,
            [y === "top" ? "borderTop" : "borderBottom"]: 1,
          })}
        />
      ))}
    </Box>
  );
}

/** 识别框的绘制描述：归一化矩形 + 当前语义下解析好的颜色与命中回调（HTML 与 SVG 两种渲染共用这一份） */
type DrawnBox = {
  key: string;
  testId: "box-region" | "box-line";
  /** 归一化到图片宽高的矩形（0..1） */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 边框色（theme 解析后的真值） */
  stroke: string;
  /** 底色（theme 真值或 transparent） */
  fill: string;
  onClick: () => void;
};

/**
 * 现有渲染：绝对定位的 div + CSS 1px 边框；border 会被外层的 scale() 一起放大。
 *
 * @param props 框描述列表
 */
function HtmlBoxes(props: { boxes: DrawnBox[] }) {
  return (
    <>
      {props.boxes.map((b) => (
        <Box
          key={b.key}
          data-testid={b.testId}
          onClick={b.onClick}
          sx={{
            position: "absolute",
            left: `${b.x * 100}%`,
            top: `${b.y * 100}%`,
            width: `${b.w * 100}%`,
            height: `${b.h * 100}%`,
            pointerEvents: "auto",
            cursor: "pointer",
            // 线宽一律 1px（用户 2026-12-13T23:5x「红框改为1px，2px遮挡比较严重」）：
            // 选中态靠 error.main 与浅底分辨，不再靠加粗
            border: 1,
            borderColor: b.stroke,
            bgcolor: b.fill,
            transition: b.testId === "box-line" ? "background 120ms ease-out, border-color 120ms ease-out" : "border-color 120ms ease-out",
          }}
        />
      ))}
    </>
  );
}

/**
 * 矢量渲染：同一份框描述画成 SVG rect，整层仍随图片缩放平移。
 *
 * stroke-width 是 SVG 用户单位，外层 CSS scale() 会把它乘 scale 倍；这里反向取
 * 1 / scale，屏幕上因此恒为 1 CSS px（1×–4× 一样细）。HTML 的 border 画在盒内，
 * SVG stroke 以路径为中心：矩形按半个线宽内缩，视觉边与原来重合。
 *
 * @param props 框描述列表与未缩放图片的宽高（CSS px）
 */
function VectorBoxes(props: { boxes: DrawnBox[]; width: number; height: number }) {
  const scale = useZoomScale();
  const strokeW = 1 / scale;
  const half = strokeW / 2;
  return (
    <svg
      data-testid="vector-boxes"
      width={props.width}
      height={props.height}
      viewBox={`0 0 ${props.width} ${props.height}`}
      style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}
    >
      {props.boxes.map((b) => (
        <rect
          key={b.key}
          data-testid={b.testId}
          x={b.x * props.width + half}
          y={b.y * props.height + half}
          width={Math.max(0, b.w * props.width - strokeW)}
          height={Math.max(0, b.h * props.height - strokeW)}
          stroke={b.stroke}
          strokeWidth={strokeW}
          fill={b.fill}
          onClick={b.onClick}
          style={{
            pointerEvents: "all",
            cursor: "pointer",
            transition: b.testId === "box-line" ? "stroke 120ms ease-out, fill 120ms ease-out" : "stroke 120ms ease-out",
          }}
        />
      ))}
    </svg>
  );
}

/**
 * 取景区：空态、图片等比适配、检测框。
 *
 * 缩放比 = min(可用宽 / 图宽, 可用高 / 图高, 1)，只缩不放；框线与图片同一个
 * 坐标系，不随窗口缩放错位。开启 vectorBoxes 时框改画为 SVG rect，线宽按
 * 1 / 当前倍数补偿，放大到 4× 屏幕上仍是 1 CSS px；关闭时保持 HTML 的 1px 边框。
 *
 * @param props 图片、框线数据、渲染方式与勾选回调
 */
export function Stage(props: StageProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const theme = useTheme();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [props.screen, props.image]);

  if (props.screen === "picker" && !props.image) {
    return (
      <Box ref={wrapRef} data-testid="stage" sx={{ position: "relative", flex: 1, minHeight: 0, bgcolor: "background.default", overflow: "hidden" }}>
        <Corners />
        <EmptyState android={props.android} availableW={box.w || window.innerWidth} />
      </Box>
    );
  }

  // jsdom 里量不到容器尺寸时退回图片原始尺寸，保证框线与断言可用
  const cw = box.w || props.imgW || 1;
  const ch = box.h || props.imgH || 1;
  const iw = props.imgW || 1;
  const ih = props.imgH || 1;
  const scale = Math.min(Math.max(cw - PAD * 2, 40) / iw, Math.max(ch - PAD * 2, 40) / ih, 1);
  const w = Math.round(iw * scale);
  const h = Math.round(ih * scale);
  const showsRegions = props.regions.length > 0 && props.view !== "line";
  // 「段内」要同时看到块框与行框；没有版面区域时（无论哪个视图）只剩行框可画
  const showsLines = props.regions.length === 0 || props.view === "line" || props.view === "inside";

  // 区域框在前、行框在后：两者重叠时行框在上，命中顺序与改造前的 DOM 顺序一致
  const boxes: DrawnBox[] = [];
  if (showsRegions) {
    for (const r of props.regions) {
      const all = r.lines.length > 0 && r.lines.every((i) => props.lines[i] && props.selected.has(props.lines[i].id));
      // 块框只表达「这段在哪」「整段是否全选」和「这段已展开」；有行被选中时它不动（已批样张 A）
      const hot = props.expanded.has(r.order);
      boxes.push({
        key: "r" + r.order,
        testId: "box-region",
        x: r.x,
        y: r.y,
        w: r.w,
        h: r.h,
        stroke: all ? theme.palette.error.main : hot ? theme.palette.primary.main : theme.palette.primary.light,
        // 展开态的浅底是既有语义（样张只覆盖段内，没画这一档），全选态按样张不填底
        fill: hot ? theme.palette.action.selected : "transparent",
        onClick: () => props.onPickRegion(r),
      });
    }
  }
  if (showsLines) {
    for (const l of props.lines) {
      if (!l.box) continue;
      const on = props.selected.has(l.id);
      boxes.push({
        key: String(l.id),
        testId: "box-line",
        x: l.box.x,
        y: l.box.y,
        w: l.box.w,
        h: l.box.h,
        stroke: on ? theme.palette.error.main : theme.palette.primary.light,
        fill: on ? theme.palette.action.selected : "transparent",
        onClick: () => props.onPickBox(l.id),
      });
    }
  }

  return (
    <Box ref={wrapRef} data-testid="stage" sx={{ position: "relative", flex: 1, minHeight: 0, bgcolor: "background.default", overflow: "hidden" }}>
      <Corners />
      {/* 图片与框线一起缩放、一起平移（同一个坐标系）；key 用屏幕态，换图/重跑后自动回到 1× */}
      <ImageZoom key={props.screen} contentW={w} contentH={h} viewportW={cw} viewportH={ch}>
        <Box data-testid="stage-image" sx={{ position: "relative", width: w, height: h, boxShadow: 3 }}>
          {props.image ? (
            <Box component="img" src={props.image} alt="" sx={{ display: "block", width: w, height: h, objectFit: "contain" }} />
          ) : (
            <Box sx={{ width: w, height: h, bgcolor: "background.paper" }} />
          )}
          {props.screen === "result" && (
            <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none" }}>
              {props.vectorBoxes ? <VectorBoxes boxes={boxes} width={w} height={h} /> : <HtmlBoxes boxes={boxes} />}
            </Box>
          )}
        </Box>
      </ImageZoom>
    </Box>
  );
}
