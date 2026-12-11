//! 构建脚本：Tauri 代码生成 + 把模型压成 zstd 缩小二进制。

use std::path::{Path, PathBuf};

/// 要打包的模型文件（相对 src-tauri 目录）。
const MODELS: [&str; 5] = [
    "resources/models/pp_doclayout_v4/model_int8.onnx",
    "resources/models/pp_ocrv6_small/det.onnx",
    "resources/models/pp_ocrv6_small/rec.onnx",
    "resources/models/pp_ocrv6_tiny/det.onnx",
    "resources/models/pp_ocrv6_tiny/rec.onnx",
];

fn pack_models() {
    println!("cargo:rerun-if-changed=resources/models");
    let out = PathBuf::from(std::env::var("OUT_DIR").expect("OUT_DIR"));
    let mut manifest = String::new();

    for rel in MODELS {
        let src = Path::new(rel);
        // 用「目录_文件名」区分两档模型
        let dir_name = src.parent().and_then(|p| p.file_name()).expect("目录名").to_string_lossy().to_string();
        let name = format!("{dir_name}_{}", src.file_name().expect("文件名").to_string_lossy());
        let data = std::fs::read(src).unwrap_or_else(|e| panic!("读模型 {rel} 失败：{e}"));
        let packed =
            zstd::encode_all(data.as_slice(), 19).unwrap_or_else(|e| panic!("压缩 {rel} 失败：{e}"));
        std::fs::write(out.join(format!("{name}.zst")), packed).expect("写压缩模型");
        manifest.push_str(&format!("{name} {}\n", data.len()));
        println!("cargo:rerun-if-changed={rel}");
    }

    std::fs::write(out.join("models.txt"), manifest).expect("写清单");
}

fn main() {
    pack_models();
    tauri_build::build();
}