import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/**
 * 拖放提示：整屏半透明层，不接收指针事件（设计稿 §2.13）。
 */
export function DropHint() {
  return (
    <Box
      data-testid="drop-hint"
      sx={{
        position: "fixed",
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: (theme) => theme.zIndex.modal + 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        bgcolor: "action.hover",
      }}
    >
      <Box sx={{ border: 1, borderStyle: "dashed", borderColor: "primary.main", borderRadius: 1, px: 3, py: 1.5 }}>
        <Typography variant="body2" color="primary">
          松手放入
        </Typography>
      </Box>
    </Box>
  );
}
