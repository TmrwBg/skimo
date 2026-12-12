// Persistence: one state object in IndexedDB, with localStorage as a fallback.
const DB = 'skimo-pwa', STORE = 'kv', KEY = 'state';

function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function load() {
  try {
    const db = await open();
    return await new Promise((res, rej) => {
      const q = db.transaction(STORE).objectStore(STORE).get(KEY);
      q.onsuccess = () => res(q.result ?? null);
      q.onerror = () => rej(q.error);
    });
  } catch {
    const s = localStorage.getItem(DB);
    return s ? JSON.parse(s) : null;
  }
}

let pending = null;
export function save(state) {
  // Coalesce bursts of edits (typing) into one write.
  clearTimeout(pending);
  pending = setTimeout(() => saveNow(state), 250);
}

export async function saveNow(state) {
  clearTimeout(pending);
  const copy = JSON.parse(JSON.stringify(state));
  try {
    const db = await open();
    await new Promise((res, rej) => {
      const t = db.transaction(STORE, 'readwrite');
      t.objectStore(STORE).put(copy, KEY);
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  } catch (e) {
    console.error('IndexedDB save failed, using localStorage', e);
    localStorage.setItem(DB, JSON.stringify(copy));
  }
}

// Ask the browser not to evict our data under storage pressure.
export async function persist() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
