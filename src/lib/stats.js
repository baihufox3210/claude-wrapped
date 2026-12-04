// 解析 Claude Code 的 .jsonl 紀錄並計算統計。所有處理都在瀏覽器內完成。

// API 定價（美元 / 百萬 tokens）。cr = 快取讀取倍率（預設 0.1x），快取寫入以 5 分鐘快取 1.25x 估算。
// 沒列在這裡的模型會標示「未設定價格」，可自行加入（key 為去掉日期後的模型名稱）。
// 資料來源：platform.claude.com 官方定價頁（2026-12 查詢）。
// Haiku 5.5 超過 100K 輸入 tokens 的較高價格未套用；Batch / Fast mode / US-only 未套用。
export const PRICE = {
  'claude-fable-5-2':  { in: 8,    out: 40, cr: 0.025 },
  'claude-fable-5-1':  { in: 10,   out: 50, cr: 0.025 },
  'claude-fable-5':    { in: 10,   out: 50, cr: 0.1 },
  'claude-mythos-5-2': { in: 8,    out: 40, cr: 0.025 },
  'claude-mythos-5-1': { in: 10,   out: 50, cr: 0.025 },
  'claude-mythos-5':   { in: 10,   out: 50, cr: 0.1 },
  'claude-opus-5-5':   { in: 4,    out: 20, cr: 0.05 },
  'claude-opus-5':     { in: 5,    out: 25, cr: 0.1 },
  'claude-opus-4-8':   { in: 5,    out: 25, cr: 0.1 },
  'claude-opus-4-7':   { in: 5,    out: 25, cr: 0.1 },
  'claude-opus-4-6':   { in: 5,    out: 25, cr: 0.1 },
  'claude-opus-4-5':   { in: 5,    out: 25, cr: 0.1 },
  'claude-opus-4-1':   { in: 15,   out: 75, cr: 0.1 },
  'claude-opus-4':     { in: 15,   out: 75, cr: 0.1 },
  'claude-sonnet-5-5': { in: 2,    out: 10, cr: 0.05 },
  'claude-sonnet-5':   { in: 2,    out: 10, cr: 0.1 },
  'claude-sonnet-4-6': { in: 3,    out: 15, cr: 0.1 },
  'claude-sonnet-4-5': { in: 3,    out: 15, cr: 0.1 },
  'claude-sonnet-4':   { in: 3,    out: 15, cr: 0.1 },
  'claude-haiku-5-5':  { in: 0.10, out: 0.50, cr: 0.1 },
  'claude-haiku-4-5':  { in: 1,    out: 5,  cr: 0.1 },
};

export const WD = ['日', '一', '二', '三', '四', '五', '六'];

const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const numToKey = n => {
  const d = new Date(n * 864e5);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export const fmt = n => Number(n).toLocaleString('zh-TW');
export const fmtTok = n =>
  n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n);
export const usd = v => '$' + v.toFixed(v < 1 ? 3 : 2);

/** 讀取使用者選取的檔案，回傳去重後的回覆紀錄陣列。 */
export async function parseFiles(files) {
  const jl = files.filter(f => f.name.endsWith('.jsonl'));
  if (!jl.length) throw new Error('找不到 .jsonl 檔，請選擇 ~/.claude/projects 資料夾。');
  const seen = new Set();
  const records = [];
  for (const f of jl) {
    const text = await f.text();
    for (const line of text.split('\n')) {
      if (!line.includes('"usage"')) continue;
      let o;
      try { o = JSON.parse(line); } catch { continue; }
      const m = o.message;
      if (!m || !m.usage || !o.timestamp || !m.model || m.model === '<synthetic>') continue;
      // 同一則回覆會被串流寫成多行，用 message.id 去重
      if (m.id) {
        if (seen.has(m.id)) continue;
        seen.add(m.id);
      }
      records.push({ t: new Date(o.timestamp), model: m.model, u: m.usage, sid: o.sessionId, cwd: o.cwd });
    }
  }
  if (!records.length) throw new Error('檔案中沒有可用的用量紀錄。');
  records.sort((a, b) => a.t - b.t);
  return records;
}

/** 取得可選的年份列表（新到舊）。 */
export function listYears(records) {
  return [...new Set(records.map(x => x.t.getFullYear()))].sort((a, b) => b - a);
}

