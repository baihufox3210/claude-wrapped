import { useEffect, useRef, useState } from 'react';
import { PROJECTS_PATH, detectPlatform, pickMode } from '../lib/picker.js';

const HIDDEN_TIP = {
  mac: '在選取視窗按 ⌘⇧G 貼上路徑，或按 ⌘⇧. 顯示隱藏資料夾。',
  win: '在檔案總管的網址列貼上路徑即可前往。',
  linux: '在選取視窗按 Ctrl+L 貼上路徑，或按 Ctrl+H 顯示隱藏資料夾。',
};

const MODE_NOTE = {
  handle: '瀏覽器會詢問「是否允許此網站查看資料夾」，請選「查看檔案」。這是唯讀授權。',
  input: '瀏覽器可能會顯示「上傳 N 個檔案」之類的確認，這只是讓網頁讀取你選的資料夾。',
  files: '你的瀏覽器不支援選取整個資料夾，請在檔案視窗中一次選取所有 .jsonl 檔。建議改用電腦版瀏覽器。',
};

export default function PickDialog({ open, onCancel, onConfirm }) {
  const ref = useRef(null);
  const [copied, setCopied] = useState(false);
  const [skip, setSkip] = useState(false);
  const platform = detectPlatform();
  const mode = pickMode();
  const path = PROJECTS_PATH[platform];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* 剪貼簿不可用時，使用者仍可手動選取文字 */ }
  };

  const confirm = () => {
    if (skip) localStorage.setItem('cw-skip-guide', '1');
    onConfirm();
  };

  return (
    <dialog
      ref={ref}
      className="pick-dialog"
      onCancel={e => { e.preventDefault(); onCancel(); }}
      onClick={e => { if (e.target === ref.current) onCancel(); }}
      aria-labelledby="pick-title"
    >
      <div className="pick-body">
        <div className="eyebrow">Step 1</div>
        <h2 id="pick-title" className="pick-title">選擇 Claude Code 紀錄資料夾</h2>

        <div className="pick-path">
          <code>{path}</code>
          <button type="button" className="btn ghost sm" onClick={copy}>{copied ? '已複製' : '複製路徑'}</button>
        </div>

        <ol className="pick-steps">
          <li>
            <b>找到資料夾</b>
            <span>{HIDDEN_TIP[platform]}</span>
          </li>
          <li>
            <b>確認瀏覽器提示</b>
            <span>{MODE_NOTE[mode]}</span>
          </li>
          <li>
            <b>自動產生報告</b>
            <span>檔案只在這個分頁裡解析，內容不會傳到任何伺服器。</span>
          </li>
        </ol>

        <label className="pick-skip">
          <input type="checkbox" checked={skip} onChange={e => setSkip(e.target.checked)} />
          下次不要再顯示這個說明
        </label>

        <div className="pick-actions">
          <button type="button" className="btn ghost" onClick={onCancel}>取消</button>
          <button type="button" className="btn primary" onClick={confirm} autoFocus>
            {mode === 'files' ? '選擇檔案' : '選擇資料夾'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
