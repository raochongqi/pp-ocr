//! 识别引擎：常驻一个 OcrLite，串行处理请求。

use std::sync::Mutex;
use std::time::{Duration, Instant};

use ppocr_rs::{OcrLite, OcrOptions, TextBlock};
use serde::Serialize;

use crate::models::{self, ModelKind};

/// 一行识别结果。
#[derive(Serialize, Clone)]
pub struct Line {
    /// 阅读顺序序号，从 1 开始
    pub index: usize,
    pub text: String,
    /// 置信度 0..1
    pub score: f32,
    /// 归一化包围盒（相对图片宽高）
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

/// 一次识别的完整结果。
#[derive(Serialize)]
pub struct OcrResult {
    pub lines: Vec<Line>,
    pub elapsed_ms: u64,
    pub width: u32,
    pub height: u32,
}

/// 引擎准备到哪一步。
///
/// 界面靠它区分「还在加载」「已就绪」「加载失败」——三者不能共用一句话，
/// 否则用户看到的就是「一直加载中」，成没成功都不知道。
#[derive(Clone, PartialEq, Eq, Debug)]
pub enum OcrPhase {
    /// 还没为这个档位准备过
    Idle,
    /// 正在解压、落盘或建图
    Loading,
    /// 可用
    Ready,
    /// 建引擎失败，附原因
    Failed(String),
}

impl OcrPhase {
    /// 回包用的阶段名，前端按它分支。
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Idle => "idle",
            Self::Loading => "loading",
            Self::Ready => "ready",
            Self::Failed(_) => "failed",
        }
    }

    /// 失败原因；其它阶段为 None。
    pub fn error(&self) -> Option<&str> {
        match self {
            Self::Failed(reason) => Some(reason),
            _ => None,
        }
    }
}

/// 引擎状态：目标档位 + 阶段。只存数据，加载动作在 OcrState 里。
struct EngineStatus {
    kind: ModelKind,
    phase: OcrPhase,
    /// 每发起一次加载 +1；结果回写前比对，过期的那次丢弃
    generation: u64,
}

impl EngineStatus {
    fn new() -> Self {
        Self {
            kind: ModelKind::Tiny,
            phase: OcrPhase::Idle,
            generation: 0,
        }
    }

    /// 目标档位此刻的阶段；问的是别的档位就是「还没开始」。
    fn phase_of(&self, kind: ModelKind) -> OcrPhase {
        if self.kind == kind {
            self.phase.clone()
        } else {
            OcrPhase::Idle
        }
    }

    /// 目标档位是否已可用。
    fn ready(&self, kind: ModelKind) -> bool {
        self.kind == kind && self.phase == OcrPhase::Ready
    }

    /// 记下「开始为目标档位加载」，返回本次代数。
    fn begin(&mut self, kind: ModelKind) -> u64 {
        self.kind = kind;
        self.phase = OcrPhase::Loading;
        self.generation += 1;
        self.generation
    }

    /// 加载成功；代数过期（期间又发起了新加载）则丢弃并返回 false。
    fn commit(&mut self, generation: u64) -> bool {
        if generation != self.generation {
            return false;
        }
        self.phase = OcrPhase::Ready;
        true
    }

    /// 加载失败，留下原因；代数过期则丢弃并返回 false。
    fn fail(&mut self, generation: u64, reason: String) -> bool {
        if generation != self.generation {
            return false;
        }
        self.phase = OcrPhase::Failed(reason);
        true
    }
}

struct Engine {
    kind: ModelKind,
    inner: OcrLite,
    /// 这个引擎第一次推理用掉多久：推理前要备好内存与线程，明显慢于后续
    first_inference_ms: Option<u64>,
}

impl Engine {
    fn new(kind: ModelKind, inner: OcrLite) -> Self {
        Self {
            kind,
            inner,
            first_inference_ms: None,
        }
    }
}

/// 全局引擎，切换模型时重建。
///
/// 状态与引擎分开存：读状态只锁状态、不碰引擎锁，所以界面反复问也不会被
/// 一轮推理或一次加载挡住。
pub struct OcrState {
    engine: Mutex<Option<Engine>>,
    status: Mutex<EngineStatus>,
    /// 加载串行化：同一时间只建一个引擎，免两次解压互相覆盖
    loading: Mutex<()>,
    /// 模型字节来源；应用启动时注入资源来源，测试注入目录
    source: Mutex<Option<models::ModelSource>>,
}

