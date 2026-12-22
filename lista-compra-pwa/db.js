// db.js - Capa de persistencia con IndexedDB
const DB_NAME = 'lista-compra-db';
const DB_VERSION = 1;

const DB = (() => {
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('products')) {
          const store = db.createObjectStore('products', { keyPath: 'id' });
          store.createIndex('by_name', 'name', { unique: false });
          store.createIndex('by_supermarket', 'supermarket', { unique: false });
          store.createIndex('by_category', 'category', { unique: false });
          store.createIndex('by_inList', 'inList', { unique: false });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function getAllProducts() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('products', 'readonly');
      const store = t.objectStore('products');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function getProduct(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('products', 'readonly');
      const req = t.objectStore('products').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function putProduct(product) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('products', 'readwrite');
      t.objectStore('products').put(product);
      t.oncomplete = () => resolve(product);
      t.onerror = () => reject(t.error);
    });
  }

  async function deleteProduct(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('products', 'readwrite');
      t.objectStore('products').delete(id);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async function bulkPutProducts(products) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('products', 'readwrite');
      const store = t.objectStore('products');
      for (const p of products) store.put(p);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async function clearProducts() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('products', 'readwrite');
      t.objectStore('products').clear();
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async function getSetting(key) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('settings', 'readonly');
      const req = t.objectStore('settings').get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : undefined);
      req.onerror = () => reject(req.error);
    });
  }

  async function setSetting(key, value) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('settings', 'readwrite');
      t.objectStore('settings').put({ key, value });
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async function getAllSettings() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('settings', 'readonly');
      const req = t.objectStore('settings').getAll();
      req.onsuccess = () => {
        const out = {};
        for (const row of req.result || []) out[row.key] = row.value;
        resolve(out);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function setSettings(obj) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction('settings', 'readwrite');
      const store = t.objectStore('settings');
      for (const [key, value] of Object.entries(obj)) store.put({ key, value });
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  return {
    open,
    getAllProducts,
    getProduct,
    putProduct,
    deleteProduct,
    bulkPutProducts,
    clearProducts,
    getSetting,
    setSetting,
    getAllSettings,
    setSettings
  };
})();
