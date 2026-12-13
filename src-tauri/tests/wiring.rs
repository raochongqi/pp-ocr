//! 启动接线自测：没有这一行，应用里两档模型都建不起来，而其它测试全是绿的。

use ocr_tauri_lib::ocr::OcrState;
use tauri::Manager as _;

/// 启动期必须把「模型来自应用资源」装进状态。
#[test]
fn setup_installs_model_source() {
    let app = tauri::test::mock_app();
    ocr_tauri_lib::setup(app.handle()).expect("启动接线不该失败");

    let state = app.state::<OcrState>();
    assert!(state.has_source(), "setup 没有把模型来源装进 OcrState");
}
