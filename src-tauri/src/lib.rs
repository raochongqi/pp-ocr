//! PP-OCRv6 外壳：Tauri 命令层。

#![allow(clippy::needless_pass_by_value)]

pub mod layout;
pub mod models;
pub mod ocr;

use std::path::PathBuf;

use base64::Engine as _;
use serde::Serialize;
use tauri::Manager;

use layout::{LayoutModel, Region};
use models::ModelKind;
use ocr::{OcrResult, OcrState};

/// 选中的图片：base64 预览 + 原始尺寸。
#[derive(Serialize)]
pub struct PickedImage {
    /// data:image/png;base64,... 用于 <img> 预览
    pub data_url: String,
    pub width: u32,
    pub height: u32,
    /// 源文件路径（Android 上是缓存副本）
    pub path: String,
}

/// 版面模型状态：后台预热，识别时只读。
#[derive(Default)]
pub struct LayoutState {
    model: std::sync::Mutex<Option<LayoutModel>>,
    phase: std::sync::Mutex<Option<LayoutPhase>>,
}

impl LayoutState {
    /**
     * 后台预热：复制模型（首次）并建好会话。
     *
     * @param app 应用句柄
     */
    pub fn warmup(&self, app: &tauri::AppHandle) {
        let started = std::time::Instant::now();
        self.set_phase(LayoutPhase::Loading);
        let source = models::ModelSource::from_app(app);
        let raw = match source.read(models::LAYOUT_MODEL) {
            Ok(raw) => raw,
            Err(e) => {
                eprintln!("版面模型读取失败：{e}");
                self.set_phase(LayoutPhase::Off);
                return;
            }
        };
        match LayoutModel::load_from_memory(&raw, 2) {
            Ok(model) => {
                if let Ok(mut guard) = self.model.lock() {
                    *guard = Some(model);
                }
                self.set_phase(LayoutPhase::Ready);
                eprintln!("[版面] 就绪 用时 {}", models::fmt_duration(started.elapsed()));
            }
            Err(e) => {
                eprintln!("版面模型加载失败：{e}");
                self.set_phase(LayoutPhase::Off);
            }
        }
    }

    fn set_phase(&self, phase: LayoutPhase) {
        if let Ok(mut guard) = self.phase.lock() {
            *guard = Some(phase);
        }
    }

    /// 当前阶段；预热还没开始时报 Loading。
    fn phase(&self) -> LayoutPhase {
        self.phase.lock().ok().and_then(|g| *g).unwrap_or(LayoutPhase::Loading)
    }

    /**
     * 跑一次版面分析。
     *
     * @param rgb 行优先 RGB 像素
     * @param width 图宽
     * @param height 图高
     * @returns 区域列表；模型未就绪时返回空表
     */
    fn detect(&self, rgb: &[u8], width: usize, height: usize) -> Vec<layout::Detection> {
        let Ok(mut guard) = self.model.lock() else {
            return Vec::new();
        };
        let Some(model) = guard.as_mut() else {
            return Vec::new();
        };
        match model.detect(rgb, width, height, 0.5) {
            Ok(found) => found,
            Err(e) => {
                eprintln!("版面分析跳过：{e}");
                Vec::new()
            }
        }
    }
}

/// 模型准备状态：识别引擎的阶段与版面模型阶段。
#[derive(serde::Serialize, Clone)]
pub struct AppPhase {
    /// 识别引擎阶段：idle / loading / ready / failed
    pub ocr: &'static str,
    /// 加载失败的原因（只有 ocr 为 failed 时有值），界面直接显示这一句
    pub ocr_error: Option<String>,
    /// 版面模型阶段
    pub layout: LayoutPhase,
}

/// 查询模型准备状态，供界面显示「加载模型中 / 加载失败 / 离线」。
///
/// 只读阶段快照，不碰引擎锁：这个命令跑在主线程上，绝不能被一轮加载或推理挡住。
#[tauri::command]
fn app_phase(ocr: tauri::State<'_, OcrState>, layout: tauri::State<'_, LayoutState>, model: String) -> AppPhase {
    let phase = ocr.phase(ModelKind::from_str(&model));
    AppPhase {
        ocr: phase.as_str(),
        ocr_error: phase.error().map(str::to_string),
        layout: layout.phase(),
    }
}

