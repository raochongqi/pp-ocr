//! 模型：轻量 / 标准两档 OCR 模型，随应用资源分发，运行时解压落盘，离线可用。

use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

use tauri::Manager as _;
use tauri_plugin_fs::FsExt as _;

/// 模型在应用资源里的根目录，与 `tauri.conf.json` 的 `bundle.resources` 同源。
pub const RESOURCE_ROOT: &str = "resources/models";

/// 版面模型在资源根下的相对路径。
pub const LAYOUT_MODEL: &str = "pp_doclayout_v4/model_int8.onnx";

/**
 * 模型字节的来源。桌面与安卓共用这一条读取路径。
 *
 * 桌面：资源随应用包落到资源目录，是真实文件。
 * 安卓：资源在 APK 里以 assets 形式存在，`resolve` 返回带 `asset://localhost/` 前缀的
 * 路径，必须经 fs 插件打开——同一个 `Fs::read` 在桌面会落到 `std::fs`。
 */
#[derive(Clone)]
pub enum ModelSource {
    /// 目录：按相对路径直接读文件（测试用）
    Dir(PathBuf),
    /// 应用资源：随包分发的模型目录
    Reader(std::sync::Arc<dyn Fn(&str) -> Result<Vec<u8>, String> + Send + Sync>),
}

impl ModelSource {
    /**
     * 读一个模型文件的全部字节。
     *
     * @param rel 相对资源根的路径，例如 `pp_ocrv6_tiny/det.onnx`
     * @returns 文件字节
     */
    pub fn read(&self, rel: &str) -> Result<Vec<u8>, String> {
        let full = format!("{RESOURCE_ROOT}/{rel}");
        match self {
            Self::Dir(root) => {
                std::fs::read(root.join(rel)).map_err(|e| format!("读模型 {full} 失败：{e}"))
            }
            Self::Reader(read) => read(rel),
        }
    }

    /**
     * 从应用句柄构造资源来源：桌面读资源目录，安卓读 APK assets。
     *
     * @param app 应用句柄
     * @returns 按资源根寻址的来源
     */
    pub fn from_app<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Self {
        let app = app.clone();
        Self::Reader(std::sync::Arc::new(move |rel: &str| {
            let full = format!("{RESOURCE_ROOT}/{rel}");
            let read = app
                .path()
                .resolve(&full, tauri::path::BaseDirectory::Resource)
                .map_err(|e| format!("定位模型 {full} 失败：{e}"))
                .and_then(|path| app.fs().read(path).map_err(|e| format!("读模型 {full} 失败：{e}")));
            match read {
                Ok(bytes) => Ok(bytes),
                // 开发态（cargo run / tauri dev）资源可能还没被拷进包，退回仓库里的模型目录
                Err(reason) if cfg!(debug_assertions) => {
                    let dev = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(full);
                    std::fs::read(dev).map_err(|_| reason)
                }
                Err(reason) => Err(reason),
            }
        }))
    }
}

/// 模型档位。
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ModelKind {
    /// 轻量，速度快 2—3 倍
    Tiny,
    /// 标准，更准
    Small,
}

impl ModelKind {
    /// 应用数据目录下的子目录名。
    pub fn dir_name(self) -> &'static str {
        match self {
            Self::Tiny => "pp_ocrv6_tiny",
            Self::Small => "pp_ocrv6_small",
        }
    }

    /// 界面用语。
    pub fn label(self) -> &'static str {
        match self {
            Self::Tiny => "轻量",
            Self::Small => "标准",
        }
    }

    /// 由前端传来的档位名解析，未知值回退到轻量。
    pub fn from_str(value: &str) -> Self {
        match value {
            "small" => Self::Small,
            _ => Self::Tiny,
        }
    }
}

/// 构建期写出的模型大小清单，格式为「文件名 字节数」。
const MANIFEST: &str = include_str!(concat!(env!("OUT_DIR"), "/models.txt"));

/// 一份可用的模型三件套。
pub struct ModelFiles {
    pub det: PathBuf,
    pub rec: PathBuf,
    pub dict: PathBuf,
}

/// 从清单里查某个文件解压后应该有多大。
fn expected_size(name: &str) -> Option<u64> {
    MANIFEST.lines().find_map(|line| {
        let mut parts = line.split_whitespace();
        if parts.next()? == name {
            parts.next()?.parse().ok()
        } else {
            None
        }
    })
}

