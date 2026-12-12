import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Checkbox from "@mui/material/Checkbox";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import type { ViewMode } from "../lib/result";

/** 结果头部（设计稿 §2.5） */
export type ResultHeadProps = {
  lineCount: number;
  regionCount: number;
  /** 本次耗时（秒） */
  seconds: number;
  view: ViewMode;
  /** 有版面区域才显示三视图段控 */
  showViews: boolean;
  allSelected: boolean;
  /** 横屏 / 桌面显示「换一张」 */
  showSwap: boolean;
  onView: (view: ViewMode) => void;
  onToggleAll: () => void;
  onSwap: () => void;
};

/**
 * 结果头部：换一张、段数与行数、耗时、视图段控、全选。
 *
 * 一行放不下时按内容自然折行，不按固定栏宽强行折。
 *
 * @param props 结果统计与回调
 */
export function ResultHead(props: ResultHeadProps) {
  return (
    <Box
      data-testid="result-head"
      sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, px: 1.75, py: 0.75, rowGap: 0.5 }}
    >
      {props.showSwap && (
        <Button size="small" variant="outlined" data-testid="btn-swap" onClick={props.onSwap}>
          换一张
        </Button>
      )}
      <Typography variant="h6" component="span" data-testid="result-count">
        {props.showViews ? `${props.regionCount} 段 · ${props.lineCount} 行` : `${props.lineCount} 行`}
      </Typography>
      <Box sx={{ height: 12, borderLeft: 1, borderColor: "divider" }} />
      <Typography variant="caption" color="text.secondary" data-testid="result-seconds" sx={{ fontVariantNumeric: "tabular-nums" }}>
        {props.seconds} s
      </Typography>
      <Box sx={{ flex: 1 }} />
      {props.showViews && (
        <ToggleButtonGroup
          size="small"
          exclusive
          value={props.view}
          data-testid="view-switch"
          onChange={(_event, next: ViewMode | null) => {
            if (next) props.onView(next);
          }}
        >
          <ToggleButton value="para" data-testid="view-para">
            段落
          </ToggleButton>
          <ToggleButton value="inside" data-testid="view-inside">
            段内
          </ToggleButton>
          <ToggleButton value="line" data-testid="view-line">
            行
          </ToggleButton>
        </ToggleButtonGroup>
      )}
      <Box sx={{ display: "flex", alignItems: "center" }}>
        <Checkbox
          size="small"
          slotProps={{ input: { "aria-label": "全选" } }}
          data-testid="btn-select-all"
          checked={props.allSelected}
          onChange={props.onToggleAll}
        />
        <Typography variant="caption" color="text.secondary">
          全选
        </Typography>
      </Box>
    </Box>
  );
}