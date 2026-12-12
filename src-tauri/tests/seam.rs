//! 接缝自测：前端命令表 ⇄ 后端 handler 表、参数命名、回包形状。
//!
//! 这层不跑推理，只钉住「界面调用后端时的那份契约」——改一边不改另一边，这里红。

use std::path::PathBuf;

use ocr_tauri_lib::layout::Detection;
use ocr_tauri_lib::ocr::{Line, OcrPhase, OcrResult};
use ocr_tauri_lib::{AppPhase, LayoutPhase, PickedImage, RecognizeOut, attach_regions, merge_paragraphs};

/// 仓库根（src-tauri 的上一级）
fn repo_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).parent().expect("仓库根").to_path_buf()
}

fn read(rel: &str) -> String {
    std::fs::read_to_string(repo_root().join(rel)).unwrap_or_else(|e| panic!("读 {rel} 失败：{e}"))
}

/// 前端 COMMANDS 表里的命令名
fn frontend_commands(src: &str) -> Vec<String> {
    let start = src.find("export const COMMANDS").expect("ipc.ts 里找不到 COMMANDS 表");
    let block = &src[start..];
    let end = block.find("as const").expect("COMMANDS 表没有 as const 结尾");
    block[..end]
        .split(':')
        .skip(1)
        .filter_map(|chunk| chunk.trim().split('"').nth(1).map(str::to_string))
        .collect()
}

