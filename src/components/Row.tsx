import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Checkbox from "@mui/material/Checkbox";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import type { Line } from "../data";

/** 结果里的一行（设计稿 §2.8） */
export type RowProps = {
  line: Line;
  selected: boolean;
  /** 刚复制过：图标变对勾 */
  copied: boolean;
  /** 行数多时去掉补间（设计稿 §4.1） */
  instant: boolean;
  onToggle: () => void;
  onCopy: () => void;
};

/** 置信度低于这个值时单独一档（设计稿 §2.8） */
const LOW_SCORE = 0.98;

/**
 * 结果行：序号、文本、置信度、复制、勾选。
 *
 * 文本可选中（user-select: text），界面其它文字不可选；点文本不勾选，只有勾选框切换选中态。
 *
 * @param props 行数据与回调
 */
export function Row(props: RowProps) {
  const duration = props.instant ? "0ms" : "120ms";
  return (
    <Box
      data-testid="row"
      sx={{
        display: "flex",
        alignItems: "center",
        "& > *:not(:last-of-type)": { mr: 1 },
        px: 1.25,
        py: 0.5,
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: props.selected ? "action.selected" : "transparent",
        boxShadow: props.selected ? (theme) => `inset 3px 0 0 ${theme.palette.error.main}` : "none",
        transition: `background ${duration} ease-out, box-shadow ${duration} ease-out`,
      }}
    >
      <Typography variant="caption" color="text.secondary" data-testid="row-index" sx={(theme) => ({ width: theme.spacing(3), textAlign: "right", fontVariantNumeric: "tabular-nums" })}>
        {String(props.line.id).padStart(2, "0")}
      </Typography>
      <Typography data-testid="row-text" sx={{ flex: 1, minWidth: 0, whiteSpace: "normal", wordBreak: "break-word", userSelect: "text", py: 0.5 }}>
        {props.line.text}
      </Typography>
      <Typography
        variant="caption"
        data-testid="row-score"
        data-low={props.line.score < LOW_SCORE ? "true" : undefined}
        color={props.line.score < LOW_SCORE ? "error" : "text.secondary"}
        sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
      >
        {(props.line.score * 100).toFixed(1)}%
      </Typography>
      <IconButton size="small" aria-label="复制这一行" title="复制这一行" data-testid="row-copy" onClick={props.onCopy}>
        <Box sx={{ position: "relative", width: 16, height: 16 }}>
          <ContentCopyIcon fontSize="inherit" sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: props.copied ? 0 : 0.6, transition: `opacity ${duration} ease-out` }} />
          <CheckIcon fontSize="inherit" color="success" sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: props.copied ? 1 : 0, transition: `opacity ${duration} ease-out` }} />
        </Box>
      </IconButton>
      <Checkbox
        size="small"
        edge="end"
        slotProps={{ input: { "aria-label": "勾选这一行" } }}
        data-testid="row-check"
        checked={props.selected}
        onChange={props.onToggle}
      />
    </Box>
  );
}