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
