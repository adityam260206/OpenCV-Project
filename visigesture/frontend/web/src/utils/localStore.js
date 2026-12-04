/**
 * Minimal IndexedDB key-value store for recorded training samples. Training data never
 * leaves the browser (consistent with VisiGesture's privacy-first design).
 */
const DB_NAME = 'visigesture-lab';
const STORE = 'kv';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export function kvGet(key) {
  return run('readonly', (store) => store.get(key));
}

export function kvSet(key, value) {
  return run('readwrite', (store) => store.put(value, key));
}

export function kvDelete(key) {
  return run('readwrite', (store) => store.delete(key));
}