impl Default for OcrState {
    fn default() -> Self {
        Self {
            engine: Mutex::new(None),
            status: Mutex::new(EngineStatus::new()),
            loading: Mutex::new(()),
            source: Mutex::new(None),
        }
    }
}

impl OcrState {
    /**
     * 指定模型字节的来源。
     *
     * @param source 应用资源（运行期）或目录（测试）
     * @returns 建好来源的状态
     */
    pub fn with_source(source: models::ModelSource) -> Self {
        let state = Self::default();
        if let Ok(mut guard) = state.source.lock() {
            *guard = Some(source);
        }
        state
    }

    /// 是否已经注入过模型来源。启动接线漏了的话，这里是 false。
    pub fn has_source(&self) -> bool {
        self.source.lock().map(|guard| guard.is_some()).unwrap_or(false)
    }

    /// 取一份来源副本；没注入过时为 None。
    fn source_snapshot(&self) -> Option<models::ModelSource> {
        self.source.lock().ok().and_then(|guard| guard.clone())
    }
}

/**
 * 建一个识别引擎。
 *
 * 每一步单独计时并打一行日志（Android 上走 logcat 的 RustStdoutStderr）：
 * 切换模型到底慢在哪一步，看日志就够，不用猜。
 *
 * @param kind 模型档位
 * @param app_data 应用数据目录，模型缺失时会先落盘随包分发的模型
 * @param source 模型字节来源
 * @returns 可用的引擎
 */
fn load_engine(
    kind: ModelKind,
    app_data: Option<&std::path::Path>,
    source: Option<&models::ModelSource>,
) -> Result<Engine, String> {
    let started = Instant::now();

    let mut saved = Duration::ZERO;
    if let Some(dir) = app_data {
        let source = source.ok_or("模型来源未初始化")?;
        let step = Instant::now();
        models::ensure_bundled(dir, kind, source)?;
        saved = step.elapsed();
    }

    let step = Instant::now();
    let files = models::locate(kind, app_data)?;
    let located = step.elapsed();

    let mut ocr = OcrLite::new();
    let step = Instant::now();
    ocr.init_models_no_angle(
        files.det.to_string_lossy().as_ref(),
        files.rec.to_string_lossy().as_ref(),
        files.dict.to_string_lossy().as_ref(),
        4,
    )
    .map_err(|e| format!("{}模型加载失败：{e}", kind.label()))?;
    let graphs = step.elapsed();

    eprintln!(
        "[模型] {} 就绪 合计 {}（落盘 {} / 定位 {} / 图加载 {}）",
        kind.label(),
        models::fmt_duration(started.elapsed()),
        models::fmt_duration(saved),
        models::fmt_duration(located),
        models::fmt_duration(graphs),
    );
    Ok(Engine::new(kind, ocr))
}

impl OcrState {
    /// 目标档位准备到哪一步。只读状态，不碰引擎锁。
    pub fn phase(&self, kind: ModelKind) -> OcrPhase {
        match self.status.lock() {
            Ok(status) => status.phase_of(kind),
            Err(_) => OcrPhase::Failed("模型状态锁已损坏".into()),
        }
    }

    /// 目标档位的引擎是否已就绪。
    pub fn is_ready(&self, kind: ModelKind) -> bool {
        match self.status.lock() {
            Ok(status) => status.ready(kind),
            Err(_) => false,
        }
    }

    /// 当前的目标档位（界面要的那一档）。
    fn target_kind(&self) -> Option<ModelKind> {
        self.status.lock().ok().map(|status| status.kind)
    }

    /// 把这次尝试记成失败，让界面有话说（锁坏了就只能靠 phase() 兜底）。
    fn mark_failed(&self, kind: ModelKind, reason: &str) {
        if let Ok(mut status) = self.status.lock() {
            let generation = status.begin(kind);
            status.fail(generation, reason.to_string());
        }
    }

    /// 手上这个引擎的档位。
    fn engine_kind(&self) -> Option<ModelKind> {
        self.engine.lock().ok().and_then(|guard| guard.as_ref().map(|e| e.kind))
    }

