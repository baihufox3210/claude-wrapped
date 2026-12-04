// 拖放資料夾時，DataTransfer.files 只會給出資料夾本身，必須用 webkitGetAsEntry 遞迴取得檔案。
export async function filesFromDrop(dataTransfer) {
  // 必須在 drop 事件內同步取得 entry，之後才能非同步讀取
  const entries = [...dataTransfer.items]
    .filter(i => i.kind === 'file')
    .map(i => i.webkitGetAsEntry?.())
    .filter(Boolean);
  if (!entries.length) return [...dataTransfer.files];

  const out = [];
  const walk = async entry => {
    if (entry.isFile) {
      out.push(await new Promise((res, rej) => entry.file(res, rej)));
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      let batch;
      do {
        batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        for (const child of batch) await walk(child);
      } while (batch.length);
    }
  };
  for (const e of entries) await walk(e);
  return out;
}
