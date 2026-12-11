//! 版面分析：PP-DocLayoutV4，输出按阅读顺序排列的区域。
//!
//! 模型只接受内容部署格式（`image` / `im_shape` / `scale_factor` 三输入，五个输出），
//! 预处理与后处理沿用 `pp-doclayoutv4` crate 的实现，保证与 PaddleX 的解码结果一致。

mod post;
mod resize;

use std::path::Path;

use ort::session::builder::GraphOptimizationLevel;
use ort::session::Session;
use ort::value::Tensor;

pub use resize::S;

/// 25 个版面类别，下标即模型输出的类别 id。
pub const LABELS: [&str; 25] = [
    "abstract",
    "algorithm",
    "aside_text",
    "chart",
    "content",
    "display_formula",
    "doc_title",
    "figure_title",
    "footer",
    "footer_image",
    "footnote",
    "formula_number",
    "header",
    "header_image",
    "image",
    "inline_formula",
    "number",
    "paragraph_title",
    "reference",
    "reference_content",
    "seal",
    "table",
    "text",
    "vertical_text",
    "vision_footnote",
];

/// 一个版面区域，坐标是页面像素。
#[derive(Debug, Clone)]
pub struct Detection {
    /// 阅读顺序，从 1 开始
    pub read_index: usize,
    /// 类别 id
    pub class: i64,
    /// 类别名
    pub class_name: &'static str,
    /// 置信度 0..1
    pub conf: f32,
    /// 轴对齐包围盒 x1, y1, x2, y2
    pub bbox: [i64; 4],
    /// 模型给出的四点框（页面像素）
    pub quad: [[f64; 2]; 4],
}

/// 回包里的版面区域：归一化坐标 + 落在其中的文字行下标。
#[derive(serde::Serialize, Clone)]
pub struct Region {
    /// 阅读顺序，从 1 开始
    pub order: usize,
    /// 类别名，例如 text / doc_title / table
    pub class: String,
    /// 归一化包围盒
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
    /// 归到该区域的文字行下标（对应 OcrResult.lines）
    pub lines: Vec<usize>,
}

/// 模型的输出格式：官方部署包与社区的 int8 转换包接口不同。
#[derive(Clone, Copy, PartialEq, Eq)]
enum Format {
    /// 官方部署格式：三输入，输出 det/num/qi/rel/roor
    Deploy,
    /// transformers 导出格式：单输入 pixel_values，输出各类 logits 与归一化四边形
    Transformers,
}

/// 常驻的版面模型。
pub struct LayoutModel {
    session: Session,
    format: Format,
}

/// transformers 格式的 query 数。
const QUERIES: usize = 300;

impl LayoutModel {
    /**
     * 载入 ONNX 模型并建立会话。
     *
     * @param path 模型文件路径
     * @param threads 推理线程数，0 表示用运行库默认值
     * @returns 模型句柄，失败时给出可读的错误
     */
    pub fn load(path: &Path, threads: usize) -> Result<Self, String> {
        let session = Self::builder(threads)?
            .commit_from_file(path)
            .map_err(|e| format!("版面模型加载失败：{e}"))?;
        Self::from_session(session)
    }

    /**
     * 直接从内存里的 ONNX 字节建会话，随包分发的模型走这条，不需要落盘。
     *
     * @param bytes 模型文件内容
     * @param threads 推理线程数，0 表示用运行库默认值
     * @returns 模型句柄，失败时给出可读的错误
     */
    pub fn load_from_memory(bytes: &[u8], threads: usize) -> Result<Self, String> {
        let session = Self::builder(threads)?
            .commit_from_memory(bytes)
            .map_err(|e| format!("版面模型加载失败：{e}"))?;
        Self::from_session(session)
    }

    /**
     * 建会话构建器：统一优化级别与线程数。
     *
     * @param threads 推理线程数，0 表示不指定
     * @returns 已配置好的构建器
     */
    fn builder(threads: usize) -> Result<ort::session::builder::SessionBuilder, String> {
        let builder = Session::builder()
            .map_err(|e| e.to_string())?
            .with_optimization_level(GraphOptimizationLevel::Level3)
            .map_err(|e| e.to_string())?
            .with_inter_threads(1)
            .map_err(|e| e.to_string())?;
        if threads > 0 {
            builder
                .with_intra_threads(threads)
                .map_err(|e| e.to_string())
        } else {
            Ok(builder)
        }
    }

    /**
     * 用输入名判断导出格式并包成模型。
     *
     * @param session 已建好的会话
     * @returns 模型句柄；接口不认识时报错
     */
    fn from_session(session: Session) -> Result<Self, String> {
        let format = if session.inputs.iter().any(|i| i.name == "image") {
            Format::Deploy
        } else if session.inputs.iter().any(|i| i.name == "pixel_values") {
            Format::Transformers
        } else {
            return Err("无法识别的版面模型接口".to_string());
        };
        Ok(Self { session, format })
    }