    /**
     * 手上已有目标档位的引擎就认领它，把阶段标成就绪。
     *
     * 覆盖一种边角：为 B 档加载失败后引擎还停在 A 档，用户切回 A 时不必重建。
     *
     * @param kind 目标档位
     * @returns 是否已经可以直接用
     */
    fn adopt_engine(&self, kind: ModelKind) -> bool {
        if self.engine_kind() != Some(kind) {
            return false;
        }
        if let Ok(mut status) = self.status.lock() {
            let generation = status.begin(kind);
            status.commit(generation);
        }
        true
    }

    /**
     * 确保目标档位的引擎可用：已就绪直接返回，否则同步建一个。
     *
     * 一次加载要解压 20 MB 上下并建两张图，只许在后台线程上调（Tauri 的 async
     * 命令跑在异步运行时上），不要在主线程调。
     *
     * @param kind 模型档位
     * @param app_data 应用数据目录
     * @returns 建好了 Ok；否则带上可读原因，界面直接显示这一句
     */
    pub fn ensure(&self, kind: ModelKind, app_data: Option<&std::path::Path>) -> Result<(), String> {
        // 用户连点换档时会被更晚的一次超越：重来一次，最多三次
        for _ in 0..3 {
            if self.adopt_engine(kind) {
                return Ok(());
            }

            let _serial = match self.loading.lock() {
                Ok(guard) => guard,
                Err(_) => {
                    // 锁中毒也要给出终止态，不能把界面晾在「加载中」
                    self.mark_failed(kind, "模型加载锁已损坏");
                    return Err("模型加载锁已损坏".to_string());
                }
            };

            // 等锁期间可能已经被别的调用建好了
            if self.adopt_engine(kind) {
                return Ok(());
            }

            let generation = match self.status.lock() {
                Ok(mut status) => status.begin(kind),
                Err(_) => return Err("模型状态锁已损坏".to_string()),
            };

            match load_engine(kind, app_data, self.source_snapshot().as_ref()) {
                Ok(engine) => {
                    let current = self.status.lock().ok().map(|status| status.generation);
                    match current {
                        Some(seen) if seen == generation => {
                            match self.engine.lock() {
                                Ok(mut guard) => *guard = Some(engine),
                                Err(_) => {
                                    self.mark_failed(kind, "引擎锁已损坏");
                                    return Err("引擎锁已损坏".to_string());
                                }
                            }
                            if let Ok(mut status) = self.status.lock() {
                                status.commit(generation);
                            }
                            return Ok(());
                        }
                        Some(_) => {
                            // 代数过期：目标档位已经换走就让路，别按旧档位重来把新状态覆盖回去
                            if self.target_kind() != Some(kind) {
                                return Ok(());
                            }
                            // 同一档位被别人重开过，再来一次
                            continue;
                        }
                        None => {
                            self.mark_failed(kind, "模型状态锁已损坏");
                            return Err("模型状态锁已损坏".to_string());
                        }
                    }
                }
                Err(reason) => {
                    let fresh = match self.status.lock() {
                        Ok(mut status) => status.fail(generation, reason.clone()),
                        Err(_) => false,
                    };
                    if !fresh {
                        if self.target_kind() != Some(kind) {
                            return Ok(());
                        }
                        continue;
                    }
                    return Err(reason);
                }
            }
        }
        Err("模型切换过于频繁，请稍后再试".to_string())
    }

    /// 识别一张已解码的图；目标档位的引擎还没好就先建（见 ensure）。
    ///
    /// # Errors
    /// 模型加载失败或内核报错时返回错误字符串。
    pub fn recognize(
        &self,
        kind: ModelKind,
        app_data: Option<&std::path::Path>,
        rgb: &image::RgbImage,
    ) -> Result<OcrResult, String> {
        // 识别必须用调用方指定的档位：切档后立刻识别，不能拿手上正好有的那个凑合
        self.ensure(kind, app_data)?;

        let mut guard = self.engine.lock().map_err(|_| "引擎锁已损坏".to_string())?;
        let engine = guard.as_mut().ok_or("引擎未就绪")?;
        if engine.kind != kind {
            return Err(format!("引擎档位不是{}，请重试", kind.label()));
        }
        let started = Instant::now();
        let result = engine
            .inner
            .detect_with_options(rgb, 50, 960, 0.5, 0.3, 1.6, false, false, OcrOptions::default())
            .map_err(|e| e.to_string())?;

        if engine.first_inference_ms.is_none() {
            engine.first_inference_ms = Some(started.elapsed().as_millis() as u64);
            eprintln!(
                "[模型] {} 首帧推理 {}",
                kind.label(),
                models::fmt_duration(started.elapsed())
            );
        }

        Ok(OcrResult {
            lines: lines_from_blocks(&result.text_blocks, rgb.width(), rgb.height()),
            elapsed_ms: started.elapsed().as_millis() as u64,
            width: rgb.width(),
            height: rgb.height(),
        })
    }
}

