//! 识别引擎：常驻一个 OcrLite，串行处理请求。

use std::sync::Mutex;

use ppocr_rs::{OcrLite, OcrOptions};
use serde::Serialize;

use crate::models::{self, ModelKind};

/// 一行识别结果。
#[derive(Serialize, Clone)]
pub struct Line {
    /// 阅读顺序序号，从 1 开始
    pub index: usize,
    pub text: String,
    /// 置信度 0..1
    pub score: f32,
    /// 归一化包围盒（相对图片宽高）
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

/// 一次识别的完整结果。
#[derive(Serialize)]
pub struct OcrResult {
    pub lines: Vec<Line>,
    pub elapsed_ms: u64,
    pub width: u32,
    pub height: u32,
}

struct Engine {
    kind: ModelKind,
    inner: OcrLite,
}

/// 全局引擎，切换模型时重建。
pub struct OcrState {
    engine: Mutex<Option<Engine>>,
    ready: std::sync::atomic::AtomicBool,
}

impl Default for OcrState {
    fn default() -> Self {
        Self {
            engine: Mutex::new(None),
            ready: std::sync::atomic::AtomicBool::new(false),
        }
    }
}

/**
 * 建一个识别引擎。
 *
 * @param kind 模型档位
 * @param app_data 应用数据目录，模型缺失时会先落盘内置的轻量模型
 * @returns 可用的引擎
 */
fn load_engine(kind: ModelKind, app_data: Option<&std::path::Path>) -> Result<Engine, String> {
    let mut ocr = OcrLite::new();
    if let Some(dir) = app_data {
        let _ = models::ensure_bundled(dir, kind);
    }
    let files = models::locate(kind, app_data)?;
    ocr.init_models_no_angle(
        files.det.to_string_lossy().as_ref(),
        files.rec.to_string_lossy().as_ref(),
        files.dict.to_string_lossy().as_ref(),
        4,
    )
    .map_err(|e| e.to_string())?;
    Ok(Engine { kind, inner: ocr })
}

impl OcrState {
    /// 指定档位的识别引擎是否已就绪。
    pub fn is_ready(&self, kind: ModelKind) -> bool {
        let loaded = self
            .engine
            .lock()
            .ok()
            .and_then(|g| g.as_ref().map(|e| e.kind))
            .map(|k| k == kind)
            .unwrap_or(false);
        loaded && self.ready.load(std::sync::atomic::Ordering::SeqCst)
    }

    /// 当前已加载的档位，未加载则为 None。
    pub fn loaded_kind(&self) -> Option<ModelKind> {
        self.engine.lock().ok().and_then(|g| g.as_ref().map(|e| e.kind))
    }

    /**
     * 后台预热：提前把引擎建好，避免第一次识别卡在模型加载上。
     *
     * @param kind 模型档位
     * @param app_data 应用数据目录
     */
    pub fn warmup(&self, kind: ModelKind, app_data: Option<&std::path::Path>) {
        let Ok(mut guard) = self.engine.lock() else {
            return;
        };
        if guard.is_none() {
            match load_engine(kind, app_data) {
                Ok(engine) => {
                    *guard = Some(engine);
                    self.ready.store(true, std::sync::atomic::Ordering::SeqCst);
                }
                Err(e) => eprintln!("识别引擎预热失败：{e}"),
            }
        }
    }

    /// 识别一张已解码的图；模型不匹配时先加载。
    ///
    /// # Errors
    /// 模型加载失败或内核报错时返回错误字符串。
    pub fn recognize(
        &self,
        kind: ModelKind,
        app_data: Option<&std::path::Path>,
        rgb: &image::RgbImage,
    ) -> Result<OcrResult, String> {
        let mut guard = self.engine.lock().map_err(|e| e.to_string())?;
        if guard.as_ref().is_none_or(|engine| engine.kind != kind) {
            *guard = Some(load_engine(kind, app_data)?);
        }

        let engine = guard.as_mut().ok_or("引擎未就绪")?;
        let started = std::time::Instant::now();
        let result = engine
            .inner
            .detect_with_options(rgb, 50, 960, 0.5, 0.3, 1.6, false, false, OcrOptions::default())
            .map_err(|e| e.to_string())?;

        let (fw, fh) = (rgb.width().max(1) as f32, rgb.height().max(1) as f32);
        let mut lines: Vec<Line> = result
            .text_blocks
            .iter()
            .filter(|b| b.box_points.len() >= 4)
            .map(|b| {
                let xs: Vec<f32> = b.box_points.iter().map(|p| p.x as f32).collect();
                let ys: Vec<f32> = b.box_points.iter().map(|p| p.y as f32).collect();
                let min_x = xs.iter().cloned().fold(f32::MAX, f32::min);
                let max_x = xs.iter().cloned().fold(f32::MIN, f32::max);
                let min_y = ys.iter().cloned().fold(f32::MAX, f32::min);
                let max_y = ys.iter().cloned().fold(f32::MIN, f32::max);
                Line {
                    index: 0,
                    text: b.text.clone(),
                    score: b.text_score,
                    x: min_x / fw,
                    y: min_y / fh,
                    w: (max_x - min_x) / fw,
                    h: (max_y - min_y) / fh,
                }
            })
            .collect();

        // 阅读顺序：先按纵向中心分带，再按横坐标
        lines.sort_by(|a, b| {
            let ay = a.y + a.h / 2.0;
            let by = b.y + b.h / 2.0;
            let band = 0.5 * (a.h + b.h) / 2.0;
            if (ay - by).abs() > band {
                ay.partial_cmp(&by).unwrap_or(std::cmp::Ordering::Equal)
            } else {
                a.x.partial_cmp(&b.x).unwrap_or(std::cmp::Ordering::Equal)
            }
        });
        for (i, line) in lines.iter_mut().enumerate() {
            line.index = i + 1;
        }

        Ok(OcrResult {
            lines,
            elapsed_ms: started.elapsed().as_millis() as u64,
            width: rgb.width(),
            height: rgb.height(),
        })
    }
}