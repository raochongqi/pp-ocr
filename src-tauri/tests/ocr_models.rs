//! 模型与字典的集成测试。

use std::path::PathBuf;

/// 测试用的模型落盘目录，放在构建目录里，不污染工作区。
fn scratch() -> PathBuf {
    let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target/test-models");
    std::fs::create_dir_all(&dir).expect("建测试目录");
    dir
}

#[test]
fn ensure_bundled_writes_three_files() {
    let dir = scratch();
    let files = ocr_tauri_lib::models::ensure_bundled(&dir).expect("落盘模型");
    assert!(files.det.exists(), "缺 det.onnx");
    assert!(files.rec.exists(), "缺 rec.onnx");
    assert!(files.dict.exists(), "缺 dict.bin");
}

#[test]
fn ensure_bundled_is_idempotent() {
    let dir = scratch();
    let first = ocr_tauri_lib::models::ensure_bundled(&dir).expect("首次落盘");
    let size = std::fs::metadata(&first.rec).expect("读大小").len();
    let second = ocr_tauri_lib::models::ensure_bundled(&dir).expect("再次落盘");
    assert_eq!(size, std::fs::metadata(&second.rec).expect("读大小").len());
}

#[test]
fn locate_finds_models_after_bundling() {
    let dir = scratch();
    ocr_tauri_lib::models::ensure_bundled(&dir).expect("落盘模型");
    let files = ocr_tauri_lib::models::locate(Some(&dir)).expect("定位模型");
    assert!(files.det.exists() && files.rec.exists() && files.dict.exists());
}

/// 字典首字节不能是换行：多一个空行会让字符表整体偏移一位，整张图识别成乱码。
#[test]
fn dict_has_no_leading_blank_line() {
    let dir = scratch();
    let files = ocr_tauri_lib::models::ensure_bundled(&dir).expect("落盘模型");
    let bytes = std::fs::read(&files.dict).expect("读字典");
    assert!(bytes.first() != Some(&b'\r') && bytes.first() != Some(&b'\n'), "字典行首多了空行");
}

#[test]
fn dict_has_enough_entries() {
    let dir = scratch();
    let files = ocr_tauri_lib::models::ensure_bundled(&dir).expect("落盘模型");
    let text = std::fs::read_to_string(&files.dict).expect("读字典");
    let count = text.lines().count();
    assert!(count > 6000, "字典条目过少：{count}");
}

/// 真跑一次识别，需要 `PPOCR_SAMPLE` 指定图片；`PPOCR_EXPECT` 缺省为「通知」。
#[test]
#[ignore = "需要 PPOCR_SAMPLE 指向一张带文字的图片"]
fn ocr_sample_contains_expected_text() {
    let sample = std::env::var("PPOCR_SAMPLE").expect("需要 PPOCR_SAMPLE");
    let expect = std::env::var("PPOCR_EXPECT").unwrap_or_else(|_| "通知".to_string());
    let dir = scratch();
    let rgb = image::open(&sample).expect("读图片").to_rgb8();
    let state = ocr_tauri_lib::ocr::OcrState::default();
    let out = state.recognize(Some(&dir), &rgb).expect("识别");
    let text: String = out.lines.iter().map(|l| l.text.as_str()).collect();
    if std::env::var("PPOCR_DUMP").is_ok() {
        for l in &out.lines {
            eprintln!("{:>2} {:.3} {}", l.index, l.score, l.text);
        }
        eprintln!("耗时：{} ms", out.elapsed_ms);
    }
    assert!(out.lines.len() >= 3, "行数太少：{}", out.lines.len());
    assert!(text.contains(&expect), "结果里没有「{expect}」，实际：{text}");
}