/**
 * 100% Local Offline Storage via IndexedDB (Fallback to Memory)
 * Zero external API calls, zero cloud tokens, preserves all user artwork locally.
 */

const DB_NAME = 'ProcreateArabicStudioDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_SETTINGS = 'settings';

let dbPromise = null;
const memoryFallback = {
  projects: new Map(),
  settings: new Map(),
};

function openDB() {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
            db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
            db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

export async function listProjects() {
  const db = await openDB();
  if (!db) {
    return Array.from(memoryFallback.projects.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const req = tx.objectStore(STORE_PROJECTS).getAll();
    req.onsuccess = () => {
      const list = (req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      resolve(list);
    };
    req.onerror = () => resolve([]);
  });
}

export async function saveProject(project) {
  const record = { ...project, updatedAt: Date.now() };
  const db = await openDB();
  if (!db) {
    memoryFallback.projects.set(record.id, record);
    return record;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => resolve(record);
  });
}

export async function getProject(id) {
  const db = await openDB();
  if (!db) return memoryFallback.projects.get(id) || null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const req = tx.objectStore(STORE_PROJECTS).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => resolve(null);
  });
}

export async function deleteProject(id) {
  const db = await openDB();
  if (!db) {
    memoryFallback.projects.delete(id);
    return;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function saveSetting(key, value) {
  const db = await openDB();
  if (!db) {
    memoryFallback.settings.set(key, value);
    return;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    tx.objectStore(STORE_SETTINGS).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadSetting(key, defaultValue = null) {
  const db = await openDB();
  if (!db) {
    return memoryFallback.settings.has(key) ? memoryFallback.settings.get(key) : defaultValue;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const req = tx.objectStore(STORE_SETTINGS).get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : defaultValue);
    req.onerror = () => resolve(defaultValue);
  });
}
