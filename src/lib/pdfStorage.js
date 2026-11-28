const DB_NAME = "wipeout-s2-files";
const STORE_NAME = "rulebooks";

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Could not open local PDF storage"));
  });
}

export async function saveLocalPdf(file, key = "official-rulebook-pdf") {
  const db = await openDb();
  const buffer = await file.arrayBuffer();
  const payload = {
    name: file.name || "WIPEOUT-Document.pdf",
    type: file.type || "application/pdf",
    size: file.size || buffer.byteLength,
    updatedAt: new Date().toISOString(),
    buffer,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(payload, key);
    tx.oncomplete = () => resolve(payload);
    tx.onerror = () => reject(tx.error || new Error("Could not save PDF locally"));
  });
}

export async function loadLocalPdf(key = "official-rulebook-pdf") {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => {
      const val = req.result;
      if (!val || !val.buffer) {
        resolve(null);
        return;
      }
      const blob = new Blob([val.buffer], { type: val.type || "application/pdf" });
      resolve({
        name: val.name,
        size: val.size,
        updatedAt: val.updatedAt,
        blob,
      });
    };
    req.onerror = () => reject(req.error || new Error("Could not read PDF locally"));
  });
}

export async function clearLocalPdf(key = "official-rulebook-pdf") {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Backward-compatible aliases
export const saveLocalRulebookPdf = (file) => saveLocalPdf(file, "official-rulebook-pdf");
export const loadLocalRulebookPdf = () => loadLocalPdf("official-rulebook-pdf");
export const clearLocalRulebookPdf = () => clearLocalPdf("official-rulebook-pdf");

export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
