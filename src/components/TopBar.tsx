import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Box from "@mui/material/Box";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import { keyframes } from "@mui/material/styles";
import { topBarColor, topBarInk } from "../lib/system-bars";
import { MU } from "../lib/layout";

/** 状态点呼吸（动效 A1）：1200ms ease-in-out 循环 */
const breathe = keyframes`
  from, to { opacity: 0.25; }
  50% { opacity: 1; }
`;

/** 顶栏扫光（动效 A2）：2px 光条 1400ms linear 循环 */
const sweep = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
`;

/** 顶栏状态 */
export type TopBarProps = {
  /** 状态文案：加载模型中 / 识别中 / 离线 */
  status: string;
  /** 模型还在加载：状态点呼吸 */
  loading: boolean;
  /** 正在识别：底边扫光 */
  running: boolean;
  /** 当前是否深色（决定主题按钮图标） */
  dark: boolean;
  /** 顶栏内容高（48 竖屏 / 40 横屏与桌面） */
  contentH: number;
  /** 系统状态栏压住的高度：顶栏自己吸收，底色一直画到屏幕边 */
  topInset: number;
  /** 系统导航栏压住内容的宽度（横屏时可能出现在左 / 右）：顶栏内容按它让位，底色仍通栏 */
  leftInset: number;
  /** 右侧系统栏宽度，语义同上 */
  rightInset: number;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
};

/**
 * 顶栏：应用名、状态点、状态文案、设置与主题按钮，识别中加一条扫光。
 *
 * @param props 状态与回调
 */
export function TopBar(props: TopBarProps) {
  return (
    <AppBar
      position="static"
      elevation={0}
      data-testid="topbar"
      // 底色与状态栏同源：浅色 primary、深色页面底色（见 topBarColor）
      sx={(theme) => ({ flex: "0 0 auto", bgcolor: topBarColor(theme) })}
    >
      <Toolbar
        disableGutters
        data-testid="topbar-toolbar"
        sx={(theme) => ({
          // MUI 自带手机 56 / 桌面 64 / 横屏 48 三条媒体查询，普通 sx 压不住；
          // 总高 = 内容高 + 系统栏上边距（box-sizing 是 border-box，所以两个一起写进 min-height）
          minHeight: `${props.contentH + props.topInset}px !important`,
          pt: `${props.topInset}px`,
          // 左右让位：系统栏宽折成 μ 叠在原有 2.5μ 内边距上；底色不缩，只收内容
          pl: theme.spacing(2.5 + props.leftInset / MU),
          pr: theme.spacing(2.5 + props.rightInset / MU),
          "& > *:not(:last-of-type)": { mr: 1.25 },
          position: "relative",
          overflow: "hidden",
        })}
      >
        <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
          PP-OCRv6
        </Typography>
        <Box
          data-testid="topbar-dot"
          sx={(theme) => ({
            width: theme.spacing(0.75),
            height: theme.spacing(0.75),
            borderRadius: "50%",
            // 取顶栏前景色：主色在浅色下与顶栏底同色，整颗点会看不见
            bgcolor: topBarInk(theme),
            animation: props.loading ? `${breathe} 1200ms ease-in-out infinite` : "none",
          })}
        />
        {/* 顶栏是彩色底：文案跟顶栏前景色走，不取次要文字色（浅色下会变成深灰，2.94:1） */}
        <Typography variant="caption" data-testid="topbar-status">
          {props.status}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <IconButton size="small" color="inherit" aria-label="设置" data-testid="btn-settings" onClick={props.onOpenSettings}>
          <MoreHorizIcon fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          color="inherit"
          aria-label={props.dark ? "切换到浅色" : "切换到深色"}
          data-testid="btn-theme"
          onClick={props.onToggleTheme}
        >
          {props.dark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
        </IconButton>
        {props.running && (
          <Box
            data-testid="topbar-sweep"
            sx={(theme) => ({
              // 与状态点同源：取顶栏前景色，主色在浅色下扫光条同样看不见
              color: topBarInk(theme),
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 2,
              "&::after": {
                content: '""',
                position: "absolute",
                top: 0,
                width: "40%",
                height: 2,
                bgcolor: "currentColor",
                animation: `${sweep} 1400ms linear infinite`,
              },
            })}
          />
        )}
      </Toolbar>
    </AppBar>
  );
}
