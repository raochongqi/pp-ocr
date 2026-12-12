import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

/** 页脚（设计稿 §2.15） */
export type FootProps = {
  /** 列表没有任何行时禁用，避免复制空串 */
  disabled: boolean;
  /** 刚复制过：文案变「已复制」 */
  copiedAll: boolean;
  safeBottom: number;
  onCopyAll: () => void;
};

/**
 * 页脚：整宽「复制全部」，点击后 1.5 秒内显示「已复制」。
 *
 * @param props 可用性、反馈与回调
 */
export function Foot(props: FootProps) {
  return (
    <Box
      data-testid="foot"
      sx={(theme) => ({
        flex: "0 0 auto",
        borderTop: 1,
        borderColor: "divider",
        p: 1.75,
        pb: `calc(${theme.spacing(1.75)} + ${props.safeBottom}px)`,
        bgcolor: "background.paper",
      })}
    >
      <Button fullWidth variant="contained" data-testid="btn-copy-all" disabled={props.disabled} onClick={props.onCopyAll} sx={{ minHeight: 44 }}>
        {props.copiedAll ? "已复制" : "复制全部"}
      </Button>
    </Box>
  );
}