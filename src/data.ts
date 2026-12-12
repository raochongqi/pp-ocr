export type Line = {
  id: number;
  text: string;
  score: number;
  /** 框在图片上的归一化位置 */
  box?: { x: number; y: number; w: number; h: number };
};

export const DEMO_LINES: Line[] = [
  { id: 1, text: "关于调整园区门禁时段的通知", score: 0.999, box: { x: 0.19, y: 0.055, w: 0.62, h: 0.030 } },
  { id: 2, text: "各入驻单位：", score: 0.991, box: { x: 0.06, y: 0.104, w: 0.22, h: 0.026 } },
  { id: 3, text: "经研究决定，自 2026 年 6 月 1 日起，", score: 0.980, box: { x: 0.08, y: 0.146, w: 0.50, h: 0.026 } },
  { id: 4, text: "东门与北门的开放时间统一调整为", score: 0.969, box: { x: 0.08, y: 0.190, w: 0.46, h: 0.026 } },
  { id: 5, text: "06:30—22:00，其余时间请由南门刷卡通行。", score: 0.977, box: { x: 0.08, y: 0.234, w: 0.74, h: 0.026 } },
  { id: 6, text: "来访人员须由接待单位提前报备，经安保", score: 0.999, box: { x: 0.08, y: 0.278, w: 0.52, h: 0.026 } },
  { id: 7, text: "核验后方可入场；施工人员按原流程办理", score: 0.986, box: { x: 0.08, y: 0.322, w: 0.56, h: 0.026 } },
  { id: 8, text: "请各单位及时通知到人，避免影响正常办公", score: 0.999, box: { x: 0.08, y: 0.366, w: 0.62, h: 0.026 } },
  { id: 9, text: "如有疑问，请联系后勤保障部 王工。", score: 0.997, box: { x: 0.08, y: 0.410, w: 0.46, h: 0.026 } },
  { id: 10, text: "特此通知", score: 0.998 },
  { id: 11, text: "后勤保障部", score: 0.994 },
  { id: 12, text: "2026 年 5 月 20 日", score: 0.992 },
  { id: 13, text: "抄送：园区物业、安保部", score: 0.971 },
  { id: 14, text: "张贴于各楼栋大厅", score: 0.964 },
];

export const DEMO_META = { rows: 14, seconds: 2.85, width: 1200, height: 1700 };