/// 让后端按前端当前选的档位准备识别引擎（可能要解压落盘并建图，几秒级）。
///
/// 异步命令：跑在异步运行时上，不占主线程，界面照常可交互；进度由前端轮询 app_phase。
/// 失败时返回可读原因，同时阶段置为 failed，两条路都能让用户看到。
#[tauri::command]
async fn warmup_model(app: tauri::AppHandle, state: tauri::State<'_, OcrState>, model: String) -> Result<(), String> {
    let kind = ModelKind::from_str(&model);
    let data = app_data(&app);
    state.ensure(kind, data.as_deref())
}

/// 应用数据目录（Android 上是私有目录）。
fn app_data(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().app_data_dir().ok()
}

/// 把一张 RGB 图编码成 PNG data URL。
fn to_data_url(rgb: &image::RgbImage) -> Result<String, String> {
    let mut png: Vec<u8> = Vec::new();
    image::DynamicImage::ImageRgb8(rgb.clone())
        .write_to(&mut std::io::Cursor::new(&mut png), image::ImageFormat::Png)
        .map_err(|e| e.to_string())?;
    Ok(format!(
        "data:image/png;base64,{}",
        base64::engine::general_purpose::STANDARD.encode(png)
    ))
}

/// 解码任意图片为 RGB。
fn load_rgb(path: &std::path::Path) -> Result<image::RgbImage, String> {
    image::open(path)
        .map_err(|e| format!("{}: {e}", path.display()))
        .map(|img| img.to_rgb8())
}

/// 弹系统文件选择器并把图读成预览。
#[tauri::command]
async fn pick_image(app: tauri::AppHandle) -> Result<Option<PickedImage>, String> {
    #[cfg(target_os = "android")]
    {
        let _ = &app;
        Err("Android 选图尚未接入".into())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = &app;
        let Some(path) = rfd::FileDialog::new()
            .add_filter("图片", &["png", "jpg", "jpeg", "bmp", "tif", "tiff", "webp"])
            .pick_file()
        else {
            return Ok(None);
        };
        let rgb = load_rgb(&path)?;
        Ok(Some(PickedImage {
            data_url: to_data_url(&rgb)?,
            width: rgb.width(),
            height: rgb.height(),
            path: path.to_string_lossy().into_owned(),
        }))
    }
}

/// 对指定路径的图片跑一次识别。
#[tauri::command]
async fn recognize(
    app: tauri::AppHandle,
    state: tauri::State<'_, OcrState>,
    path: String,
    model: String,
) -> Result<OcrResult, String> {
    let kind = ModelKind::from_str(&model);
    let data = app_data(&app);
    let rgb = load_rgb(std::path::Path::new(&path))?;
    state.recognize(kind, data.as_deref(), &rgb)
}

/// 直接对一张 data URL 图片跑识别（Android 相册/相机回来的数据走这条）。
#[tauri::command]
async fn recognize_data_url(
    app: tauri::AppHandle,
    state: tauri::State<'_, OcrState>,
    layout_state: tauri::State<'_, LayoutState>,
    data_url: String,
    model: String,
    layout: bool,
) -> Result<RecognizeOut, String> {
    let payload = data_url
        .split_once(',')
        .map(|(_, b)| b)
        .ok_or("data URL 格式不对")?;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(payload)
        .map_err(|e| e.to_string())?;
    let img = image::load_from_memory(&bytes).map_err(|e| e.to_string())?;
    let rgb = img.to_rgb8();

    // Android 上没有可直接给内核用的文件路径，先落盘到缓存目录
    let dir = app_data(&app).ok_or("拿不到应用数据目录")?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join("input.png");
    rgb.save(&path).map_err(|e| e.to_string())?;

    let kind = ModelKind::from_str(&model);
    let result = state.recognize(kind, Some(dir.as_path()), &rgb)?;

    // 版面分析：用户关掉或模型没就绪时，退回逐行列表，不影响识别本身
    let regions = if !layout {
        Vec::new()
    } else {
        let found = layout_state.detect(rgb.as_raw(), rgb.width() as usize, rgb.height() as usize);
        if found.is_empty() {
            Vec::new()
        } else {
            attach_regions(&found, &result.lines, rgb.width(), rgb.height())
        }
    };

    Ok(RecognizeOut {
        image: PickedImage {
            data_url: to_data_url(&rgb)?,
            width: rgb.width(),
            height: rgb.height(),
            path: path.to_string_lossy().into_owned(),
        },
        result,
        regions,
    })
}

/// 版面模型加载状态，给界面显示「准备中 / 就绪」。
#[derive(serde::Serialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
pub enum LayoutPhase {
    /// 后台正在复制或加载
    Loading,
    /// 已就绪
    Ready,
    /// 不可用（资源缺失或加载失败）
    Off,
}

