//! 版面模型的端到端自测：需要设置 PPOCR_LAYOUT_MODEL 指向 PP-DocLayoutV4 的部署格式 ONNX。

use std::path::PathBuf;

use ocr_tauri_lib::layout::LayoutModel;

fn sample() -> Option<PathBuf> {
    let path = std::env::var_os("PPOCR_LAYOUT_IMAGE").map(PathBuf::from)?;
    path.exists().then_some(path)
}

#[test]
fn detects_sample_document() {
    let Some(model_path) = std::env::var_os("PPOCR_LAYOUT_MODEL").map(PathBuf::from) else {
        eprintln!("跳过：未设置 PPOCR_LAYOUT_MODEL");
        return;
    };
    let Some(image_path) = sample() else {
        eprintln!("跳过：未设置 PPOCR_LAYOUT_IMAGE");
        return;
    };

    let img = image::open(&image_path).expect("样例图读不出来").to_rgb8();
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut model = LayoutModel::load(&model_path, 2).expect("模型加载失败");

    let regions = model.detect(img.as_raw(), w, h, 0.5).expect("推理失败");
    eprintln!("区域数：{}", regions.len());
    for r in &regions {
        eprintln!(
            "  #{} {:<16} {:.3}  [{}, {}, {}, {}]",
            r.read_index, r.class_name, r.conf, r.bbox[0], r.bbox[1], r.bbox[2], r.bbox[3]
        );
    }
    assert!(regions.len() >= 10, "区域数偏少：{}", regions.len());
    assert!(regions.iter().any(|r| r.class_name == "doc_title"));
    assert!(regions.windows(2).all(|p| p[0].read_index < p[1].read_index));
}