    /**
     * 对一页 RGB 图做版面分析。
     *
     * @param rgb 行优先 RGB 像素
     * @param width 图宽（像素）
     * @param height 图高（像素）
     * @param conf 置信度阈值
     * @returns 按阅读顺序排列的区域，无任何区域时为空表
     */
    pub fn detect(
        &mut self,
        rgb: &[u8],
        width: usize,
        height: usize,
        conf: f32,
    ) -> Result<Vec<Detection>, String> {
        if width == 0 || height == 0 {
            return Ok(Vec::new());
        }
        let resized = resize::resize_rgb(rgb, height, width);
        let input = resize::to_tensor(&resized);

        let raw = match self.format {
            Format::Deploy => {
                let image =
                    Tensor::from_array(([1usize, 3, S, S], input)).map_err(|e| e.to_string())?;
                let im_shape = Tensor::from_array(([1usize, 2], vec![S as f32, S as f32]))
                    .map_err(|e| e.to_string())?;
                let scale = vec![S as f32 / height as f32, S as f32 / width as f32];
                let scale_factor =
                    Tensor::from_array(([1usize, 2], scale)).map_err(|e| e.to_string())?;
                let out = self
                    .session
                    .run(
                        ort::inputs![
                            "image" => image,
                            "im_shape" => im_shape,
                            "scale_factor" => scale_factor
                        ]
                        .map_err(|e| e.to_string())?,
                    )
                    .map_err(|e| format!("版面推理失败：{e}"))?;
                if out.len() < 5 {
                    return Err(format!("版面模型输出不足：{}", out.len()));
                }
                post::RawOutputs {
                    det: to_vec_f32(&out[0])?,
                    num: to_vec_i32(&out[1])?,
                    qi: to_vec_i64(&out[2])?,
                    rel: to_vec_f32(&out[3])?,
                    roor: to_vec_f32(&out[4])?,
                }
            }
            Format::Transformers => {
                let image =
                    Tensor::from_array(([1usize, 3, S, S], input)).map_err(|e| e.to_string())?;
                let out = self
                    .session
                    .run(ort::inputs!["pixel_values" => image].map_err(|e| e.to_string())?)
                    .map_err(|e| format!("版面推理失败：{e}"))?;
                if out.len() < 4 {
                    return Err(format!("版面模型输出不足：{}", out.len()));
                }
                decode_transformers(
                    &to_vec_f32(&out[0])?,
                    &to_vec_f32(&out[1])?,
                    &to_vec_f32(&out[2])?,
                    &to_vec_f32(&out[3])?,
                    width as f32,
                    height as f32,
                    conf,
                )
            }
        };

        Ok(post::postprocess(&raw, height, width, conf))
    }
}

/**
 * 把 transformers 格式的输出解码成统一的中间结构。
 *
 * 每个 query 给出类别概率、以及「中心 + 归一化偏移」编码的四边形：
 * 第 0、1 个值是中心点（除以页宽/页高），其余 8 个值是相对中心的偏移，
 * 以 0.5 为原点、按页宽/页高归一化。四边形的四点顺序无关紧要，后处理取外接框。
 *
 * @param logits 类别 logits，形状 [300, 25]
 * @param boxes 四边形编码，形状 [300, 10]
 * @param rel 全局阅读顺序 logits，形状 [300, 300]
 * @param roor 相邻接续 logits，形状 [300, 300]
 * @param width 页宽（像素）
 * @param height 页高（像素）
 * @param conf 置信度阈值
 * @returns 供后处理使用的中间结构
 */
fn decode_transformers(
    logits: &[f32],
    boxes: &[f32],
    rel: &[f32],
    roor: &[f32],
    width: f32,
    height: f32,
    conf: f32,
) -> post::RawOutputs {
    let mut det: Vec<f32> = Vec::new();
    let mut qi: Vec<i64> = Vec::new();

    for q in 0..QUERIES {
        let base = q * 25;
        let Some(row) = logits.get(base..base + 25) else {
            break;
        };
        // 类别取最大概率，分数走 sigmoid
        let mut best = 0usize;
        let mut best_p = 0f32;
        for (c, &v) in row.iter().enumerate() {
            let p = 1.0 / (1.0 + (-v).exp());
            if p > best_p {
                best_p = p;
                best = c;
            }
        }
        if best_p <= conf {
            continue;
        }
        let Some(quad) = boxes.get(q * 10..q * 10 + 10) else {
            break;
        };
        let cx = quad[0] * width;
        let cy = quad[1] * height;
        det.push(best as f32);
        det.push(best_p);
        for k in 1..5 {
            det.push(cx + (quad[2 * k] - 0.5) * width);
            det.push(cy + (quad[2 * k + 1] - 0.5) * height);
        }
        qi.push(q as i64);
    }

    let num = vec![(det.len() / 10) as i32];
    post::RawOutputs {
        det,
        num,
        qi,
        rel: rel.to_vec(),
        roor: roor.to_vec(),
    }
}

fn to_vec_f32(value: &ort::value::Value) -> Result<Vec<f32>, String> {
    let view = value
        .try_extract_tensor::<f32>()
        .map_err(|e| e.to_string())?;
    Ok(view.iter().copied().collect())
}

fn to_vec_i32(value: &ort::value::Value) -> Result<Vec<i32>, String> {
    let view = value
        .try_extract_tensor::<i32>()
        .map_err(|e| e.to_string())?;
    Ok(view.iter().copied().collect())
}

fn to_vec_i64(value: &ort::value::Value) -> Result<Vec<i64>, String> {
    let view = value
        .try_extract_tensor::<i64>()
        .map_err(|e| e.to_string())?;
    Ok(view.iter().copied().collect())
}