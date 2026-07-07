const DB_NAME = "hirelens-resume-previews";
const DB_VERSION = 1;
const STORE_NAME = "resumes";

type StoredResumePreview = {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  updatedAt: string;
};

function canUseIndexedDb() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openResumeDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (!canUseIndexedDb()) {
      reject(new Error("IndexedDB is not available"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onerror = () => reject(request.error ?? new Error("Could not open resume store"));
    request.onsuccess = () => resolve(request.result);
  });
}

export async function saveResumePreview(id: string, file: File) {
  try {
    const db = await openResumeDb();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const payload: StoredResumePreview = {
        id,
        blob: file,
        name: file.name,
        type: file.type,
        updatedAt: new Date().toISOString(),
      };

      store.put(payload);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not save resume"));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function getResumePreviewUrl(id: string) {
  try {
    const db = await openResumeDb();
    const record = await new Promise<StoredResumePreview | undefined>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result as StoredResumePreview | undefined);
      request.onerror = () => reject(request.error ?? new Error("Could not read resume"));
    });
    db.close();

    if (!record?.blob) return undefined;
    return URL.createObjectURL(record.blob);
  } catch {
    return undefined;
  }
}
