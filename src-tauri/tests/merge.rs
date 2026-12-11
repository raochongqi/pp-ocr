//! 段落合并的纯逻辑自测，不需要模型。

use ocr_tauri_lib::layout::Detection;
use ocr_tauri_lib::merge_paragraphs as merge;

fn det(order: usize, class: &'static str, bbox: [i64; 4]) -> Detection {
    Detection {
        read_index: order,
        class: 22,
        class_name: class,
        conf: 0.9,
        bbox,
        quad: [[0.0, 0.0]; 4],
    }
}

#[test]
fn merges_consecutive_body_lines() {
    let regions = vec![
        det(1, "doc_title", [100, 100, 900, 140]),
        det(2, "text", [100, 180, 900, 220]),
        det(3, "text", [100, 240, 900, 280]),
        det(4, "text", [100, 300, 880, 340]),
    ];
    let merged = merge(&regions);
    assert_eq!(merged.len(), 2, "标题独立，三行正文合成一段");
    assert_eq!(merged[0].class_name, "doc_title");
    assert_eq!(merged[1].bbox, [100, 180, 900, 340]);
}

#[test]
fn keeps_far_apart_lines_separate() {
    let regions = vec![
        det(1, "text", [100, 100, 900, 140]),
        det(2, "text", [100, 400, 900, 440]),
    ];
    assert_eq!(merge(&regions).len(), 2);
}