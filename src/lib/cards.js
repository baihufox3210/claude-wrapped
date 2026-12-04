// 分享卡繪製（Canvas）。三種版型、兩種主題共用同一份統計資料。
import { fmt, fmtTok, usd, heatLayout } from './stats.js';

export const TEMPLATES = {
  story:  { label: '手機動態', hint: '9:16 · 限時動態', w: 1080, h: 1920 },
  square: { label: '方形貼文', hint: '1:1 · IG / 貼文', w: 1080, h: 1080 },
  wide:   { label: '橫式連結', hint: '1.91:1 · X / OG 預覽', w: 1200, h: 630 },
};

const PALETTE = {
  light: { bg: '#F6F4EE', card: '#FFFFFF', card2: '#F0EDE4', ink: '#0B0B0B', mut: '#6B6B66', hl: '#D97757', heat: ['#ECE8DF', '#F3CDB9', '#E7A086', '#D97757', '#A9492A'] },
  dark:  { bg: '#0B0B0B', card: '#161615', card2: '#1F1F1D', ink: '#F6F4EE', mut: '#8A8A85', hl: '#D97757', heat: ['#1E1E1C', '#5A2D1E', '#86422C', '#C4623F', '#EB8D6A'] },
};

const DISPLAY = '"Archivo","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
const BODY = '"Inter","Noto Sans TC","Microsoft JhengHei","PingFang TC",system-ui,sans-serif';
const MONO = '"JetBrains Mono",ui-monospace,monospace';

