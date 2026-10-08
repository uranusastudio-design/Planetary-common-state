// Script and colour plan for the 4-minute PCS feature (30 fps, 120 BPM: 60 frames = 1 bar).
// Facts come from README.md and ROADMAP.md; keep them in sync if those change.

export const PALETTES = {
  open: {a: '#2dd4bf', b: '#38bdf8', c: '#6366f1', hue: 0},
  question: {a: '#c084fc', b: '#f472b6', c: '#6366f1', hue: 70},
  define: {a: '#38bdf8', b: '#2dd4bf', c: '#a78bfa', hue: 0},
  engine: {a: '#fbbf24', b: '#fb923c', c: '#f43f5e', hue: -165},
  projection: {a: '#fb7185', b: '#c084fc', c: '#f97316', hue: 145},
  data: {a: '#34d399', b: '#22d3ee', c: '#a3e635', hue: -45},
  discipline: {a: '#818cf8', b: '#e879f9', c: '#38bdf8', hue: 30},
  roadmap: {a: '#a3e635', b: '#facc15', c: '#2dd4bf', hue: -120},
  outro: {a: '#2dd4bf', b: '#c084fc', c: '#fbbf24', hue: 0},
};

// Globe placement per scene: x, y (centre), size, opacity.
const G = {
  hero: [960, 420, 560, 1],
  right: [1420, 540, 620, 1],
  left: [500, 560, 600, 1],
  back: [960, 560, 1150, 0.16],
  faint: [960, 560, 1300, 0.08],
  outro: [960, 360, 480, 1],
};

export const SCENES = [
  {id: 'title', dur: 360, pal: 'open', globe: G.hero},
  {id: 'question', dur: 360, pal: 'question', globe: G.right},
  {id: 'define', dur: 360, pal: 'define', globe: G.left},
  {id: 'chapter', dur: 120, pal: 'engine', globe: G.faint, n: '第一章', t: '四層引擎', en: 'THE PCS ENGINE'},
  {id: 'engine', dur: 600, pal: 'engine', globe: G.back},
  {id: 'flow', dur: 720, pal: 'engine', globe: G.back},
  {id: 'chapter', dur: 120, pal: 'projection', globe: G.faint, n: '第二章', t: '投影', en: 'PROJECTIONS'},
  {id: 'projections', dur: 600, pal: 'projection', globe: G.back},
  {id: 'coverage', dur: 480, pal: 'projection', globe: G.back},
  {id: 'chapter', dur: 120, pal: 'data', globe: G.faint, n: '第三章', t: '真實觀測', en: 'OBSERVATIONS'},
  {id: 'sources', dur: 600, pal: 'data', globe: G.back},
  {id: 'gateway', dur: 480, pal: 'data', globe: G.back},
  {id: 'principles', dur: 360, pal: 'discipline', globe: G.faint},
  {id: 'validation', dur: 600, pal: 'discipline', globe: G.back},
  {id: 'chapter', dur: 120, pal: 'roadmap', globe: G.faint, n: '第五章', t: '路線圖', en: 'ROADMAP'},
  {id: 'roadmap', dur: 840, pal: 'roadmap', globe: G.back},
  {id: 'outro', dur: 360, pal: 'outro', globe: G.outro},
];

let acc = 0;
for (const s of SCENES) {
  s.from = acc;
  acc += s.dur;
}
export const FEATURE_DURATION = acc; // 7200 frames = 240 s

export const ENGINE = [
  {n: '01', zh: '資料轉接層', en: 'Data Adapter', d: '讀取公開的年度觀測資料，轉成標準化資料表'},
  {n: '02', zh: '投影引擎', en: 'Projection Engine', d: '把原始觀測換算成標準化的 PCS 投影'},
  {n: '03', zh: '狀態引擎', en: 'State Engine', d: '只用現有的投影，計算行星狀態'},
  {n: '04', zh: '輸出層', en: 'Output Layer', d: '寫出 JSON 與 CSV，交給儀表板與未來的服務'},
];

