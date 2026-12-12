import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";

/** 错误条（设计稿 §2.12 / 动效 A7） */
export type ErrorBarProps = {
  /** 一句话错误；空串表示收起 */
  message: string;
  onClose: () => void;
  /** 顶栏高，错误条贴在它下面 */
  topBarH: number;
};

/**
 * 顶栏正下方的通栏错误条：出现 160ms、收起 120ms，新错误直接替换旧错误。
 *
 * @param props 文案与关闭回调
 */
export function ErrorBar(props: ErrorBarProps) {
  return (
    <Collapse in={props.message !== ""} timeout={{ enter: 160, exit: 120 }} unmountOnExit>
      <Box
        data-testid="errorbar"
        sx={{
          position: "fixed",
          left: 0,
          right: 0,
          top: props.topBarH,
          height: 34,
          zIndex: (theme) => theme.zIndex.appBar + 1,
          display: "flex",
          alignItems: "center",
          bgcolor: "error.main",
          color: "error.contrastText",
        }}
      >
        <Typography variant="caption" noWrap sx={{ flex: 1, px: 2 }} data-testid="errorbar-text">
          {props.message}
        </Typography>
        {/* 设计件 v-error 里关闭是文字「关闭」、右内边距 2μ；配色仍取 MUI 原生 error.main */}
        <Button size="small" color="inherit" data-testid="btn-error-close" onClick={props.onClose} sx={{ mr: 1, minWidth: 0 }}>
          关闭
        </Button>
      </Box>
    </Collapse>
  );
}