/**
 * 设置状态栏与导航栏颜色，让系统栏跟随应用主题。
 *
 * 两条栏各有底色与图标亮度：关掉 edge-to-edge 之后它们由系统绘制，
 * 不再被 WebView 盖住，所以底色要让它们各自跟自己旁边的那一块对齐。
 *
 * @param status 状态栏 0xRRGGBB，与顶栏同色（否则顶部横一条色差）
 * @param nav 导航栏 0xRRGGBB，与页面底色同色
 * @param status_light 状态栏是否用深色图标（浅色底传 true）
 * @param nav_light 导航栏是否用深色图标
 */
#[tauri::command]
fn set_system_bars(status: u32, nav: u32, status_light: bool, nav_light: bool) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        let r = android::set_system_bars(status, nav, status_light, nav_light);
        if let Err(e) = &r {
            eprintln!("系统栏配色失败：{e}");
        }
        r
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (status, nav, status_light, nav_light);
        Ok(())
    }
}

#[cfg(target_os = "android")]
mod android {
    use jni::objects::{JClass, JObject, JValue};
    use jni::JNIEnv;

    /**
     * 调用主 Activity 暴露的静态方法改系统栏配色。
     *
     * @param status 状态栏 0xRRGGBB
     * @param nav 导航栏 0xRRGGBB
     * @param status_light 状态栏是否用深色图标
     * @param nav_light 导航栏是否用深色图标
     * @returns 调用失败时的错误描述
     */
    pub fn set_system_bars(status: u32, nav: u32, status_light: bool, nav_light: bool) -> Result<(), String> {
        let ctx = ndk_context::android_context();
        let vm = unsafe { jni::JavaVM::from_raw(ctx.vm().cast()) }.map_err(|e| e.to_string())?;
        let mut env = vm.attach_current_thread().map_err(|e| e.to_string())?;
        let ctx_obj = unsafe { JObject::from_raw(ctx.context().cast()) };
        match call(&mut env, ctx_obj, status, nav, status_light, nav_light) {
            Ok(()) => Ok(()),
            Err(e) => {
                // 把 Java 侧异常栈打到 logcat，便于定位
                env.exception_describe().ok();
                Err(e)
            }
        }
    }

    /**
     * 读系统栏压住内容的高度（CSS px），由 `MainActivity.systemInsetsCss()` 算。
     *
     * @returns 上 / 下两个方向的让位高度
     */
    pub fn system_insets() -> Result<super::SystemInsets, String> {
        let ctx = ndk_context::android_context();
        let vm = unsafe { jni::JavaVM::from_raw(ctx.vm().cast()) }.map_err(|e| e.to_string())?;
        let mut env = vm.attach_current_thread().map_err(|e| e.to_string())?;
        let loader = env
            .call_method(
                &unsafe { JObject::from_raw(ctx.context().cast()) },
                "getClassLoader",
                "()Ljava/lang/ClassLoader;",
                &[],
            )
            .and_then(|v| v.l())
            .map_err(|e| format!("取 ClassLoader：{e}"))?;
        let name = env
            .new_string("com.ppocr.shell.MainActivity")
            .map_err(|e| format!("构造类名：{e}"))?;
        let class = env
            .call_method(
                &loader,
                "loadClass",
                "(Ljava/lang/String;)Ljava/lang/Class;",
                &[JValue::Object(&name)],
            )
            .and_then(|v| v.l())
            .map_err(|e| format!("加载类：{e}"))?;
        let class = JClass::from(class);
        let array = env
            .call_static_method(class, "systemInsetsCss", "()[I", &[])
            .and_then(|v| v.l())
            .map_err(|e| format!("调用 systemInsetsCss：{e}"))?;
        let array = jni::objects::JIntArray::from(array);
        let len = env.get_array_length(&array).map_err(|e| e.to_string())? as usize;
        let mut buf = vec![0i32; len.max(4)];
        env.get_int_array_region(&array, 0, &mut buf[..len])
            .map_err(|e| e.to_string())?;
        Ok(super::SystemInsets {
            top: buf.first().copied().unwrap_or(0),
            bottom: buf.get(1).copied().unwrap_or(0),
            left: buf.get(2).copied().unwrap_or(0),
            right: buf.get(3).copied().unwrap_or(0),
        })
    }