/// 后端 generate_handler! 注册的命令名
fn backend_handlers(src: &str) -> Vec<String> {
    let start = src.find("generate_handler![").expect("lib.rs 里找不到 generate_handler!");
    let block = &src[start..];
    let end = block.find(']').expect("generate_handler! 没有闭合");
    block[..end]
        .split(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
        .filter(|word| !word.is_empty() && *word != "generate_handler")
        .map(str::to_string)
        .collect()
}

#[test]
fn frontend_commands_are_registered_in_backend() {
    let commands = frontend_commands(&read("src/ipc.ts"));
    assert!(!commands.is_empty(), "前端命令表为空");
    let handlers = backend_handlers(&read("src-tauri/src/lib.rs"));
    for command in &commands {
        assert!(
            handlers.iter().any(|h| h == command),
            "前端调用了 {command}，但后端 handler 表里没有：{handlers:?}"
        );
    }
}

#[test]
fn frontend_arguments_use_camel_case_mapped_to_snake_case() {
    let ipc = read("src/ipc.ts");
    for arg in [
        "dataUrl",
        "model",
        "layout",
        "status",
        "nav",
        "statusLight",
        "navLight",
        "consumable",
    ] {
        assert!(ipc.contains(&format!("{arg}:")), "ipc.ts 里没有参数 {arg}");
    }
    let lib = read("src-tauri/src/lib.rs");
    for param in [
        "data_url: String",
        "model: String",
        "layout: bool",
        "status: u32",
        "nav: u32",
        "status_light: bool",
        "nav_light: bool",
        "consumable: bool",
    ] {
        assert!(lib.contains(param), "lib.rs 的命令签名里没有 {param}");
    }
}

#[test]
fn app_phase_serializes_expected_keys() {
    let json = serde_json::to_value(AppPhase {
        ocr: OcrPhase::Ready.as_str(),
        ocr_error: None,
        layout: LayoutPhase::Ready,
    })
    .expect("序列化");
    assert_eq!(json["ocr"], "ready");
    assert_eq!(json["ocr_error"], serde_json::Value::Null);
    assert_eq!(json["layout"], "ready");
}

#[test]
fn app_phase_carries_failure_reason() {
    // 界面靠这两项区分「加载中」和「加载失败」：阶段之外还要有原因这一句
    let failed = OcrPhase::Failed("解压 rec.onnx 失败：磁盘满".to_string());
    let json = serde_json::to_value(AppPhase {
        ocr: failed.as_str(),
        ocr_error: failed.error().map(str::to_string),
        layout: LayoutPhase::Off,
    })
    .expect("序列化");
    assert_eq!(json["ocr"], "failed");
    assert_eq!(json["ocr_error"], "解压 rec.onnx 失败：磁盘满");
}

#[test]
fn layout_phase_serializes_lowercase() {
    for (phase, text) in [
        (LayoutPhase::Loading, "loading"),
        (LayoutPhase::Ready, "ready"),
        (LayoutPhase::Off, "off"),
    ] {
        let json = serde_json::to_value(phase).expect("序列化");
        assert_eq!(json, text, "阶段名与前端约定不一致");
    }
}

#[test]
fn recognize_out_serializes_expected_field_names() {
    let out = RecognizeOut {
        image: PickedImage {
            data_url: "data:image/png;base64,AA".into(),
            width: 2,
            height: 3,
            path: "/tmp/a.png".into(),
        },
        result: OcrResult {
            lines: vec![Line { index: 1, text: "甲".into(), score: 0.9, x: 0.1, y: 0.2, w: 0.3, h: 0.4 }],
            elapsed_ms: 12,
            width: 2,
            height: 3,
        },
        regions: vec![ocr_tauri_lib::layout::Region {
            order: 1,
            class: "text".into(),
            x: 0.1,
            y: 0.1,
            w: 0.5,
            h: 0.2,
            lines: vec![0],
        }],
    };
    let json = serde_json::to_value(out).expect("序列化");
    assert!(json["image"]["data_url"].is_string(), "缺 image.data_url");
    assert_eq!(json["image"]["width"], 2);
    assert_eq!(json["result"]["elapsed_ms"], 12);
    assert_eq!(json["result"]["lines"][0]["index"], 1);
    let x = json["result"]["lines"][0]["x"].as_f64().expect("x 是数字");
    assert!((x - 0.1).abs() < 1e-6, "x 应保留归一化坐标，实际 {x}");
    assert_eq!(json["regions"][0]["class"], "text");
    assert_eq!(json["regions"][0]["lines"][0], 0);
}

/// 版面分析的核心：行按中心点归到区域，空区域丢弃，顺序按阅读顺序。
#[test]
fn attach_regions_assigns_lines_by_center() {
    let det = |order: usize, bbox: [i64; 4]| Detection {
        read_index: order,
        class: 22,
        class_name: "text",
        conf: 0.9,
        bbox,
        quad: [[0.0, 0.0]; 4],
    };
    // 两个区域：上 0..100（标题，不与正文合并），下 100..200；图 100×200
    let regions = vec![
        Detection { class_name: "doc_title", ..det(1, [0, 0, 100, 100]) },
        det(2, [0, 100, 100, 200]),
    ];
    let lines = vec![
        Line { index: 1, text: "上".into(), score: 0.9, x: 0.1, y: 0.1, w: 0.2, h: 0.1 },
        Line { index: 2, text: "下".into(), score: 0.9, x: 0.1, y: 0.6, w: 0.2, h: 0.1 },
    ];
    let out = attach_regions(&regions, &lines, 100, 200);
    assert_eq!(out.len(), 2);
    assert_eq!(out[0].order, 1);
    assert_eq!(out[0].lines, vec![0]);
    assert_eq!(out[1].order, 2);
    assert_eq!(out[1].lines, vec![1]);
    assert!((out[0].h - 0.5).abs() < 1e-6, "高度按图高归一化");
}

#[test]
fn attach_regions_drops_regions_without_lines() {
    let det = Detection {
        read_index: 1,
        class: 22,
        class_name: "text",
        conf: 0.9,
        bbox: [0, 0, 50, 50],
        quad: [[0.0, 0.0]; 4],
    };
    let out = attach_regions(&[det], &[], 100, 100);
    assert!(out.is_empty(), "没有行的区域不该出现");
}

/// 相邻正文区域合并成段落，标题不与正文合并。
#[test]
fn merge_keeps_title_separate() {
    let det = |order: usize, class: &'static str, bbox: [i64; 4]| Detection {
        read_index: order,
        class: 22,
        class_name: class,
        conf: 0.9,
        bbox,
        quad: [[0.0, 0.0]; 4],
    };
    let merged = merge_paragraphs(&[
        det(1, "doc_title", [100, 100, 900, 140]),
        det(2, "text", [100, 180, 900, 220]),
        det(3, "text", [100, 240, 900, 280]),
    ]);
    assert_eq!(merged.len(), 2);
    assert_eq!(merged[0].class_name, "doc_title");
}
