/** 브라우저에 기대는 일: 파일 저장과 읽기. Claude 페이지 안에서는 그쪽의 저장 기능을 쓴다. */

/**
 * @param {string} filename @param {string} text
 * @returns {Promise<boolean>} 저장하지 못했으면 false
 */
export async function saveFile(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  if (window.claude?.use) {
    const downloads = await window.claude.use('downloads');
    if (!downloads) return false;
    try {
      await downloads.save({ filename, data: blob });
      return true;
    } catch {
      return false;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

/** 파일 이름에 쓸 수 없는 글자를 뺀다. */
export const fileName = (name) => `${name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim() || '객체'}.json`;

/** 페이지가 새 판으로 바뀌어도 만들던 객체를 이어 간다. Claude 페이지 밖에서는 아무 일도 하지 않는다. */
export function keepAcrossReload(read, restore) {
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ object: read() }));
  if (hot?.ready) hot.ready((data) => { if (typeof data?.object === 'string') restore(data.object); });
  else if (typeof hot?.data?.object === 'string') restore(hot.data.object);
}