export const FLOW = ['公開觀測', '投影', 'PCS 狀態', 'JSON／CSV', '文字儀表板'];
export const FILES = ['latest_state.json', 'latest_state.csv', 'full_state_history.csv'];

export const PROJECTIONS = [
  {sym: 'L', sub: 'T', zh: '熱投影', src: 'NASA GISTEMP', d: '全球地表溫度'},
  {sym: 'L', sub: 'C', zh: '化學投影', src: 'NOAA', d: '大氣二氧化碳濃度'},
];

export const COVERAGE = [
  {zh: '溫度', ok: true},
  {zh: '二氧化碳', ok: true},
  {zh: '海平面', ok: false},
  {zh: '植被 NDVI', ok: false},
];

export const SOURCES = [
  {name: 'GIBS', org: 'NASA', zh: '衛星影像'},
  {name: 'MODIS', org: 'NASA', zh: '陸地與海洋'},
  {name: 'VIIRS', org: 'NASA', zh: '夜光與火點'},
  {name: 'FIRMS', org: 'NASA', zh: '即時火點'},
  {name: 'SMAP', org: 'NASA', zh: '土壤濕度'},
  {name: 'GISTEMP', org: 'NASA', zh: '全球溫度'},
  {name: 'CO₂', org: 'NOAA', zh: '大氣二氧化碳'},
];

// Cache TTLs of the /api/nasa/* routes, in minutes (README).
export const TTL = [
  {name: 'FIRMS', min: 30, label: '30 分鐘'},
  {name: 'GIBS', min: 60, label: '1 小時'},
  {name: 'MODIS', min: 360, label: '6 小時'},
  {name: 'VIIRS', min: 360, label: '6 小時'},
  {name: 'SMAP', min: 720, label: '12 小時'},
];

export const PRINCIPLES = [
  {zh: '不預測', en: 'No prediction.'},
  {zh: '不插值', en: 'No interpolation.'},
  {zh: '不捏造', en: 'No fabrication.'},
];

export const BASELINES = [
  {name: '基準 A', d: '只有溫度', n: 1},
  {name: '基準 B', d: '溫度＋二氧化碳', n: 2},
  {name: 'PCS 基準 v1', d: '四項投影', n: 4},
];

export const ROADMAP = [
  {v: 'v0.1', state: '已完成', items: ['溫度投影', 'CO₂ 投影', 'latest_state.json', '文字儀表板']},
  {v: 'v1.0', state: '進行中', items: ['海平面投影', 'NDVI 投影', 'coverage_count = 4', '驗證比較', '圖形儀表板']},
  {v: '未來', state: '依序推進', items: ['API 端點', '自動化', '儀表板部署', '不確定性估計', '序列資料同化', '驗證後才做預測']},
];

// Every string drawn on screen, so the CJK font subsets can be preloaded.
export const EXTRA_TEXT = [
  'PCS · 開放研究平台', '行星共同狀態', 'PLANETARY COMMON STATE',
  '地球此刻，處於什麼狀態？', '溫度、二氧化碳、海平面、植被——', '每一筆資料，都只說了故事的一部分。',
  '什麼是 PCS', '把分散的地球觀測，', '整合成一個可檢驗的狀態。', '地球系統狀態估計', '資料整合', '可重現監測',
  'PCS 引擎', '四層架構，匯聚成一個行星狀態', '資料流', '從公開觀測，到可重用的輸出檔', '輸出檔',
  '把原始觀測，換算成可比較的投影', '狀態只由現有的投影計算', '涵蓋度', '待加入',
  '缺少的投影就保持缺少——不推算、不補值。', '串接 NASA 與 NOAA 公開觀測資料',
  'NASA Earthdata 安全閘道', '憑證只留在伺服器端', '回傳統一格式的 JSON', '依資料特性設定快取時間', '快取時間',
  '只呈現地球真正回報的資料。', '研究紀律', '驗證比較', '比較的是涵蓋度與可重現性，不是預測準確度',
  '項投影', '從原型，走向可驗證的行星狀態', '預測模組，只在驗證之後才會出現。',
  '一起，讀懂地球此刻的狀態。', '開放原始碼 · 開放資料 · 可重現',
];