export function drawCard(canvas, s, tpl, theme = 'light') {
  const P = PALETTE[theme] || PALETTE.light;
  const { w, h } = TEMPLATES[tpl];
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  g.textBaseline = 'alphabetic';

  const font = (weight, px, fam = BODY) => `${weight} ${px}px ${fam}`;
  const text = (t, x, y, fnt, color, align = 'left') => {
    g.font = fnt;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(t, x, y);
  };
  const clip = (t, max) => {
    if (g.measureText(t).width <= max) return t;
    while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
    return t + '…';
  };
  const rect = (x, y, bw, bh, r, color) => {
    g.fillStyle = color;
    roundRect(g, x, y, bw, bh, r);
    g.fill();
  };
  const pill = (t, x, y, px) => {
    g.font = font(700, px);
    const pw = g.measureText(t).width + px * 1.2;
    const ph = px * 1.9;
    g.strokeStyle = P.hl;
    g.lineWidth = 2;
    roundRect(g, x + 1, y - px * 1.3 + 1, pw - 2, ph - 2, (ph - 2) / 2);
    g.stroke();
    text(t, x + px * 0.6, y, font(700, px), P.hl);
  };
  const box = (x, y, bw, bh, label, value, vs, ls) => {
    rect(x, y, bw, bh, 16, P.card);
    text(label, x + 22, y + 22 + ls, font(500, ls, MONO), P.mut);
    text(value, x + 22, y + bh - 22, font(800, vs, DISPLAY), P.ink);
  };
  const rowText = (x, y, name, value, right, size) => {
    g.font = font(600, size);
    text(clip(name, right - x - 160), x, y, font(600, size), P.ink);
    text(value, right, y, font(500, size, MONO), P.mut, 'right');
  };
  const dateRange = `${s.firstDay} ～ ${s.lastDay}`;
  const footerText = (x, y) => text('Generated locally · Claude Wrapped', x, y, font(400, 20, MONO), P.mut);

  g.fillStyle = P.bg;
  g.fillRect(0, 0, w, h);

  const topModels = s.models.slice(0, 3);
  const topProjects = s.projects.slice(0, 3);
  const stats4 = [
    ['ACTIVE DAYS', fmt(s.activeDays) + ' 天'],
    ['LONGEST STREAK', s.streak + ' 天'],
    ['TOTAL TOKENS', fmtTok(s.total)],
    ['EST. COST', usd(s.cost.total)],
  ];

  if (tpl === 'story') {
    const L = 80, R = w - 80, cw = (R - L - 40) / 2;
    text(`CLAUDE WRAPPED · ${s.label}`, L, 150, font(500, 26, MONO), P.mut);
    text(dateRange, L, 196, font(400, 24, MONO), P.mut);
    text(fmt(s.turns), L, 400, font(800, 176, DISPLAY), P.ink);
    text(`則 Claude 回覆 · ${fmt(s.sessions)} 個工作階段`, L, 462, font(500, 34), P.mut);
    pill(s.persona, L, 530, 26);

    stats4.forEach(([l, v], i) => box(L + (i % 2) * (cw + 40), 580 + Math.floor(i / 2) * 170, cw, 150, l, v, 56, 22));

    text('TOP MODELS', L, 1060, font(500, 24, MONO), P.mut);
    topModels.forEach(([n, c], i) => rowText(L, 1120 + i * 56, n, `${(c / s.turns * 100).toFixed(0)}%`, R, 30));
    text('TOP PROJECTS', L, 1300, font(500, 24, MONO), P.mut);
    topProjects.forEach(([n, c], i) => rowText(L, 1360 + i * 56, n, fmt(c) + ' 則', R, 30));

    text(`${s.heatYear} ACTIVITY`, L, 1530, font(500, 24, MONO), P.mut);
    drawHeat(g, s, P, L, 1580, R - L);
    footerText(L, 1840);
  }

  if (tpl === 'square') {
    const L = 72, R = w - 72;
    text(`CLAUDE WRAPPED · ${s.label}`, L, 110, font(500, 24, MONO), P.mut);
    text(fmt(s.turns), L, 282, font(800, 136, DISPLAY), P.ink);
    text(`則 Claude 回覆`, L, 340, font(500, 30), P.mut);
    pill(s.persona, L, 392, 22);

    const bw = (R - L - 3 * 20) / 4;
    stats4.forEach(([l, v], i) => box(L + i * (bw + 20), 440, bw, 130, l, v, 36, 17));

    const colW = (R - L - 48) / 2;
    text('TOP MODELS', L, 630, font(500, 22, MONO), P.mut);
    topModels.forEach(([n, c], i) => rowText(L, 680 + i * 60, n, `${(c / s.turns * 100).toFixed(0)}%`, L + colW, 26));
    text('TOP PROJECTS', L + colW + 48, 630, font(500, 22, MONO), P.mut);
    topProjects.forEach(([n, c], i) => rowText(L + colW + 48, 680 + i * 60, n, fmt(c) + ' 則', R, 26));

    text(`${dateRange} · LONGEST ${s.streak} DAYS`, L, 940, font(400, 22, MONO), P.mut);
    footerText(L, 1000);
  }

  if (tpl === 'wide') {
    const L = 56, R = w - 56, bx = 660;
    const bw = (R - bx - 16) / 2;
    text(`CLAUDE WRAPPED · ${s.label}`, L, 88, font(500, 20, MONO), P.mut);
    text(fmt(s.turns), L, 226, font(800, 118, DISPLAY), P.ink);
    text(`則回覆 · ${fmt(s.sessions)} 個工作階段`, L, 274, font(500, 24), P.mut);
    pill(s.persona, L, 326, 20);
    text(dateRange, L, 372, font(400, 18, MONO), P.mut);

    stats4.forEach(([l, v], i) => box(bx + (i % 2) * (bw + 16), 40 + Math.floor(i / 2) * 124, bw, 108, l, v, 34, 14));

    // 兩欄清單共用同一組基線，標題與每一列左右對齊
    const headY = 430, rowY = 474, rowH = 44;
    text('TOP PROJECTS', L, headY, font(500, 18, MONO), P.mut);
    topProjects.slice(0, 2).forEach(([n, c], i) => rowText(L, rowY + i * rowH, n, fmt(c) + ' 則', bx - 40, 22));
    text('TOP MODELS', bx, headY, font(500, 18, MONO), P.mut);
    topModels.slice(0, 2).forEach(([n, c], i) => rowText(bx, rowY + i * rowH, n, `${(c / s.turns * 100).toFixed(0)}%`, R, 22));
    footerText(L, 596);
  }

  return canvas;
}

// 熱力圖依指定寬度等比切分：格距 = 寬度 / 週數，左右邊界剛好落在 x0 與 x0 + width
function drawHeat(g, s, P, x0, y0, width) {
  const y = s.heatYear;
  const max = Math.max(1, ...[...s.days.entries()].filter(([k]) => k.startsWith(y + '-')).map(([, c]) => c));
  const { cells, months, weeks } = heatLayout(s.days, y, max);
  const pitch = width / weeks;
  const size = pitch * 0.78;
  g.font = `500 18px ${MONO}`;
  g.fillStyle = P.mut;
  g.textAlign = 'left';
  months.forEach(m => g.fillText(m.label, x0 + m.col * pitch, y0 - 16));
  cells.forEach((c, i) => {
    if (!c) return;
    g.fillStyle = P.heat[c.lv];
    roundRect(g, x0 + Math.floor(i / 7) * pitch, y0 + (i % 7) * pitch, size, size, size * 0.2);
    g.fill();
  });
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
