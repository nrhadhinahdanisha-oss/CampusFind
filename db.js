/* Persistent Storage Layer: IndexedDB with graceful localStorage fallback */
(function () {
  const DB_NAME = "campusfind_db_v1";
  const DB_VERSION = 1;
  const STORE_ITEMS = "items";
  const STORE_META = "meta";
  const LS_KEY = "campusfind_items_fallback_v1";

  let dbPromise = null;
  let useLocalStorage = false;

  function openDB() {
    if (dbPromise) return dbPromise;
    if (!("indexedDB" in window)) {
      useLocalStorage = true;
      return Promise.resolve(null);
    }

    dbPromise = new Promise((resolve) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_ITEMS)) {
            const store = db.createObjectStore(STORE_ITEMS, { keyPath: "id" });
            store.createIndex("createdAt", "createdAt", { unique: false });
            store.createIndex("type", "type", { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_META)) {
            db.createObjectStore(STORE_META, { keyPath: "key" });
          }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          useLocalStorage = true;
          resolve(null);
        };
      } catch (err) {
        useLocalStorage = true;
        resolve(null);
      }
    });

    return dbPromise;
  }

  function lsRead() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function lsWrite(items) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(items));
    } catch (err) {
      console.warn("localStorage quota exceeded:", err);
      throw new Error("Browser storage is full. Try uploading fewer or smaller photos.");
    }
  }

  async function getMeta(key) {
    const db = await openDB();
    if (!db || useLocalStorage) {
      return localStorage.getItem("campusfind_meta_" + key);
    }
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, "readonly");
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = () => resolve(null);
    });
  }

  async function setMeta(key, value) {
    const db = await openDB();
    if (!db || useLocalStorage) {
      localStorage.setItem("campusfind_meta_" + key, String(value));
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getAllItems() {
    const db = await openDB();
    if (!db || useLocalStorage) {
      return lsRead();
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, "readonly");
      const req = tx.objectStore(STORE_ITEMS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveItem(item) {
    const db = await openDB();
    if (!db || useLocalStorage) {
      const items = lsRead();
      const idx = items.findIndex((i) => i.id === item.id);
      if (idx >= 0) items[idx] = item;
      else items.push(item);
      lsWrite(items);
      return item;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, "readwrite");
      tx.objectStore(STORE_ITEMS).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error || new Error("Failed to save item."));
    });
  }

  async function deleteItem(id) {
    const db = await openDB();
    if (!db || useLocalStorage) {
      const items = lsRead().filter((i) => i.id !== id);
      lsWrite(items);
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, "readwrite");
      tx.objectStore(STORE_ITEMS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Failed to delete item."));
    });
  }

  async function replaceAllItems(items) {
    const db = await openDB();
    if (!db || useLocalStorage) {
      lsWrite(items);
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, "readwrite");
      const store = tx.objectStore(STORE_ITEMS);
      store.clear();
      items.forEach((item) => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Failed to replace items."));
    });
  }

  async function initAndSeed(getSeedItems) {
    const initialized = await getMeta("seeded_v1");
    const existing = await getAllItems();
    if (!initialized && existing.length === 0) {
      const seed = getSeedItems();
      await replaceAllItems(seed);
      await setMeta("seeded_v1", "true");
      return seed;
    }
    return existing;
  }

  async function getStorageInfo() {
    const items = await getAllItems();
    const photoCount = items.reduce((sum, item) => sum + (Array.isArray(item.photos) ? item.photos.length : 0), 0);
    const engine = useLocalStorage ? "localStorage (fallback)" : "IndexedDB";
    let approxBytes = 0;
    try {
      approxBytes = new Blob([JSON.stringify(items)]).size;
    } catch {
      approxBytes = 0;
    }
    return {
      engine,
      itemCount: items.length,
      photoCount,
      approxBytes
    };
  }

  window.CampusDB = {
    initAndSeed,
    getAllItems,
    saveItem,
    deleteItem,
    replaceAllItems,
    getStorageInfo
  };
})();