/**
 * 把内核返回的文字块整理成界面的行：归一化坐标 → 阅读顺序 → 从 1 编号。
 *
 * 三步绑在一个函数里是为了只有一个装配点：排序、编号不会再是 `recognize` 里一行可以被
 * 默默删掉的裸语句。真正的兜底是测试而不是编译器——把 `recognize` 的调用换成空表照样能
 * 编译，只有 `识别整条链会把文字块整理成行` 会红（它需要 `resources/models`，缺件时跳过）。
 *
 * @param blocks 内核输出；角点少于 4 个的块丢弃（无法归一化）
 * @param width 原图宽（像素）
 * @param height 原图高（像素）
 * @returns 按阅读顺序排好、`index` 从 1 连续编号的行
 */
fn lines_from_blocks(blocks: &[TextBlock], width: u32, height: u32) -> Vec<Line> {
    let (fw, fh) = (width.max(1) as f32, height.max(1) as f32);
    let mut lines: Vec<Line> = blocks
        .iter()
        .filter(|b| b.box_points.len() >= 4)
        .map(|b| {
            let xs: Vec<f32> = b.box_points.iter().map(|p| p.x as f32).collect();
            let ys: Vec<f32> = b.box_points.iter().map(|p| p.y as f32).collect();
            let min_x = xs.iter().cloned().fold(f32::MAX, f32::min);
            let max_x = xs.iter().cloned().fold(f32::MIN, f32::max);
            let min_y = ys.iter().cloned().fold(f32::MAX, f32::min);
            let max_y = ys.iter().cloned().fold(f32::MIN, f32::max);
            Line {
                index: 0,
                text: b.text.clone(),
                score: b.text_score,
                x: min_x / fw,
                y: min_y / fh,
                w: (max_x - min_x) / fw,
                h: (max_y - min_y) / fh,
            }
        })
        .collect();

    reading_order(&mut lines);
    for (i, line) in lines.iter_mut().enumerate() {
        line.index = i + 1;
    }
    lines
}

/// 一行的纵向中心（归一化坐标）。
fn center_y(line: &Line) -> f32 {
    line.y + line.h / 2.0
}

/**
 * 按阅读顺序重排：先按纵向中心分带，带内按横坐标。
 *
 * 分带口径（用户 2026-12-14T09:0x 裁定 A）：按中心纵坐标升序扫一遍，逐条与**所在带的
 * 代表行**（该带的第一条）比，`|Δ中心y| ≤ (行高 + 代表行高)/4` 即同带，否则开新带。
 * 带号是每行自己的一个数，所以「是不是同一行」不再取决于比较的双方。
 *
 * 旧实现把这个门槛算成 `(h_a + h_b)/4`，于是出现 A 与 B 同带、B 与 C 同带、A 与 C
 * 却跨带：比较函数不满足全序，`sort_by` 会以 `user-provided comparison function does
 * not correctly implement a total order` panic；release 是 `panic = "abort"`，用户看到
 * 的就是识别到一半应用直接消失（真机 crash buffer 的 Abort message 就是这一句）。
 *
 * 所有比较都走 `f32::total_cmp`：它是全序，NaN 也有确定位置，排序器不会再检出违例。
 *
 * @param lines 待重排的行；原地按阅读顺序排列，`index` 由调用方重编号
 */
