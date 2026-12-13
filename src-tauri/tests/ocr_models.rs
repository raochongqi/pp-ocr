//! 模型落盘与字典自测：不需要模型文件之外的东西，也不跑推理。

use std::path::PathBuf;

use ocr_tauri_lib::models::{ModelKind, ModelSource, ensure_bundled, locate};

/// 模型字节的来源：仓库里那份随包分发的资源目录。
fn source_dir() -> ModelSource {
    ModelSource::Dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("resources/models"))
}

/// 每个测试一个独立目录，开跑前清空。
///
/// 共用一个目录会让「第二次不重写」这类断言被上一次跑剩下的文件骗过：
/// 脏目录上变异不红，干净目录上才红。
fn scratch(name: &str) -> PathBuf {
    let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target/test-models").join(name);
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).expect("建测试目录");
    dir
}

#[test]
fn ensure_bundled_writes_three_files() {
    let dir = scratch("writes-three");
    let files = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("落盘模型");
    assert!(files.det.exists(), "缺 det.onnx");
    assert!(files.rec.exists(), "缺 rec.onnx");
    assert!(files.dict.exists(), "缺 dict.bin");
}

#[test]
fn ensure_bundled_is_idempotent() {
    let dir = scratch("idempotent");
    let first = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("首次落盘");
    let size = std::fs::metadata(&first.rec).expect("读大小").len();
    let second = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("再次落盘");
    assert_eq!(size, std::fs::metadata(&second.rec).expect("读大小").len());
}

#[test]
fn locate_finds_models_after_bundling() {
    let dir = scratch("locate");
    ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("落盘模型");
    let files = locate(ModelKind::Tiny, Some(&dir)).expect("定位模型");
    assert!(files.det.exists() && files.rec.exists() && files.dict.exists());
}

/// 字典首字节不能是换行：多一个空行会让字符表整体偏移一位，整张图识别成乱码。
#[test]
fn dict_has_no_leading_blank_line() {
    let dir = scratch("dict-blank");
    let files = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("落盘模型");
    let bytes = std::fs::read(&files.dict).expect("读字典");
    assert!(bytes.first() != Some(&b'\r') && bytes.first() != Some(&b'\n'), "字典行首多了空行");
}

#[test]
fn dict_has_enough_entries() {
    let dir = scratch("dict-entries");
    let files = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("落盘模型");
    let text = std::fs::read_to_string(&files.dict).expect("读字典");
    let count = text.lines().count();
    assert!(count > 6000, "字典条目过少：{count}");
}

/// 标准档也要能落盘：两档的压缩字节是两套，写错一个就是「切档后识别全乱」。
#[test]
fn small_model_bundles_too() {
    let dir = scratch("small");
    let files = ensure_bundled(&dir, ModelKind::Small, &source_dir()).expect("落盘标准档");
    assert!(files.det.exists() && files.rec.exists() && files.dict.exists());
    assert!(files.rec.to_string_lossy().contains("pp_ocrv6_small"));
}

/// 第二次落盘不许重写：清单里的名字一旦与 `expected_size` 的查法对不上，
/// 大小就永远查不到，每次启动都会把 65 MB 重拷一遍——启动慢几秒，却没人会联想到构建脚本。
#[test]
fn second_bundling_does_not_rewrite() {
    let dir = scratch("no-rewrite");
    let first = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("首次落盘");
    let before = std::fs::metadata(&first.rec).expect("读 rec 大小").modified().expect("rec mtime");
    std::thread::sleep(std::time::Duration::from_millis(30));
    let second = ensure_bundled(&dir, ModelKind::Tiny, &source_dir()).expect("再次落盘");
    let after = std::fs::metadata(&second.rec).expect("读 rec 大小").modified().expect("rec mtime");
    assert_eq!(before, after, "第二次落盘又写了一遍 rec.onnx：清单里的名字和 expected_size 对不上");
}

/// 未知档位回退到轻量，不能报错也不能给空。
#[test]
fn unknown_kind_falls_back_to_tiny() {
    assert!(matches!(ModelKind::from_str("small"), ModelKind::Small));
    assert!(matches!(ModelKind::from_str("tiny"), ModelKind::Tiny));
    assert!(matches!(ModelKind::from_str("whatever"), ModelKind::Tiny));
}

#[test]
fn kind_labels_and_dirs_are_stable() {
    assert_eq!(ModelKind::Tiny.dir_name(), "pp_ocrv6_tiny");
    assert_eq!(ModelKind::Small.dir_name(), "pp_ocrv6_small");
    assert_eq!(ModelKind::Tiny.label(), "轻量");
    assert_eq!(ModelKind::Small.label(), "标准");
}

/// 真跑一次识别，需要 `PPOCR_SAMPLE` 指定图片；`PPOCR_EXPECT` 缺省为「通知」。
#[test]
#[ignore = "需要 PPOCR_SAMPLE 指向一张带文字的图片"]
fn ocr_sample_contains_expected_text() {
    let sample = std::env::var("PPOCR_SAMPLE").expect("需要 PPOCR_SAMPLE");
    let expect = std::env::var("PPOCR_EXPECT").unwrap_or_else(|_| "通知".to_string());
    let dir = scratch("ocr-sample");
    let rgb = image::open(&sample).expect("读图片").to_rgb8();
    let state = ocr_tauri_lib::ocr::OcrState::with_source(source_dir());
    let out = state.recognize(ModelKind::Tiny, Some(&dir), &rgb).expect("识别");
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
