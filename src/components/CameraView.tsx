import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { MU } from "../lib/layout";

/** 相机取景（设计稿 §2.11） */
export type CameraViewProps = {
  /** 拍到一帧（JPEG data URL） */
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
  /** 四边系统栏让位（CSS px）：提示、四角标记与底部条都按它收进安全区 */
  insets: { top: number; bottom: number; left: number; right: number };
};

/**
 * 应用内相机：取景预览 + 快门。预览未就绪前快门不可用，连点只认第一帧。
 *
 * @param props 拍照与关闭回调
 */
export function CameraView(props: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const shotRef = useRef(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setReady(true);
        }
      } catch (e) {
        setError(String(e));
      }
    };
    void start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const shoot = () => {
    if (shotRef.current) return;
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    shotRef.current = true;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    props.onCapture(canvas.toDataURL("image/jpeg", 0.92));
  };

  return (
    <Box data-testid="camera" sx={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: (theme) => theme.zIndex.modal + 3, bgcolor: "common.black", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Box component="video" ref={videoRef} playsInline muted autoPlay sx={{ width: "100%", height: "100%", objectFit: "cover" }} data-testid="camera-video" />
      <Typography
        data-testid="camera-hint"
        variant="caption"
        sx={{ position: "absolute", top: `calc(2.2% + ${props.insets.top}px)`, left: props.insets.left, right: props.insets.right, textAlign: "center", color: "common.white" }}
      >
        对准纸张，框内自动取景
      </Typography>
      <Box data-testid="camera-corners" sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none" }}>
        {[
          { x: "left", y: "top" },
          { x: "right", y: "top" },
          { x: "left", y: "bottom" },
          { x: "right", y: "bottom" },
        ].map(({ x, y }) => (
          <Box
            key={x + y}
            sx={(theme) => ({
              position: "absolute",
              width: theme.spacing(2.125),
              height: theme.spacing(2.125),
              // 设计件位置：上组距边 2.25μ；下组落在取景条上沿（11μ + 2.25μ）。系统栏宽折成 μ 叠上去
              [x]: theme.spacing(2.25 + (x === "left" ? props.insets.left : props.insets.right) / MU),
              // 下组角标要压在底部取景条之上（设计件下组在 y682，紧贴条上沿）
              [y]: y === "top" ? theme.spacing(2.25 + props.insets.top / MU) : theme.spacing(13.25 + props.insets.bottom / MU),
              [x === "left" ? "borderLeft" : "borderRight"]: 1,
              [y === "top" ? "borderTop" : "borderBottom"]: 1,
              borderColor: "rgba(255,255,255,.85)",
            })}
          />
        ))}
      </Box>
      {error !== "" && (
        <Typography data-testid="camera-error" variant="body2" sx={(theme) => ({ position: "absolute", left: theme.spacing(2.5), right: theme.spacing(2.5), top: "50%", transform: "translateY(-50%)", color: "common.white", bgcolor: "rgba(0,0,0,.6)", borderRadius: 1, p: 1.75 })}>
          相机打不开：{error}
        </Typography>
      )}
      {/* 底部条：条本身通栏画到屏幕边，内容按四边 insets 让位（按钮区 11μ，左右 2.75μ 内边距） */}
      <Box
        data-testid="camera-bar"
        sx={(theme) => ({
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: `calc(${theme.spacing(11)} + ${props.insets.bottom}px)`,
          pb: `${props.insets.bottom}px`,
          pl: theme.spacing(2.75 + props.insets.left / MU),
          pr: theme.spacing(2.75 + props.insets.right / MU),
          display: "flex",
          alignItems: "center",
          background: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.55))",
        })}
      >
        <Button data-testid="camera-close" onClick={props.onClose} sx={{ color: "common.white" }}>
          关闭
        </Button>
        {/* 左右各占一份，快门才真的居中：设计件快门圆心在 360 宽的正中（x=180） */}
        <Box sx={{ flex: 1 }} />
        <IconButton
            data-testid="camera-shutter"
            aria-label="快门"
            disabled={!ready}
            onClick={shoot}
            sx={(theme) => ({ width: theme.spacing(7.75), height: theme.spacing(7.75), border: 2, borderColor: "rgba(255,255,255,.85)", "&:hover": { bgcolor: "rgba(255,255,255,.12)" } })}
          >
            <Box sx={(theme) => ({ width: theme.spacing(5.75), height: theme.spacing(5.75), borderRadius: "50%", bgcolor: "common.white" })} />
        </IconButton>
        <Box sx={{ flex: 1 }} />
      </Box>
    </Box>
  );
}
