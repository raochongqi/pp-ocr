//! 模型：轻量 / 标准两档 OCR 模型，构建期压缩、运行时解压，离线可用。

use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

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

    /// 该档位编进二进制的 det / rec 压缩字节（字典单独放，体积可忽略）。
    fn packed(self) -> [(&'static str, &'static [u8]); 2] {
        match self {
            Self::Tiny => [
                ("det.onnx", include_bytes!(concat!(env!("OUT_DIR"), "/pp_ocrv6_tiny_det.onnx.zst"))),
                ("rec.onnx", include_bytes!(concat!(env!("OUT_DIR"), "/pp_ocrv6_tiny_rec.onnx.zst"))),
            ],
            Self::Small => [
                ("det.onnx", include_bytes!(concat!(env!("OUT_DIR"), "/pp_ocrv6_small_det.onnx.zst"))),
                ("rec.onnx", include_bytes!(concat!(env!("OUT_DIR"), "/pp_ocrv6_small_rec.onnx.zst"))),
            ],
        }
    }

    /// 字典字节。
    fn dict_bytes(self) -> &'static [u8] {
        match self {
            Self::Tiny => include_bytes!("../resources/models/pp_ocrv6_tiny/dict.bin"),
            Self::Small => include_bytes!("../resources/models/pp_ocrv6_small/dict.bin"),
        }
    }
}

/// 构建期写出的解压后大小清单，格式为「文件名 字节数」。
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
 * 把内置模型解压到应用数据目录，已存在且大小正确则跳过。
 *
 * ONNX Runtime 需要真实文件路径，而打包资源在 Android 上不是文件，所以先落盘。
 *
 * 失败要带上是哪一步、哪个文件：这一句会一路显示到界面上的错误条里。
 *
 * @param app_data 应用数据目录
 * @param kind 模型档位
 * @returns 三个模型文件路径
 */
pub fn ensure_bundled(app_data: &Path, kind: ModelKind) -> Result<ModelFiles, String> {
    let started = Instant::now();
    let dir = app_data.join("models").join(kind.dir_name());
    std::fs::create_dir_all(&dir).map_err(|e| format!("建模型目录 {} 失败：{e}", dir.display()))?;

    let mut written: Vec<String> = Vec::new();
    for (name, blob) in kind.packed() {
        let dest = dir.join(name);
        let manifest_name = format!("{}_{}", kind.dir_name(), name);
        let size = std::fs::metadata(&dest).map(|m| m.len()).unwrap_or(0);
        if Some(size) == expected_size(&manifest_name) {
            continue;
        }
        let raw = zstd::decode_all(std::io::Cursor::new(blob))
            .map_err(|e| format!("解压 {manifest_name} 失败：{e}"))?;
        std::fs::write(&dest, &raw)
            .map_err(|e| format!("写 {} 失败：{e}", dest.display()))?;
        written.push(format!("{name} {}", fmt_size(raw.len() as u64)));
    }
    let dict = dir.join("dict.bin");
    if !dict.exists() {
        let bytes = kind.dict_bytes();
        std::fs::write(&dict, bytes)
            .map_err(|e| format!("写 {} 失败：{e}", dict.display()))?;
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