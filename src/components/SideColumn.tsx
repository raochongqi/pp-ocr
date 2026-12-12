import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Fade from "@mui/material/Fade";

/** 右栏页签 */
export type SideTab = "import" | "result";

/** 右栏（设计稿 §2.4） */
export type SideColumnProps = {
  /** 右栏宽：clamp(40μ, 40%, 70μ) 算出来的值 */
  width: number;
  tab: SideTab;
  onTab: (tab: SideTab) => void;
  importContent: ReactNode;
  resultContent: ReactNode;
};

/**
 * 横屏 / 桌面的右栏：顶部两个页签等宽铺满，下面是该页内容。
 *
 * 切页签瞬时完成，内容 160ms 淡入（动效 A6），不做横向滑动。
 *
 * @param props 宽度、当前页签与两页内容
 */
export function SideColumn(props: SideColumnProps) {
  return (
    <Box
      data-testid="side-column"
      data-side-w={props.width}
      sx={{ width: props.width, flex: `0 0 ${props.width}px`, display: "flex", flexDirection: "column", minHeight: 0, borderLeft: 1, borderColor: "divider", bgcolor: "background.paper" }}
    >
      <Tabs value={props.tab} onChange={(_event, next: SideTab) => props.onTab(next)} variant="fullWidth" data-testid="side-tabs">
        <Tab value="import" label="导入" data-testid="tab-import" />
        <Tab value="result" label="结果" data-testid="tab-result" />
      </Tabs>
      <Fade in key={props.tab} timeout={160}>
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {props.tab === "import" ? props.importContent : props.resultContent}
        </Box>
      </Fade>
    </Box>
  );
}