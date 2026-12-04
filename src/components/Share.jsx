import { useEffect, useRef, useState } from 'react';
import { Block } from './Blocks.jsx';
import { drawCard, TEMPLATES } from '../lib/cards.js';

/** 分享區塊：拆成「選擇版型 → 預覽 → 下載 / 複製」三個子區塊。 */
export default function ShareBlock({ s, theme }) {
  const [tpl, setTpl] = useState('square');
  const [msg, setMsg] = useState('');
  const canvasRef = useRef(null);
  const t = TEMPLATES[tpl];

  useEffect(() => {
    if (!canvasRef.current || !s) return;
    const draw = () => drawCard(canvasRef.current, s, tpl, theme);
    // 等字型載入完成後再繪製，避免中文字體回退
    if (document.fonts?.ready) document.fonts.ready.then(draw);
    else draw();
  }, [s, tpl, theme]);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(''), 2200);
    return () => clearTimeout(id);
  }, [msg]);

  const toBlob = () => new Promise(resolve => canvasRef.current.toBlob(resolve, 'image/png'));

  const download = async () => {
    const blob = await toBlob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `claude-wrapped-${s.label}-${tpl}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg('已下載 PNG');
  };

  const copy = async () => {
    try {
      const blob = await toBlob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setMsg('已複製到剪貼簿');
    } catch {
      setMsg('此瀏覽器不支援複製圖片，請改用下載');
    }
  };

  return (
    <Block id="share" index={8} title="分享你的 Wrapped" desc="選一個版型，下載圖片後就能發到社群" span={12}>
      <div className="share-grid">
        <div className="share-block share-pick">
          <h3 className="sub-title">① 選擇版型</h3>
          <div className="tpl-list" role="radiogroup" aria-label="分享卡版型">
            {Object.entries(TEMPLATES).map(([key, v]) => (
              <button
                key={key}
                role="radio"
                aria-checked={tpl === key}
                className={`tpl ${tpl === key ? 'is-on' : ''}`}
                onClick={() => setTpl(key)}
              >
                <span className={`tpl-shape shape-${key}`} />
                <span className="tpl-name">{v.label}</span>
                <span className="tpl-hint">{v.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="share-block share-preview">
          <h3 className="sub-title">② 預覽 · {t.w} × {t.h}</h3>
          <div className="preview-frame">
            <canvas ref={canvasRef} className="preview-canvas" />
          </div>
        </div>

        <div className="share-block share-actions">
          <h3 className="sub-title">③ 下載或複製</h3>
          <button className="btn primary wide" onClick={download}>下載 PNG</button>
          <button className="btn ghost wide" onClick={copy}>複製圖片</button>
          <p className="muted small">圖片在你的瀏覽器中產生，不會上傳到任何伺服器。</p>
          <p className="toast" role="status" aria-live="polite">{msg}</p>
        </div>
      </div>
    </Block>
  );
}
