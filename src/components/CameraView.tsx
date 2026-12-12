import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

/** 相机取景（设计稿 §2.11） */
export type CameraViewProps = {
  /** 拍到一帧（JPEG data URL） */
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
  /** 下安全区，底部条让位 */
  safeBottom: number;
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
    <Box data-testid="camera" sx={{ position: "fixed", inset: 0, zIndex: (theme) => theme.zIndex.modal + 3, bgcolor: "common.black", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Box component="video" ref={videoRef} playsInline muted autoPlay sx={{ width: "100%", height: "100%", objectFit: "cover" }} data-testid="camera-video" />
      {error !== "" && (
        <Typography data-testid="camera-error" variant="body2" sx={(theme) => ({ position: "absolute", left: theme.spacing(2.5), right: theme.spacing(2.5), top: "50%", transform: "translateY(-50%)", color: "common.white", bgcolor: "rgba(0,0,0,.6)", borderRadius: 1, p: 1.75 })}>
          相机打不开：{error}
        </Typography>
      )}
      <Box sx={(theme) => ({ position: "absolute", left: 0, right: 0, bottom: 0, height: theme.spacing(11), display: "flex", alignItems: "center", justifyContent: "space-between", px: 2.75, pb: `${props.safeBottom}px`, background: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.55))" })}>
        <Button data-testid="camera-close" onClick={props.onClose} sx={{ color: "common.white" }}>
          关闭
        </Button>
        <IconButton
          data-testid="camera-shutter"
          aria-label="快门"
          disabled={!ready}
          onClick={shoot}
          sx={(theme) => ({ width: theme.spacing(8), height: theme.spacing(8), border: 2, borderColor: "rgba(255,255,255,.85)", "&:hover": { bgcolor: "rgba(255,255,255,.12)" } })}
        >
          <Box sx={(theme) => ({ width: theme.spacing(6), height: theme.spacing(6), borderRadius: "50%", bgcolor: "common.white" })} />
        </IconButton>
        <Box sx={(theme) => ({ width: theme.spacing(5) })} />
      </Box>
    </Box>
  );
}
