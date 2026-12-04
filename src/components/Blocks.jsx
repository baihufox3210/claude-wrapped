import { fmt, fmtTok, usd, WD, heatLayout } from '../lib/stats.js';

/** 每個區塊的外框：編號、標題、說明。 */
export function Block({ id, index, title, desc, span = 12, children }) {
  return (
    <section className={`block span-${span}`} id={id} aria-labelledby={`${id}-title`}>
      <header className="block-head">
        <span className="block-index">{String(index).padStart(2, '0')}</span>
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {desc && <p className="block-desc">{desc}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

export function Stat({ value, label, hint, accent }) {
  return (
    <div className={`stat ${accent ? 'stat-accent' : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function OverviewBlock({ s }) {
  return (
    <Block id="overview" index={1} title="總覽" desc={`${s.firstDay} ～ ${s.lastDay}`} span={12}>
      <div className="stats-4">
        <Stat value={fmt(s.sessions)} label="工作階段" hint={`單一最多 ${fmt(s.longestSession)} 則`} />
        <Stat value={fmt(s.activeDays)} label="活躍天數" />
        <Stat value={`${s.streak} 天`} label="最長連續" hint={s.streakRange} accent />
        <Stat value={`${s.peakHour}:00`} label="最常工作時段" hint={`最常在星期${WD[s.peakWd]}`} />
      </div>
    </Block>
  );
}

export function TokenBlock({ s }) {
  const parts = [
    ['輸入', s.inT, 'seg-in'],
    ['輸出', s.outT, 'seg-out'],
    ['快取讀取', s.cr, 'seg-cr'],
    ['快取寫入', s.cc, 'seg-cw'],
  ];
  return (
    <Block id="tokens" index={2} title="Token 用量" desc="輸入、輸出與快取的組成比例" span={6}>
      <div className="big-number">{fmtTok(s.total)}</div>
      <div className="stack" role="img" aria-label="Token 組成">
        {parts.map(([l, v, cls]) => (
          <div key={l} className={`seg ${cls}`} style={{ width: `${(v / s.total) * 100}%` }} title={`${l}：${fmt(v)}`} />
        ))}
      </div>
      <ul className="legend-list">
        {parts.map(([l, v, cls]) => (
          <li key={l}>
            <span className={`dot ${cls}`} />
            <span className="legend-label">{l}</span>
            <span className="legend-value">{fmtTok(v)}</span>
            <span className="legend-pct">{((v / s.total) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </Block>
  );
}

export function CostBlock({ s }) {
  return (
    <Block id="cost" index={3} title="估算 API 費用" desc="依官方公開定價估算，僅供參考" span={6}>
      <div className="big-number accent">{usd(s.cost.total)}</div>
      <table className="cost-table">
        <thead>
          <tr>
            <th>模型</th>
            <th>輸入</th>
            <th>輸出</th>
            <th>快取</th>
            <th>小計</th>
          </tr>
        </thead>
        <tbody>
          {s.cost.rows.map(r => (
            <tr key={r.mn}>
              <td className="mono">{r.mn}</td>
              {r.c ? (
                <>
                  <td>{usd(r.c.cIn)}</td>
                  <td>{usd(r.c.cOut)}</td>
                  <td>{usd(r.c.cCr + r.c.cCw)}</td>
                  <td className="strong">{usd(r.c.sum)}</td>
                </>
              ) : (
                <td colSpan={4} className="muted">未設定價格，未計入</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </Block>
  );
}

export function RankBlock({ id, index, title, desc, items, total, unit = 'turns' }) {
  const max = items[0]?.[1] || 1;
  return (
    <Block id={id} index={index} title={title} desc={desc} span={6}>
      <ol className="rank">
        {items.slice(0, 8).map(([name, count], i) => (
          <li key={name}>
            <div className="rank-top">
              <span className="rank-no">{i + 1}</span>
              <span className="rank-name" title={name}>{name}</span>
              <span className="rank-count">
                {fmt(count)} 則 · {((count / total) * 100).toFixed(0)}%
              </span>
            </div>
            <div className="track">
              <div className="fill" style={{ width: `${(count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
      {items.length > 8 && <p className="muted small">其餘 {items.length - 8} 項未列出</p>}
    </Block>
  );
}

export function RhythmBlock({ s }) {
  const hMax = Math.max(1, ...s.hours);
  const sMax = Math.max(1, ...s.series.map(x => x[1]));
  return (
    <Block id="rhythm" index={6} title="作息節奏" desc={`一天中的回覆分佈，以及${s.seriesLabel}`} span={12}>
      <h3 className="sub-title">一天 24 小時</h3>
      <div className="bars bars-sm" role="img" aria-label="各小時回覆數">
        {s.hours.map((c, h) => (
          <div key={h} className={`bcol ${h === s.peakHour ? 'is-peak' : ''}`} title={`${h}:00　${c} 則`}>
            <div className="bar" style={{ height: `${(c / hMax) * 100}%` }} />
            {h % 3 === 0 && <span>{h}</span>}
          </div>
        ))}
      </div>
      <h3 className="sub-title">{s.seriesLabel}</h3>
      <div className="bars" role="img" aria-label={s.seriesLabel}>
        {s.series.map(([l, c]) => (
          <div key={l} className="bcol" title={`${l}：${c} 則`}>
            <em>{c ? fmt(c) : ''}</em>
            <div className="bar" style={{ height: `${(c / sMax) * 100}%` }} />
            <span>{l}</span>
          </div>
        ))}
      </div>
    </Block>
  );
}

const DAY_LABELS = ['', '一', '', '三', '', '五', ''];

export function HeatBlock({ s }) {
  return (
    <Block id="heatmap" index={7} title="活動熱力圖" desc="每天的回覆數，顏色越深代表越活躍" span={12}>
      {s.heatYears.map(y => {
        let total = 0, active = 0;
        for (const [k, c] of s.days) if (k.startsWith(y + '-')) { total += c; active++; }
        const max = Math.max(1, ...[...s.days].filter(([k]) => k.startsWith(y + '-')).map(([, c]) => c));
        const { weeks, cells, months } = heatLayout(s.days, y, max);
        return (
          <div className="hyear" key={y}>
            <div className="hyt">{y} 年 · {fmt(total)} 則 · 活躍 {active} 天</div>
            <div className="heat" style={{ gridTemplateColumns: `24px repeat(${weeks}, minmax(0, 1fr))` }}>
              {months.map(m => (
                <span key={m.label} className="heat-month" style={{ gridRow: 1, gridColumn: m.col + 2 }}>{m.label}</span>
              ))}
              {DAY_LABELS.map((d, r) => (d ? <span key={r} className="heat-day" style={{ gridRow: r + 2, gridColumn: 1 }}>{d}</span> : null))}
              {cells.map((c, i) => (c ? (
                <div
                  key={i}
                  className={`cell lv${c.lv}`}
                  style={{ gridRow: (i % 7) + 2, gridColumn: Math.floor(i / 7) + 2 }}
                  title={`${c.key}：${c.c} 則`}
                />
              ) : null))}
            </div>
          </div>
        );
      })}
      <div className="legend">
        <span>少</span>
        {[0, 1, 2, 3, 4].map(l => <span key={l} className={`cell lv${l}`} />)}
        <span>多</span>
      </div>
    </Block>
  );
}