/// 把耗时写成一句人话：1 秒以上用秒，否则用毫秒。
pub(crate) fn fmt_duration(spent: Duration) -> String {
    if spent.as_secs_f64() >= 1.0 {
        format!("{:.1}s", spent.as_secs_f64())
    } else {
        format!("{}ms", spent.as_millis())
    }
}

/// 把字节数写成 MB（一位小数）。
pub(crate) fn fmt_size(bytes: u64) -> String {
    format!("{:.1}MB", bytes as f64 / (1024.0 * 1024.0))
}

/**
 * 把随包分发的模型复制到应用数据目录，已存在且大小正确则跳过。
 *
 * ONNX Runtime 需要真实文件路径，而安卓上资源在 APK 里不是文件，所以先落盘。
 *
 * 失败要带上是哪一步、哪个文件：这一句会一路显示到界面上的错误条里。
 *
 * @param app_data 应用数据目录
 * @param kind 模型档位
 * @param source 模型字节的来源（应用资源或测试目录）
 * @returns 三个模型文件路径
 */
pub fn ensure_bundled(
    app_data: &Path,
    kind: ModelKind,
    source: &ModelSource,
) -> Result<ModelFiles, String> {
    let started = Instant::now();
    let dir = app_data.join("models").join(kind.dir_name());
    // 错误文案会被顶到界面错误条上，一项一行；长绝对路径会把真正原因挤出可视区
    std::fs::create_dir_all(&dir).map_err(|e| format!("模型目录不可写：{e}"))?;

    let mut written: Vec<String> = Vec::new();
    for name in ["det.onnx", "rec.onnx"] {
        let dest = dir.join(name);
        let manifest_name = format!("{}_{}", kind.dir_name(), name);
        let size = std::fs::metadata(&dest).map(|m| m.len()).unwrap_or(0);
        if Some(size) == expected_size(&manifest_name) {
            continue;
        }
        let raw = source.read(&format!("{}/{name}", kind.dir_name()))?;
        std::fs::write(&dest, &raw).map_err(|e| format!("写 {name} 失败：{e}"))?;
        written.push(format!("{name} {}", fmt_size(raw.len() as u64)));
    }
    let dict = dir.join("dict.bin");
    if !dict.exists() {
        let bytes = source.read(&format!("{}/dict.bin", kind.dir_name()))?;
        std::fs::write(&dict, &bytes).map_err(|e| format!("写 dict.bin 失败：{e}"))?;
        written.push(format!("dict.bin {}", fmt_size(bytes.len() as u64)));
    }

    let what = if written.is_empty() { "已在盘上".to_string() } else { written.join(" / ") };
    eprintln!("[模型] {} 落盘：{what}，用时 {}", kind.label(), fmt_duration(started.elapsed()));
    Ok(files_at(&dir))
}

/**
 * 定位模型文件。
 *
 * 顺序：环境变量 `OCR_MODELS` → 应用数据目录 → 可执行文件同级 → 仓库内 models/。
 *
 * @param kind 模型档位
 * @param app_data 应用数据目录
 * @returns 三个模型文件路径；四处都没凑齐时报错
 */
pub fn locate(kind: ModelKind, app_data: Option<&Path>) -> Result<ModelFiles, String> {
    for root in roots(app_data) {
        let files = files_at(&root.join(kind.dir_name()));
        if files.det.exists() && files.rec.exists() && files.dict.exists() {
            return Ok(files);
        }
    }
    Err(format!("未找到{}模型（det.onnx / rec.onnx / dict.bin）", kind.label()))
}

/// 候选根目录，按优先级排列。
fn roots(app_data: Option<&Path>) -> Vec<PathBuf> {
    let mut roots: Vec<PathBuf> = Vec::new();
    if let Ok(dir) = std::env::var("OCR_MODELS") {
        roots.push(PathBuf::from(dir));
    }
    if let Some(dir) = app_data {
        roots.push(dir.join("models"));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            roots.push(dir.join("models"));
        }
    }
    roots.push(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../models"));
    roots
}

fn files_at(dir: &Path) -> ModelFiles {
    ModelFiles {
        det: dir.join("det.onnx"),
        rec: dir.join("rec.onnx"),
        dict: dir.join("dict.bin"),
    }
}
