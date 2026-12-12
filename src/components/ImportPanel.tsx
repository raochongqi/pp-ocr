import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ListItemButton from "@mui/material/ListItemButton";
import Divider from "@mui/material/Divider";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import InsertPhotoIcon from "@mui/icons-material/InsertPhoto";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";
import RefreshIcon from "@mui/icons-material/Refresh";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import type { ReactNode } from "react";

/** 取图入口 */
export type PickSource = "camera" | "album" | "clipboard";

/** 导入面板（设计稿 §2.3） */
export type ImportPanelProps = {
  /** 已有图时给「重新识别此图片」 */
  hasImage: boolean;
  /** 手机：相册；桌面：选择文件 */
  android: boolean;
  /** 识别中入口不可再触发（设计稿 §5.8） */
  disabled: boolean;
  onRerun: () => void;
  onPick: (source: PickSource) => void;
};

/** 一条入口行：整行 74 高、图标 + 两行文字 + 箭头 */
function Entry(props: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  testId: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <ListItemButton
      data-testid={props.testId}
      disabled={props.disabled}
      onClick={props.onClick}
      sx={{ height: 74, px: 2, "& > *:not(:last-of-type)": { mr: 1.75 } }}
    >
      <Box sx={{ width: 34, height: 34, border: 1, borderColor: "divider", borderRadius: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "text.secondary" }}>
        {props.icon}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body1">{props.title}</Typography>
        <Typography variant="caption" color="text.secondary">
          {props.subtitle}
        </Typography>
      </Box>
      <ChevronRightIcon fontSize="small" sx={{ color: "text.disabled" }} />
    </ListItemButton>
  );
}

/**
 * 导入面板：重新识别 / 拍照 / 选择文件或相册 / 剪贴板 + 一行提示。
 *
 * @param props 入口可用性与回调
 */
export function ImportPanel(props: ImportPanelProps) {
  return (
    <Box data-testid="import-panel" sx={{ display: "flex", flexDirection: "column", bgcolor: "background.paper", borderTop: 1, borderBottom: 1, borderColor: "divider" }}>
      {props.hasImage && (
        <>
          <Entry
            testId="import-rerun"
            icon={<RefreshIcon fontSize="small" />}
            title="重新识别此图片"
            subtitle="沿用当前图片，重跑一遍"
            disabled={props.disabled}
            onClick={props.onRerun}
          />
          <Divider />
        </>
      )}
      <Entry
        testId="import-camera"
        icon={<CameraAltIcon fontSize="small" />}
        title="拍照"
        subtitle="对准纸张，自动框选"
        disabled={props.disabled}
        onClick={() => props.onPick("camera")}
      />
      <Divider />
      <Entry
        testId="import-file"
        icon={<InsertPhotoIcon fontSize="small" />}
        title={props.android ? "从相册选择" : "选择文件"}
        subtitle="PNG · JPG · WEBP"
        disabled={props.disabled}
        onClick={() => props.onPick("album")}
      />
      <Divider />
      <Entry
        testId="import-clipboard"
        icon={<ContentPasteIcon fontSize="small" />}
        title="从剪贴板粘贴"
        subtitle="截图后直接粘进来"
        disabled={props.disabled}
        onClick={() => props.onPick("clipboard")}
      />
      <Typography variant="caption" color="text.secondary" data-testid="import-hint" sx={{ px: 2.5, py: 1.75 }}>
        默认轻量模型，识别每张约 1 秒；可在设置里切到标准模型。
      </Typography>
    </Box>
  );
}
