import Modal from "@mui/material/Modal";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import type { ModelKind } from "../ipc";
import { MU } from "../lib/layout";

/** 设置浮层（设计稿 §2.10） */
export type SettingsPopoverProps = {
  open: boolean;
  /** 右侧系统栏宽度（横屏时导航条可能在这一侧）：浮层按它左移，避免被压住 */
  rightInset: number;
  model: ModelKind;
  layoutOn: boolean;
  /** 复制时去掉行与行之间的换行（用户 2026-12-13T23:56 第 4 条），默认勾上 */
  stripLineBreaks: boolean;
  /** 识别框用矢量渲染（放大后框线不变粗）；默认值由 App 决定（用户 2026-12-16T16:03：默认开） */
  vectorBoxes: boolean;
  onModel: (model: ModelKind) => void;
  onLayout: (on: boolean) => void;
  onStripLineBreaks: (on: boolean) => void;
  onVectorBoxes: (on: boolean) => void;
  onClose: () => void;
};

/**
 * 设置浮层：识别模型段控、版面识别开关、移除末尾换行符开关、矢量识别框开关。
 *
 * 打开期间底层可见但不接受点击（Modal 的遮罩负责），点遮罩 / 点「完成」/按 Esc
 * 都能关；与相机层互斥由 App 维持。
 *
 * @param props 当前设置与回调
 */
export function SettingsPopover(props: SettingsPopoverProps) {
  return (
    <Modal open={props.open} onClose={props.onClose} data-testid="settings-modal">
      <Paper
        data-testid="settings"
        role="dialog"
        aria-label="设置"
        sx={(theme) => ({ position: "absolute", top: theme.spacing(7), right: theme.spacing(1.5 + props.rightInset / MU), width: theme.spacing(36), overflow: "hidden" })}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1.75, height: (theme) => theme.spacing(5) }}>
          <Typography variant="subtitle2">设置</Typography>
          <Button size="small" data-testid="btn-settings-done" onClick={props.onClose}>
            完成
          </Button>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1.75, py: 1.375, borderTop: 1, borderColor: "divider", "& > *:not(:last-of-type)": { mr: 2 } }}>
          <Box>
            <Typography variant="body2">识别模型</Typography>
            <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
              轻量快 2—3 倍，标准更准
            </Typography>
          </Box>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={props.model}
            onChange={(_event, next: ModelKind | null) => {
              if (next) props.onModel(next);
            }}
            aria-label="识别模型"
            // 文字块先把宽度吃掉，段控曾被挤成竖排（真机/浏览器截图都复现）；这里不许它收缩、标签不许折行
            sx={{ flexShrink: 0, "& .MuiToggleButton-root": { whiteSpace: "nowrap", px: 1.25, py: 0.25 } }}
          >
            <ToggleButton value="tiny" data-testid="settings-model-tiny">
              轻量
            </ToggleButton>
            <ToggleButton value="small" data-testid="settings-model-small">
              标准
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1.75, py: 1.375, borderTop: 1, borderColor: "divider", "& > *:not(:last-of-type)": { mr: 2 } }}>
          <Box>
            <Typography variant="body2">版面识别</Typography>
            <Typography variant="caption" color="textSecondary">
              关闭后只显示行视图
            </Typography>
          </Box>
          <Switch
            slotProps={{ input: { "aria-label": "版面识别" } }}
            data-testid="settings-layout"
            checked={props.layoutOn}
            onChange={(event) => props.onLayout(event.target.checked)}
          />
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1.75, py: 1.375, borderTop: 1, borderColor: "divider", "& > *:not(:last-of-type)": { mr: 2 } }}>
          <Box>
            <Typography variant="body2">移除末尾换行符</Typography>
          </Box>
          <Switch
            slotProps={{ input: { "aria-label": "移除末尾换行符" } }}
            data-testid="settings-strip-breaks"
            checked={props.stripLineBreaks}
            onChange={(event) => props.onStripLineBreaks(event.target.checked)}
          />
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1.75, py: 1.375, borderTop: 1, borderColor: "divider", "& > *:not(:last-of-type)": { mr: 2 } }}>
          <Box>
            <Typography variant="body2">矢量识别框</Typography>
          </Box>
          <Switch
            slotProps={{ input: { "aria-label": "矢量识别框" } }}
            data-testid="settings-vector-boxes"
            checked={props.vectorBoxes}
            onChange={(event) => props.onVectorBoxes(event.target.checked)}
          />
        </Box>
      </Paper>
    </Modal>
  );
}