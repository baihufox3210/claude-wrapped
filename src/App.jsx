import { useEffect, useMemo, useRef, useState } from 'react';

function initialTheme() {
  const saved = localStorage.getItem('cw-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
import { parseFiles, listYears, computeStats, fmt, WD } from './lib/stats.js';
import { filesFromDrop } from './lib/dropfiles.js';
import { pickMode, pickWithHandle } from './lib/picker.js';
import PickDialog from './components/PickDialog.jsx';
import { OverviewBlock, TokenBlock, CostBlock, RankBlock, RhythmBlock, HeatBlock } from './components/Blocks.jsx';
import ShareBlock from './components/Share.jsx';

// 三個頁面，各自獨立網址：/ 首頁（上傳）、/report 報告、/share 分享圖片。
const PATH_OF = { home: '/', report: '/report', share: '/share' };
function currentRoute() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return Object.keys(PATH_OF).find(r => PATH_OF[r] === path) || 'home';
}

export default function App() {
  const [records, setRecords] = useState(null);
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [route, setRoute] = useState(currentRoute);
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('cw-theme', theme);
  }, [theme]);
  const pickRef = useRef(null);
  const [guide, setGuide] = useState(false);
  const inputMode = pickMode();

  useEffect(() => {
    const onPop = () => { setRoute(currentRoute()); window.scrollTo(0, 0); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (r, replace = false) => {
    const url = PATH_OF[r];
    if (window.location.pathname !== url) window.history[replace ? 'replaceState' : 'pushState']({}, '', url);
    setRoute(r);
    window.scrollTo(0, 0);
  };
  // 站內連結：一般點擊走前端路由，Ctrl/⌘ 點擊則維持瀏覽器預設行為
  const Link = ({ to, className, children }) => (
    <a
      className={className}
      href={PATH_OF[to]}
      onClick={e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );

  const years = useMemo(() => (records ? listYears(records) : []), [records]);
  const stats = useMemo(() => {
    if (!records || !year) return null;
    return computeStats(records, year);
  }, [records, year]);

  async function load(files) {
    setError('');
    setBusy(true);
    setStatus(`讀取 ${files.filter(f => f.name.endsWith('.jsonl')).length} 個紀錄檔中…`);
    try {
      const recs = await parseFiles(files);
      const ys = [...new Set(recs.map(x => x.t.getFullYear()))].sort((a, b) => b - a);
      setRecords(recs);
      setYear(String(ys[0]));
      setStatus(`共 ${fmt(recs.length)} 則回覆紀錄`);
      navigate('report');
    } catch (e) {
      setError(e.message);
      setStatus('');
    } finally {
      setBusy(false);
    }
  }

  const onDrop = async e => {
    e.preventDefault();
    setOver(false);
    try {
      load(await filesFromDrop(e.dataTransfer));
    } catch {
      setError('無法讀取拖放的內容，請改用點擊選擇資料夾。');
    }
  };

  // 先顯示自訂說明視窗（可選擇不再顯示），再依瀏覽器能力開啟選取器
  const pick = () => {
    if (localStorage.getItem('cw-skip-guide') === '1') startPick();
    else setGuide(true);
  };
  const startPick = async () => {
    setGuide(false);
    if (inputMode === 'handle') {
      try {
        const files = await pickWithHandle();
        if (files) load(files);
        return;
      } catch {
        // 例如資料夾被瀏覽器視為系統目錄而拒絕，改走傳統 input
      }
    }
    pickRef.current?.click();
  };
  const onFileInput = e => load([...e.target.files]);

  const sunIcon = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>';
  const moonIcon = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>';

  const topbar = (
    <nav className="topbar">
      <div className="topbar-inner wrap-x">
        <Link to="home" className="brand">
          <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2l1.6 6.4L20 6.4l-4.4 4.6L22 12l-6.4 1L20 17.6l-6.4-2L12 22l-1.6-6.4L4 17.6l3.6-5.2L2 12l5.6-1.2L4 6.4l6.4 2z"/></svg></span>
          Claude Wrapped
        </Link>
        <div className="topbar-right">
          <button
            className="icon-btn"
            onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? '切換為淺色模式' : '切換為深色模式'}
            title={theme === 'dark' ? '淺色模式' : '深色模式'}
            dangerouslySetInnerHTML={{ __html: theme === 'dark' ? sunIcon : moonIcon }}
          />
          {records && route === 'home' && (
            <Link to="report" className="btn primary sm link">查看報告 →</Link>
          )}
          {records && route === 'report' && (
            <Link to="share" className="btn primary sm link">分享圖片 →</Link>
          )}
          {records && route === 'share' && (
            <Link to="report" className="btn ghost sm link">← 返回報告</Link>
          )}
        </div>
      </div>
    </nav>
  );

  // 沒有資料時，/report 與 /share 都回到首頁
  useEffect(() => {
    if (!stats && route !== 'home') navigate('home', true);
  }, [stats, route]);

  const showHome = route === 'home' || !stats;
  const showReport = route === 'report' && stats;
  const showShare = route === 'share' && stats;

  return (
    <>
      {topbar}
      <div className="page">
        {showHome && (
          <header className="hero">
            <div className="eyebrow">Your year with Claude Code</div>
            <h1>
              看看你和 Claude
              <br />
              <span className="accent-text">一起寫了什麼</span>
            </h1>

            <div
              className={`dropzone ${over ? 'is-over' : ''} ${busy ? 'is-busy' : ''}`}
              onClick={pick}
              onDragOver={e => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={onDrop}
              role="button"
              tabIndex={0}
              onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && pick()}
            >
              <div className="drop-icon">⤓</div>
              <b>把 <code>~/.claude/projects</code> 拖到這裡</b>
              <span className="muted">或點擊選擇資料夾 · Windows：<code>%USERPROFILE%\.claude\projects</code></span>
            </div>

            <ul className="privacy">
              <li>所有解析都在瀏覽器完成</li>
              <li>不會上傳任何對話內容</li>
              <li>可以直接關掉頁面，資料不會留下</li>
            </ul>
            {stats && (
              <p className="status">
                已載入資料，<Link to="report" className="text-link">查看報告</Link>，或重新選擇資料夾。
              </p>
            )}
            {status && !stats && <p className="status">{status}</p>}
            {error && <p className="status error">{error}</p>}
          </header>
        )}

        {showReport && (
          <>
            <section className="summary">
              <div className="eyebrow">{stats.label}</div>
              <h1 className="summary-title">
                你和 Claude 一共對話了 <span className="accent-text">{fmt(stats.turns)}</span> 則回覆
              </h1>
              <div className="persona">
                <span className="persona-name">{stats.persona}</span>
                <span className="persona-tag">{stats.tagline}</span>
              </div>
              <div className="summary-controls">
                <label className="year-picker">
                  <span>年份</span>
                  <span className="select-wrap">
                    <select value={year} onChange={e => setYear(e.target.value)}>
                      {years.map(y => <option key={y} value={y}>{y} 年</option>)}
                      {years.length > 1 && <option value="all">全部年份</option>}
                    </select>
                  </span>
                </label>
                <button className="btn ghost sm" onClick={pick}>重新選擇資料夾</button>
              </div>
            </section>
            <main className="blocks">
              <OverviewBlock s={stats} />
              <TokenBlock s={stats} />
              <CostBlock s={stats} />
              <RankBlock id="models" index={4} title="常用模型" items={stats.models} total={stats.turns} />
              <RankBlock id="projects" index={5} title="常用專案" items={stats.projects} total={stats.turns} />
              <RhythmBlock s={stats} />
              <HeatBlock s={stats} />
            </main>
          </>
        )}

        {showShare && (
          <>
            <section className="summary">
              <div className="eyebrow">{stats.label} · 分享圖片</div>
              <h1 className="summary-title">選一個版型，下載你的 Wrapped</h1>
              <p className="lede">圖片在瀏覽器中產生，可直接下載或複製到剪貼簿。</p>
            </section>
            <main className="blocks">
              <ShareBlock s={stats} theme={theme} />
            </main>
          </>
        )}

      </div>

      <footer className="footer wrap-x">
        <span>Claude Wrapped · 非官方工具</span>
        <span>資料只在本機瀏覽器處理</span>
      </footer>

      <PickDialog open={guide} onCancel={() => setGuide(false)} onConfirm={startPick} />

      <input
        ref={pickRef}
        type="file"
        multiple
        accept=".jsonl"
        {...(inputMode === 'files' ? {} : { webkitdirectory: '' })}
        style={{ display: 'none' }}
        onChange={onFileInput}
      />
    </>
  );
}
