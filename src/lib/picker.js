// 選取資料夾的三種方式，依瀏覽器能力自動挑選：
//  handle ─ File System Access API（Chrome / Edge / Opera 桌面版）。
//           授權提示是「允許查看檔案」（唯讀），不會出現「上傳」字樣。
//  input  ─ <input webkitdirectory>（Firefox、Safari、其他 Chromium 以外的桌面瀏覽器）。
//  files  ─ 一般多檔選取（不支援資料夾的行動瀏覽器）。
// 拖放（webkitGetAsEntry）在所有瀏覽器都可用，見 dropfiles.js。

export function pickMode() {
  if (typeof window.showDirectoryPicker === 'function' && window.isSecureContext) return 'handle';
  if ('webkitdirectory' in document.createElement('input')) return 'input';
  return 'files';
}

export function detectPlatform() {
  const p = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  if (p.includes('win')) return 'win';
  if (p.includes('mac') || p.includes('iphone') || p.includes('ipad')) return 'mac';
  return 'linux';
}

export const PROJECTS_PATH = {
  mac: '~/.claude/projects',
  linux: '~/.claude/projects',
  win: '%USERPROFILE%\\.claude\\projects',
};

// 回傳 .jsonl 檔案陣列；使用者取消時回傳 null；無法使用時丟出錯誤（呼叫端改走 input）。
export async function pickWithHandle() {
  let root;
  try {
    root = await window.showDirectoryPicker({ id: 'claude-projects', mode: 'read' });
  } catch (e) {
    if (e?.name === 'AbortError') return null;
    throw e;
  }
  const out = [];
  const walk = async dir => {
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind === 'directory') await walk(handle);
      else if (name.endsWith('.jsonl')) out.push(await handle.getFile());
    }
  };
  await walk(root);
  return out;
}
