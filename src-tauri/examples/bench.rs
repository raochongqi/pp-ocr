//! 识别速度基准：给定图片与模型目录，测「检测 + 识别」耗时。
//!
//! 用法：`bench <图片> <模型根目录>`，模型根目录下需有 pp_ocrv6_small/{det.onnx,rec.onnx,dict.bin}。

use std::time::Instant;

use ppocr_rs::{OcrLite, OcrOptions};

fn main() {
    let mut args = std::env::args().skip(1);
    let image_path = args.next().expect("用法：bench <图片> <模型根目录>");
    let models_root = args.next().expect("用法：bench <图片> <模型根目录>");
    // SAFETY: 单线程启动阶段设置，之后不再修改
    unsafe { std::env::set_var("OCR_MODELS", &models_root) };

    let files = ocr_tauri_lib::models::locate(ocr_tauri_lib::models::ModelKind::Small, None).expect("找不到模型");
    let mut ocr = OcrLite::new();
    ocr.init_models_no_angle(
        files.det.to_string_lossy().as_ref(),
        files.rec.to_string_lossy().as_ref(),
        files.dict.to_string_lossy().as_ref(),
        4,
    )
    .expect("模型加载失败");

    let img = image::open(&image_path).expect("读图片失败").to_rgb8();
    let (w, h) = (img.width(), img.height());

    // 预热一次，避免把首次分配算进耗时
    let _ = ocr.detect_with_options(&img, 50, 960, 0.5, 0.3, 1.6, false, false, OcrOptions::default());

    let mut times = Vec::new();
    let mut lines = 0;
    for _ in 0..3 {
        let t = Instant::now();
        let out = ocr
            .detect_with_options(&img, 50, 960, 0.5, 0.3, 1.6, false, false, OcrOptions::default())
            .expect("识别失败");
        times.push(t.elapsed().as_millis());
        lines = out.text_blocks.len();
    }
    println!(
        "图片 {}x{} 行数 {} 耗时 {:?} ms 中位 {} ms",
        w,
        h,
        lines,
        times,
        times[1]
    );
}