    fn call(
        env: &mut JNIEnv<'_>,
        context: JObject<'_>,
        status: u32,
        nav: u32,
        status_light: bool,
        nav_light: bool,
    ) -> Result<(), String> {
        let loader = env
            .call_method(&context, "getClassLoader", "()Ljava/lang/ClassLoader;", &[])
            .and_then(|v| v.l())
            .map_err(|e| format!("取 ClassLoader：{e}"))?;
        let name = env
            .new_string("com.ppocr.shell.MainActivity")
            .map_err(|e| format!("构造类名：{e}"))?;
        let class = env
            .call_method(
                &loader,
                "loadClass",
                "(Ljava/lang/String;)Ljava/lang/Class;",
                &[JValue::Object(&name)],
            )
            .and_then(|v| v.l())
            .map_err(|e| format!("加载类：{e}"))?;

        let class = JClass::from(class);
        let opaque = |color: u32| (0xFF00_0000u32 | (color & 0x00FF_FFFF)) as i32;
        env.call_static_method(
            class,
            "setSystemBars",
            "(IIZZ)V",
            &[
                JValue::Int(opaque(status)),
                JValue::Int(opaque(nav)),
                JValue::Bool(u8::from(status_light)),
                JValue::Bool(u8::from(nav_light)),
            ],
        )
        .map(|_| ())
        .map_err(|e| format!("调用 setSystemBars：{e}"))
    }
}

/// 一次识别的完整回包：原图、文字行、版面分段。
#[derive(Serialize)]
pub struct RecognizeOut {
    pub image: PickedImage,
    pub result: OcrResult,
    /// 版面区域；空表表示没装版面模型
    pub regions: Vec<Region>,
}

/// 相邻且同类的正文区域合并成段落：上下间距小于行高的一半、横向有明显重叠。
///
/// @param regions 按阅读顺序排好的区域
/// @returns 合并后的区域，顺序沿用第一个成员
pub fn merge_paragraphs(regions: &[layout::Detection]) -> Vec<layout::Detection> {
    fn is_body(name: &str) -> bool {
        matches!(name, "text" | "content" | "reference_content" | "vertical_text")
    }

    let mut out: Vec<layout::Detection> = Vec::with_capacity(regions.len());
    for r in regions {
        let merged = out.last_mut().and_then(|prev| {
            if !is_body(prev.class_name) || !is_body(r.class_name) {
                return None;
            }
            let [px1, py1, px2, py2] = prev.bbox;
            let [cx1, cy1, cx2, cy2] = r.bbox;
            let line_h = (py2 - py1).min(cy2 - cy1).max(1) as f32;
            let gap = (cy1 - py2) as f32;
            let overlap = (px2.min(cx2) - px1.max(cx1)).max(0) as f32;
            let width = (px2 - px1).min(cx2 - cx1).max(1) as f32;
            // 行距小于一个字高就算同一段；再大通常是换段或换栏
            if gap >= 0.0 && gap < line_h && overlap > width * 0.5 {
                prev.bbox = [px1.min(cx1), py1.min(cy1), px2.max(cx2), py2.max(cy2)];
                Some(())
            } else {
                None
            }
        });
        if merged.is_none() {
            out.push(r.clone());
        }
    }
    out
}

/// 把文字行挂到版面区域上：按行中心点落在哪个区域，取面积最小的那个。
pub fn attach_regions(
    regions: &[layout::Detection],
    lines: &[ocr::Line],
    width: u32,
    height: u32,
) -> Vec<Region> {
    let paras = merge_paragraphs(regions);
    let mut out: Vec<Region> = paras
        .iter()
        .map(|d| Region {
            order: d.read_index,
            class: d.class_name.to_string(),
            x: d.bbox[0] as f32 / width.max(1) as f32,
            y: d.bbox[1] as f32 / height.max(1) as f32,
            w: (d.bbox[2] - d.bbox[0]) as f32 / width.max(1) as f32,
            h: (d.bbox[3] - d.bbox[1]) as f32 / height.max(1) as f32,
            lines: Vec::new(),
        })
        .collect();

    for (idx, line) in lines.iter().enumerate() {
        let cx = (line.x + line.w / 2.0) * width as f32;
        let cy = (line.y + line.h / 2.0) * height as f32;
        let mut best: Option<(usize, f32)> = None;
        for (ri, d) in paras.iter().enumerate() {
            let [x1, y1, x2, y2] = d.bbox;
            if cx >= x1 as f32 && cx <= x2 as f32 && cy >= y1 as f32 && cy <= y2 as f32 {
                let area = (x2 - x1) as f32 * (y2 - y1) as f32;
                if best.map_or(true, |(_, a)| area < a) {
                    best = Some((ri, area));
                }
            }
        }
        if let Some((ri, _)) = best {
            out[ri].lines.push(idx);
        }
    }

    out.retain(|r| !r.lines.is_empty());
    out.sort_by_key(|r| r.order);
    out
}

