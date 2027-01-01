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
export const fileName = (name, empty = '객체') => `${name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim() || empty}.json`;

/** 페이지가 새 판으로 바뀌어도 만들던 객체를 이어 간다. Claude 페이지 밖에서는 아무 일도 하지 않는다. */
export function keepAcrossReload(read, restore) {
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ object: read() }));
  if (hot?.ready) hot.ready((data) => { if (typeof data?.object === 'string') restore(data.object); });
  else if (typeof hot?.data?.object === 'string') restore(hot.data.object);
}

/** 이미지 파일을 읽어 긴 변이 side를 넘지 않는 data: 주소로 바꾼다. 읽을 수 없으면 null */
export async function readPicture(file, side) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const ratio = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return file.type === 'image/jpeg' ? canvas.toDataURL('image/jpeg', 0.88) : canvas.toDataURL('image/webp', 0.92);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 이 브라우저에만 남기는 자동 저장. 저장소를 쓸 수 없으면 조용히 건너뛴다. */
export function autosaver(name) {
  const store = (mode, act) => new Promise((resolve) => {
    try {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('drafts');
      request.onerror = () => resolve(null);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('drafts', mode);
        const job = act(tx.objectStore('drafts'));
        tx.oncomplete = () => { db.close(); resolve(job.result ?? true); };
        tx.onerror = tx.onabort = () => { db.close(); resolve(null); };
      };
    } catch {
      resolve(null);
    }
  });
  return {
    /** @returns {Promise<boolean>} */
    save: async (draft) => (await store('readwrite', (s) => s.put(draft, 'last'))) !== null,
    load: async () => {
      const draft = await store('readonly', (s) => s.get('last'));
      return typeof draft?.text === 'string' ? draft : null;
    },
  };
}
