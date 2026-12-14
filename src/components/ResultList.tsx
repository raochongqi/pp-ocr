import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { Line } from "../data";
import type { Region } from "../ipc";
import { groupByRegion, type ViewMode } from "../lib/result";
import { ParagraphBlock } from "./ParagraphBlock";
import { Row } from "./Row";

/** 行数超过这个值时列表动画降级（设计稿 §4.1） */
export const ANIMATION_LIMIT = 200;

/** 结果列表（设计稿 §2.6） */
export type ResultListProps = {
  view: ViewMode;
  lines: Line[];
  regions: Region[];
  selected: Set<number>;
  copied: number;
  expanded: Set<number>;
  onToggle: (lineId: number) => void;
  /** 整段切换：段落勾选框一次交出一段的行 id */
  onToggleGroup: (lineIds: number[]) => void;
  onCopy: (lineId: number) => void;
  onToggleExpand: (order: number) => void;
};

/**
 * 结果列表：段落 / 段内 / 行三种视图互斥，列表独立滚动、不出现横向滚动。
 *
 * 没有版面区域（或版面关闭）时只剩行视图；0 行时给一句话空态。
 *
 * @param props 结果数据与勾选 / 复制回调
 */
export function ResultList(props: ResultListProps) {
  const instant = props.lines.length > ANIMATION_LIMIT;
  const hasRegions = props.regions.length > 0;
  const paraView = hasRegions && props.view !== "line";
  const groups = paraView ? groupByRegion(props.regions, props.lines) : [];

  if (props.lines.length === 0) {
    return (
      <Box data-testid="result-list" sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Typography variant="body2" color="textSecondary" data-testid="result-empty">
          没有识别到文字
        </Typography>
      </Box>
    );
  }

  return (
    <Box data-testid="result-list" sx={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
      {paraView
        ? groups.map((group) => (
            <ParagraphBlock
              key={group.region.order}
              region={group.region}
              lines={group.lines}
              mode={props.view === "inside" ? "inside" : "para"}
              expanded={props.expanded.has(group.region.order)}
              selected={props.selected}
              copied={props.copied}
              instant={instant}
              onToggleExpand={() => props.onToggleExpand(group.region.order)}
              onToggle={props.onToggle}
              onToggleGroup={props.onToggleGroup}
              onCopy={props.onCopy}
            />
          ))
        : props.lines.map((line) => (
            <Row
              key={line.id}
              line={line}
              selected={props.selected.has(line.id)}
              copied={props.copied === line.id}
              instant={instant}
              onToggle={() => props.onToggle(line.id)}
              onCopy={() => props.onCopy(line.id)}
            />
          ))}
    </Box>
  );
}