fn reading_order(lines: &mut [Line]) {
    if lines.len() < 2 {
        return;
    }

    // 1) 按中心纵坐标升序，作为聚带的扫描顺序（同一中心再按横坐标，键仍来自单行）
    let mut scan: Vec<usize> = (0..lines.len()).collect();
    scan.sort_by(|&a, &b| {
        center_y(&lines[a])
            .total_cmp(&center_y(&lines[b]))
            .then_with(|| lines[a].x.total_cmp(&lines[b].x))
    });

    // 2) 贪心聚带：逐条与所在带的代表行比，超出半个行高就开新带
    let mut band = vec![0usize; lines.len()];
    let mut current = 0usize;
    let mut representative = scan[0];
    for &i in &scan {
        let limit = (lines[i].h + lines[representative].h) / 4.0;
        let far = (center_y(&lines[i]) - center_y(&lines[representative])).abs();
        // 写成 `!(far <= limit)` 而不是 `far > limit`：NaN 时按「不同带」处理，
        // 同带与不同带只有两种结果，不存在第三种判定
        if !(far <= limit) {
            current += 1;
            representative = i;
        }
        band[i] = current;
    }

    // 3) 带间按带号、带内按横坐标：两个键都来自单行，全序
    let mut order: Vec<usize> = (0..lines.len()).collect();
    order.sort_by(|&a, &b| band[a].cmp(&band[b]).then_with(|| lines[a].x.total_cmp(&lines[b].x)));

    // 4) 按新顺序写回；Line 很小，克隆比在这里搬所有权清楚
    let sorted: Vec<Line> = order.iter().map(|&i| lines[i].clone()).collect();
    for (dst, src) in lines.iter_mut().zip(sorted) {
        *dst = src;
    }
}

#[cfg(test)]
mod tests {
    use super::{lines_from_blocks, reading_order, EngineStatus, Line, OcrPhase};
    use crate::models::ModelKind;
    use ppocr_rs::{Point, TextBlock};

    /// 没为某档准备过时，问它就是「还没开始」，不是「失败」也不是「就绪」。
    #[test]
    fn 未准备的档位报未开始() {
        let status = EngineStatus::new();
        assert_eq!(status.phase_of(ModelKind::Small), OcrPhase::Idle);
        assert!(!status.ready(ModelKind::Small));
    }

    /// 开始加载后是「加载中」，成功后同一档位才是「就绪」。
    #[test]
    fn 加载中到就绪只对目标档位生效() {
        let mut status = EngineStatus::new();
        let generation = status.begin(ModelKind::Small);
        assert_eq!(status.phase_of(ModelKind::Small), OcrPhase::Loading);
        assert!(!status.ready(ModelKind::Small));

        assert!(status.commit(generation));
        assert_eq!(status.phase_of(ModelKind::Small), OcrPhase::Ready);
        assert!(status.ready(ModelKind::Small));
        // 另一个档位不受影响
        assert_eq!(status.phase_of(ModelKind::Tiny), OcrPhase::Idle);
        assert!(!status.ready(ModelKind::Tiny));
    }

    /// 失败必须留下原因，界面靠它说话；失败不算就绪。
    #[test]
    fn 失败留下原因且不算就绪() {
        let mut status = EngineStatus::new();
        let generation = status.begin(ModelKind::Small);
        assert!(status.fail(generation, "解压 rec.onnx 失败：磁盘满".to_string()));

        let phase = status.phase_of(ModelKind::Small);
        assert_eq!(phase, OcrPhase::Failed("解压 rec.onnx 失败：磁盘满".to_string()));
        assert_eq!(phase.error(), Some("解压 rec.onnx 失败：磁盘满"));
        assert!(!status.ready(ModelKind::Small));
    }

    /// 换档回已就绪的档位时，状态要跟着目标档位走，不能还报旧档位就绪。
    #[test]
    fn 换档后旧档位不再报就绪() {
        let mut status = EngineStatus::new();
        let tiny = status.begin(ModelKind::Tiny);
        assert!(status.commit(tiny));

        status.begin(ModelKind::Small);
        assert!(!status.ready(ModelKind::Tiny));
        assert_eq!(status.phase_of(ModelKind::Tiny), OcrPhase::Idle);
    }

