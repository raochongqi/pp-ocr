//! 构建脚本：Tauri 代码生成 + 模型体积清单。
//!
//! 模型字节不再进二进制：它们作为应用资源随包分发（见 `tauri.conf.json` 的
//! `bundle.resources`），这里只记下每个模型解压后应有的字节数，供运行期判断
//! 盘上那份是否可用。

use std::path::{Path, PathBuf};

/// 要打包的模型文件（相对 src-tauri 目录）。
const MODELS: [&str; 5] = [
    "resources/models/pp_doclayout_v4/model_int8.onnx",
    "resources/models/pp_ocrv6_small/det.onnx",
    "resources/models/pp_ocrv6_small/rec.onnx",
    "resources/models/pp_ocrv6_tiny/det.onnx",
    "resources/models/pp_ocrv6_tiny/rec.onnx",
];

/// 写「文件名 字节数」清单，格式与 `models::expected_size` 的查法对应。
fn write_manifest() {
    println!("cargo:rerun-if-changed=resources/models");
    let out = PathBuf::from(std::env::var("OUT_DIR").expect("OUT_DIR"));
    let mut manifest = String::new();

    for rel in MODELS {
        let src = Path::new(rel);
        // 用「目录_文件」区分两档模型
        let dir_name = src
            .parent()
            .and_then(|p| p.file_name())
            .expect("目录名")
            .to_string_lossy()
            .to_string();
        let name = format!("{dir_name}_{}", src.file_name().expect("文件名").to_string_lossy());
        let size = std::fs::metadata(src)
            .unwrap_or_else(|e| panic!("读模型 {rel} 大小失败：{e}"))
            .len();
        manifest.push_str(&format!("{name} {size}\n"));
        println!("cargo:rerun-if-changed={rel}");
    }

    std::fs::write(out.join("models.txt"), manifest).expect("写清单");
}

fn main() {
    write_manifest();
    tauri_build::build();
}