/** 依年份（或 'all'）計算所有統計。 */
export function computeStats(all, sel) {
  const L = sel === 'all' ? all : all.filter(x => x.t.getFullYear() === +sel);
  if (!L.length) return null;

  const s = { label: sel === 'all' ? '全部' : String(sel), turns: L.length, inT: 0, outT: 0, cr: 0, cc: 0 };
  const days = new Map(), models = new Map(), projects = new Map(), sessions = new Map(), years = new Map(), modelTok = new Map();
  const hours = Array(24).fill(0), wd = Array(7).fill(0), months = Array(12).fill(0);

  for (const x of L) {
    const u = x.u;
    s.inT += u.input_tokens || 0;
    s.outT += u.output_tokens || 0;
    s.cr += u.cache_read_input_tokens || 0;
    s.cc += u.cache_creation_input_tokens || 0;
    const k = dayKey(x.t);
    days.set(k, (days.get(k) || 0) + 1);
    const mn = x.model.replace(/-\d{8}$/, '');
    models.set(mn, (models.get(mn) || 0) + 1);
    const mt = modelTok.get(mn) || { in: 0, out: 0, cr: 0, cw: 0 };
    mt.in += u.input_tokens || 0;
    mt.out += u.output_tokens || 0;
    mt.cr += u.cache_read_input_tokens || 0;
    mt.cw += u.cache_creation_input_tokens || 0;
    modelTok.set(mn, mt);
    const p = x.cwd ? x.cwd.split(/[\\/]/).filter(Boolean).pop() || '(未知)' : '(未知)';
    projects.set(p, (projects.get(p) || 0) + 1);
    if (x.sid) sessions.set(x.sid, (sessions.get(x.sid) || 0) + 1);
    hours[x.t.getHours()]++;
    wd[x.t.getDay()]++;
    months[x.t.getMonth()]++;
    years.set(x.t.getFullYear(), (years.get(x.t.getFullYear()) || 0) + 1);
  }

  s.total = s.inT + s.outT + s.cr + s.cc;
  s.sessions = sessions.size;
  s.longestSession = Math.max(0, ...sessions.values());
  s.activeDays = days.size;
  s.models = [...models].sort((a, b) => b[1] - a[1]);
  s.projects = [...projects].sort((a, b) => b[1] - a[1]);
  s.hours = hours;
  s.months = months;
  s.wd = wd;
  s.peakHour = hours.indexOf(Math.max(...hours));
  s.peakWd = wd.indexOf(Math.max(...wd));

  // 費用估算：依模型分別計算輸入、輸出、快取讀取、快取寫入
  s.cost = { total: 0, rows: [] };
  for (const [mn, t] of modelTok) {
    const p = PRICE[mn];
    if (!p) {
      s.cost.rows.push({ mn, t, c: null });
      continue;
    }
    const cIn = (t.in * p.in) / 1e6;
    const cOut = (t.out * p.out) / 1e6;
    const cCr = (t.cr * p.in * (p.cr ?? 0.1)) / 1e6;
    const cCw = (t.cw * p.in * 1.25) / 1e6;
    const c = { cIn, cOut, cCr, cCw, sum: cIn + cOut + cCr + cCw };
    s.cost.total += c.sum;
    s.cost.rows.push({ mn, t, c });
  }
  s.cost.rows.sort((a, b) => (b.c?.sum ?? -1) - (a.c?.sum ?? -1));
  s.unpricedModels = s.cost.rows.filter(r => !r.c).map(r => r.mn);

  // 最長連續活躍天數
  const nums = [...days.keys()]
    .map(k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; })
    .sort((a, b) => a - b);
  let best = 0, cur = 0, prev = null, endN = null;
  for (const n of nums) {
    cur = prev !== null && n === prev + 1 ? cur + 1 : 1;
    prev = n;
    if (cur > best) { best = cur; endN = n; }
  }
  s.streak = best;
  s.streakRange = best ? `${numToKey(endN - best + 1)} ～ ${numToKey(endN)}` : '';

  s.days = days;
  s.maxDay = Math.max(...days.values());
  const sortedDays = [...days.keys()].sort();
  s.firstDay = sortedDays[0];
  s.lastDay = sortedDays[sortedDays.length - 1];

  // 柱狀圖：單一年份看月份，全部年份看年度
  if (sel === 'all') {
    s.seriesLabel = '年度回覆數';
    s.series = [...years].sort((a, b) => a[0] - b[0]).map(([y, c]) => [String(y), c]);
  } else {
    s.seriesLabel = '每月回覆數';
    s.series = months.map((c, i) => [(i + 1) + '月', c]);
  }

  s.persona = personaOf(s.peakHour);
  s.tagline = taglineOf(s.peakHour);
  s.heatYears = [...new Set(sortedDays.map(k => +k.slice(0, 4)))].sort((a, b) => a - b);
  s.heatYear = /^\d{4}$/.test(s.label) ? +s.label : +s.lastDay.slice(0, 4);
  return s;
}

const PERSONAS = [
  [5,  '深夜型開發者', '全世界都睡了，只有你和 Claude 還亮著。'],
  [9,  '早起型工程師', '天才剛亮就開工，Claude 比鬧鐘還準時。'],
  [12, '晨型工程師',   '咖啡還沒涼，Claude 已經上線。'],
  [14, '午餐配 Claude', '一邊吃飯一邊 review，兩邊都沒耽誤。'],
  [18, '午後專注型',   '下午的腦力，全部押在這場對話上。'],
  [22, '下班不下線',   '收工之後，才是真正的開發時間。'],
  [24, '夜貓衝刺型',   '夜深了，還在和 bug、Claude 三方拉扯。'],
];

function personaRow(h) {
  return PERSONAS.find(([max]) => h < max) || PERSONAS[PERSONAS.length - 1];
}

export function personaOf(h) { return personaRow(h)[1]; }
export function taglineOf(h) { return personaRow(h)[2]; }

/** 單一年份的日曆熱力圖資料：欄為週、列為星期（日到六）。 */
export function heatLayout(days, y, max) {
  const start = Date.UTC(y, 0, 1) / 864e5;
  const end = Date.UTC(y, 11, 31) / 864e5;
  const n = end - start + 1;
  const startDow = new Date(start * 864e5).getUTCDay();
  const weeks = Math.ceil((startDow + n) / 7);
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const off = i - startDow;
    if (off < 0 || off >= n) { cells.push(null); continue; }
    const key = numToKey(start + off);
    const c = days.get(key) || 0;
    cells.push({ key, c, lv: levelOf(c, max) });
  }
  const months = [];
  for (let m = 0; m < 12; m++) {
    const off = Date.UTC(y, m, 1) / 864e5 - start;
    months.push({ label: m + 1 + '月', col: Math.floor((startDow + off) / 7) });
  }
  return { weeks, cells, months };
}

export function levelOf(c, max) {
  if (c === 0) return 0;
  return c >= max * 0.75 ? 4 : c >= max * 0.5 ? 3 : c >= max * 0.25 ? 2 : 1;
}