    /// 过期的那次加载不许覆盖最新档位的状态（连点「标准→轻量」时小档后到）。
    #[test]
    fn 过期的加载结果被丢弃() {
        let mut status = EngineStatus::new();
        let old = status.begin(ModelKind::Small);
        let latest = status.begin(ModelKind::Tiny);

        assert!(!status.commit(old), "过期代数不该被采用");
        assert!(!status.fail(old, "小档加载失败".to_string()));
        assert_eq!(status.phase_of(ModelKind::Tiny), OcrPhase::Loading);
        assert_eq!(status.phase_of(ModelKind::Small), OcrPhase::Idle);

        assert!(status.commit(latest));
        assert!(status.ready(ModelKind::Tiny));
        assert_eq!(status.phase_of(ModelKind::Small), OcrPhase::Idle);
    }

    /// 造一行：横坐标 x、纵向中心 cy、行高 h（都是归一化坐标）。
    fn line(text: &str, x: f32, cy: f32, h: f32) -> Line {
        Line {
            index: 0,
            text: text.to_string(),
            score: 1.0,
            x,
            y: cy - h / 2.0,
            w: 0.1,
            h,
        }
    }

    /// 取出排好序的文字，便于逐条断言。
    fn texts(lines: &[Line]) -> Vec<String> {
        lines.iter().map(|l| l.text.clone()).collect()
    }

    /// 造一个内核文字块：像素包围盒 (x1, y1) 左上、(x2, y2) 右下。
    fn block(text: &str, x1: u32, y1: u32, x2: u32, y2: u32) -> TextBlock {
        TextBlock {
            box_points: vec![
                Point { x: x1, y: y1 },
                Point { x: x2, y: y1 },
                Point { x: x2, y: y2 },
                Point { x: x1, y: y2 },
            ],
            box_score: 0.9,
            angle_index: 0,
            angle_score: 0.9,
            text: text.to_string(),
            text_score: 0.9,
            words: Vec::new(),
        }
    }

    /// 整条整理链：像素框 → 归一化 → 阅读顺序 → 从 1 编号。
    ///
    /// 这组几何同样是「混合行高」，旧比较器在这上面不满足全序；这里再把三件事一起钉住：
    /// 顺序、`index` 按最终顺序连续（不是按框顺序）、归一化取的是框的左上角。
    #[test]
    fn 文字块整理成行且按阅读顺序编号() {
        let blocks = vec![
            block("上层-左", 250, 0, 350, 50),
            block("上层-右", 125, 22, 225, 72),
            block("下一带", 0, 45, 100, 95),
        ];
        let lines = lines_from_blocks(&blocks, 1000, 1000);

        assert_eq!(texts(&lines), vec!["上层-右", "上层-左", "下一带"]);
        assert_eq!(lines.iter().map(|l| l.index).collect::<Vec<_>>(), vec![1, 2, 3]);
        assert!((lines[0].x - 0.125).abs() < 1e-6, "x 应当来自框左上角归一化：{}", lines[0].x);
        assert!((lines[0].y - 0.022).abs() < 1e-6, "y 应当来自框左上角归一化：{}", lines[0].y);
    }


    /// 一页「像文字的横条」：白底若干黑条。用它就能在**没有任何图片文件**的情况下
    /// 跑通整条识别链（模型随包分发但被 gitignore，见下一条的跳过口径）。
    fn synthetic_page() -> image::RgbImage {
        let (w, h) = (900u32, 1200u32);
        let mut img = image::RgbImage::from_pixel(w, h, image::Rgb([255, 255, 255]));
        for row in 0..8u32 {
            let y0 = 40 + row * 140;
            for seg in 0..6u32 {
                let x0 = 40 + seg * 130;
                for x in x0..(x0 + 100) {
                    for y in y0..(y0 + 30) {
                        img.put_pixel(x, y, image::Rgb([20, 20, 20]));
                    }
                }
            }
        }
        img
    }

