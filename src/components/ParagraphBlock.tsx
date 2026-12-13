import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Checkbox from "@mui/material/Checkbox";
import type { Line } from "../data";
import type { Region } from "../ipc";
import { paragraphText, regionLabel } from "../lib/result";
import { Row } from "./Row";

/** 段落块（设计稿 §2.7） */
export type ParagraphBlockProps = {
  region: Region;
  lines: Line[];
  /** 段落视图只显示整段文字；段内视图显示逐行 */
  mode: "para" | "inside";
  expanded: boolean;
  selected: Set<number>;
  copied: number;
  instant: boolean;
  onToggleExpand: () => void;
  onToggle: (lineId: number) => void;
  /** 整段一次切换：已全选 ⇒ 全部取消，否则全部选中（用户 2026-12-13T23:56 第 2 条） */
  onToggleGroup: (lineIds: number[]) => void;
  onCopy: (lineId: number) => void;
};

/** 收起态最多两行（line-height 1.72 × 2） */
const CLAMPED_HEIGHT = "3.44em";

/**
 * 一个版面段落在结果区的呈现。
 *
 * 收起态最多两行，是否出现「展开」按渲染高度判定（不是字数），窗口宽度变化后重判；
 * 展开 / 收起是 160ms 的高度过渡（动效 A11）。勾选框按整段切换：部分选中时点一下是全选，
 * 不是把每行各自取反。
 *
 * @param props 段落、行与勾选 / 复制回调
 */
export function ParagraphBlock(props: ParagraphBlockProps) {
  const textRef = useRef<HTMLDivElement | null>(null);
  const [overflow, setOverflow] = useState(false);
  const text = paragraphText(props.lines);
  const groupOn = props.lines.length > 0 && props.lines.every((line) => props.selected.has(line.id));
  const canExpand = props.mode === "para" && (overflow || props.expanded);

  useEffect(() => {
    if (props.mode !== "para" || props.expanded) return;
    const el = textRef.current;
    if (!el) return;
    const check = () => setOverflow(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [props.mode, props.expanded, text]);

  return (
    <Box data-testid="para-block" sx={{ borderBottom: 1, borderColor: "divider", px: 1.75, py: 1 }}>
      <Box
        data-testid="para-head"
        onClick={canExpand ? props.onToggleExpand : undefined}
        sx={{ display: "flex", alignItems: "center", cursor: canExpand ? "pointer" : "default", "& > *:not(:last-of-type)": { mr: 1 } }}
      >
        <Box sx={{ border: 1, borderColor: props.region.class === "doc_title" ? "error.light" : "primary.light", borderRadius: 1, px: 0.625 }}>
          <Typography variant="caption" color={props.region.class === "doc_title" ? "error" : "primary"}>
            {regionLabel(props.region.class)}
          </Typography>
        </Box>
        <Typography variant="caption" color="textSecondary">
          {props.lines.length} 行
        </Typography>
        <Box sx={{ flex: 1 }} />
        {canExpand && (
          <Typography variant="caption" color="textSecondary" data-testid="para-expand">
            {props.expanded ? "收起" : "展开"}
          </Typography>
        )}
        <Checkbox
          size="small"
          slotProps={{ input: { "aria-label": "勾选这一段" } }}
          data-testid="para-check"
          checked={groupOn}
          onChange={() => props.onToggleGroup(props.lines.map((line) => line.id))}
          onClick={(event) => event.stopPropagation()}
        />
      </Box>
      {props.mode === "para" ? (
        <Box
          ref={textRef}
          data-testid="para-text"
          onClick={canExpand ? props.onToggleExpand : undefined}
          sx={{
            mt: 0.625,
            userSelect: "text",
            lineHeight: 1.72,
            // 展开后按行数给一个够用的高度上限；overflow 放开，长段落也不会被裁掉
            maxHeight: props.expanded ? `${Math.max(4, props.lines.length * 4)}em` : CLAMPED_HEIGHT,
            overflow: props.expanded ? "visible" : "hidden",
            transition: "max-height 160ms ease-out",
            cursor: canExpand ? "pointer" : "default",
          }}
        >
          {text}
        </Box>
      ) : (
        <Box sx={{ mt: 0.625 }}>
          {props.lines.map((line) => (
            <Row
              key={line.id}
              line={line}
              selected={props.selected.has(line.id)}
              copied={props.copied === line.id}
              instant={props.instant}
              onToggle={() => props.onToggle(line.id)}
              onCopy={() => props.onCopy(line.id)}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}