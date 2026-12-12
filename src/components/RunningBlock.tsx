import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";

/** 识别中块（设计稿 §2.14 / 动效 A3） */
export type RunningBlockProps = {
  onCancel: () => void;
  /** 下安全区，按钮让位 */
};

/**
 * 识别中：标题、预计时长、不确定态进度条、取消按钮；不做真实百分比。
 *
 * @param props 取消回调与安全区
 */
export function RunningBlock(props: RunningBlockProps) {
  return (
    <Box
      data-testid="running-block"
      // 外层容器不一定有高度（抽屉 / 分栏都可能是 auto），用 100% 让它吃掉给定高度，按钮才会贴底
      sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, height: "100%" }}
    >
      <Box sx={{ display: "flex", alignItems: "baseline", px: 2.5, pt: 2, "& > *:not(:last-of-type)": { mr: 1 } }}>
        <Typography variant="h6" component="span" data-testid="running-title">
          识别中
        </Typography>
        <Typography variant="caption" color="text.secondary">
          预计 1—2 秒
        </Typography>
      </Box>
      <Box sx={{ px: 2.5, pt: 1 }}>
        <LinearProgress data-testid="running-progress" />
      </Box>
      <Box sx={{ flex: 1 }} />
      <Box sx={{ p: 1.75 }}>
        <Button fullWidth variant="outlined" data-testid="btn-cancel" onClick={props.onCancel}>
          取消识别
        </Button>
      </Box>
    </Box>
  );
}