/**
 * 系统栏此刻压住内容的高度（CSS px）。
 *
 * 系统让位时是 0 / 0（Android ≤ 14，WebView 已被排在两条栏之间）；
 * Android 15 起 targetSdk ≥ 35 被强制 edge-to-edge，这两个数才是前端要让出的高度。
 */
#[derive(serde::Serialize, Clone, Copy)]
pub struct SystemInsets {
    pub top: i32,
    pub bottom: i32,
    pub left: i32,
    pub right: i32,
}

/// 读系统栏压住内容的高度；非 Android 恒为 0。
#[tauri::command]
fn system_insets() -> SystemInsets {
    #[cfg(target_os = "android")]
    {
        match android::system_insets() {
            Ok(insets) => insets,
            Err(e) => {
                eprintln!("读系统栏高度失败：{e}");
                SystemInsets { top: 0, bottom: 0, left: 0, right: 0 }
            }
        }
    }
    #[cfg(not(target_os = "android"))]
    {
        SystemInsets { top: 0, bottom: 0, left: 0, right: 0 }
    }
}

/// 前端当前是否能自己处理返回键（结果态 / 非导入页签时为真）。
static BACK_CONSUMABLE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

/// 应用句柄，供 Android 返回键回调往 WebView 发事件。
static APP_HANDLE: std::sync::OnceLock<tauri::AppHandle> = std::sync::OnceLock::new();

/// 前端告诉后端「现在按返回键我能处理」，Android 侧据此决定消费还是交给系统。
#[tauri::command]
fn set_back_consumable(consumable: bool) {
    BACK_CONSUMABLE.store(consumable, std::sync::atomic::Ordering::SeqCst);
}

/**
 * Android 返回键的 JNI 入口（由 `MainActivity.nativeBack` 调用）。
 *
 * 事件不能在按键分发的调用栈里同步投递：那一刻 WebView 正在派发这个按键，
 * 重入会让页面整屏变白（真机复现过）。这里另起一条线程发，调用方只拿布尔值。
 *
 * @returns 前端会处理返回 true（`app-back` 事件随后投递）；否则 false，由 Activity 交还系统
 */
#[cfg(target_os = "android")]
#[unsafe(no_mangle)]
pub extern "system" fn Java_com_ppocr_shell_MainActivity_nativeBack(
    _env: jni::JNIEnv,
    _this: jni::objects::JObject,
) -> jni::sys::jboolean {
    let consumed = BACK_CONSUMABLE.load(std::sync::atomic::Ordering::SeqCst);
    if consumed {
        if let Some(app) = APP_HANDLE.get().cloned() {
            std::thread::spawn(move || {
                let _ = tauri::Emitter::emit(&app, "app-back", ());
            });
        }
    }
    jni::sys::jboolean::from(consumed)
}

/// 启动期的接线：把模型来源装进识别状态。
///
/// 单独抽出来是为了能被测试盯住——漏了这一行，应用里两档模型都建不起来，
/// 而所有不经过 `run()` 的测试都还是绿的。
///
/// @param app 应用句柄
pub fn setup<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Result<(), Box<dyn std::error::Error>> {
    // 模型随应用资源分发：桌面是资源目录里的文件，安卓是 APK 里的 assets
    app.manage(OcrState::with_source(models::ModelSource::from_app(app)));
    Ok(())
}

/// 启动 Tauri 应用。
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(LayoutState::default())
        .setup(|app| {
            let _ = APP_HANDLE.set(app.handle().clone());
            setup(app.handle())?;
            // 模型与引擎都在后台准备，第一次识别不必等加载
            let for_layout = app.handle().clone();
            std::thread::spawn(move || {
                let state = for_layout.state::<LayoutState>();
                state.warmup(&for_layout);
            });
            // 识别引擎不在这里预热：用哪一档由前端在挂载时用 warmup_model 说明，
            // 后端不再假定「启动即轻量」——否则保存的是标准档时，界面永远等不到就绪。
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            pick_image,
            recognize,
            recognize_data_url,
            app_phase,
            warmup_model,
            set_system_bars,
            set_back_consumable,
            system_insets
        ])
        .run(tauri::generate_context!())
        .expect("Tauri 启动失败");
}