    /// 整条识别链自测：`recognize` 少调一步 `lines_from_blocks`，这里就是 0 行。
    ///
    /// 需要 `src-tauri/resources/models`（随包分发的模型，不进 git）。缺模型时跳过——
    /// 与 `tests/layout.rs` 同一口径：以「环境缺件」为由跳过，不假装通过。
    #[test]
    fn 识别整条链会把文字块整理成行() {
        let root = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("resources/models");
        let dir = root.join(ModelKind::Tiny.dir_name());
        // 三件缺一就没法跑：只查 det.onnx 的话，缺 rec/dict 时会在 recognize 里 panic，
        // 而那是「环境缺件」不是本支坏了，同样按跳过处理
        let complete = ["det.onnx", "rec.onnx", "dict.bin"].iter().all(|n| dir.join(n).exists());
        if !complete {
            eprintln!("跳过：resources/models/{} 不齐（模型不进 git）", ModelKind::Tiny.dir_name());
            return;
        }
        let work = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target/test-models/wiring");
        let _ = std::fs::remove_dir_all(&work);
        std::fs::create_dir_all(&work).expect("建测试目录");

        let state = super::OcrState::with_source(crate::models::ModelSource::Dir(root));
        let out = state.recognize(ModelKind::Tiny, Some(&work), &synthetic_page()).expect("识别");

        assert!(
            out.lines.len() >= 3,
            "行数太少：{}——recognize 里是不是漏了 lines_from_blocks？",
            out.lines.len()
        );
        let indexes: Vec<usize> = out.lines.iter().map(|l| l.index).collect();
        assert_eq!(indexes, (1..=out.lines.len()).collect::<Vec<_>>(), "index 必须按最终顺序从 1 连续");
    }

    /// 角点不足 4 个的块没法归一化，必须丢掉而不是让它带崩整张图。
    #[test]
    fn 角点不足的块被丢弃() {
        let mut odd = block("残缺", 10, 10, 20, 20);
        odd.box_points.truncate(3);
        let lines = lines_from_blocks(&[odd, block("正常", 10, 30, 20, 40)], 100, 100);
        assert_eq!(texts(&lines), vec!["正常"]);
    }

    /// 混合行高（这正是真机崩掉的那种版面）：分带门槛依赖双方行高时，A~B（中心差
    /// 0.0225）、B~C（0.0225）都落在门槛 (0.05+0.05)/4 = 0.025 内走去比横坐标，而 A 与 C
    /// 差 0.045 超出门槛改去比纵坐标 → 结论自相矛盾，不是全序。旧实现在这组 7×3 = 21 行
    /// 上必定 abort（真实语料实测：18 行不崩、21 行必崩）；新实现必须给出确定顺序：每组
    /// 里「中心 0 的 x=0.25」与「中心 0.0225 的 x=0.125」同带 → 按 x 升序，中心 0.045 的
    /// 行超出自己那一带的门槛，另开一带。
    #[test]
    fn 混合行高的行不会触发全序违例() {
        let mut lines = Vec::new();
        for g in 0..7 {
            let base = g as f32 * 0.1;
            lines.push(line(&format!("{g}-低"), 0.25, base, 0.05));
            lines.push(line(&format!("{g}-中"), 0.125, base + 0.0225, 0.05));
            lines.push(line(&format!("{g}-高"), 0.0, base + 0.045, 0.05));
        }

        reading_order(&mut lines);

        let mut expected = Vec::new();
        for g in 0..7 {
            expected.push(format!("{g}-中"));
            expected.push(format!("{g}-低"));
            expected.push(format!("{g}-高"));
        }
        assert_eq!(texts(&lines), expected);
    }

    /// 单列等高：带间按纵坐标，从上到下。
    #[test]
    fn 单列自上而下() {
        let mut lines = vec![line("三", 0.1, 0.5, 0.05), line("一", 0.1, 0.1, 0.05), line("二", 0.1, 0.3, 0.05)];
        reading_order(&mut lines);
        assert_eq!(texts(&lines), vec!["一", "二", "三"]);
    }

    /// 同一排的两栏（中心一样）：同带内按横坐标，左先右后——这是旧实现的既有口径。
    #[test]
    fn 同排两栏按横坐标从左到右() {
        let mut lines = vec![line("右", 0.5, 0.2, 0.08), line("左", 0.1, 0.2, 0.08)];
        reading_order(&mut lines);
        assert_eq!(texts(&lines), vec!["左", "右"]);
    }

    /// 退化框（行高 0，门槛也算成 0）不许把排序搞崩：仍要给出确定顺序、一行不丢。
    #[test]
    fn 零高行也排得下去() {
        let mut lines = vec![line("B", 0.3, 0.4, 0.0), line("A", 0.1, 0.4, 0.0)];
        reading_order(&mut lines);
        assert_eq!(texts(&lines), vec!["A", "B"]);
    }
}
