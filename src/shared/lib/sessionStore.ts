import type { ModuleType } from "../../domain/types";

// Local, automatic "last session" storage. Each module's project is saved as a
// .smc archive Blob (same format as manual Save) under its module key, so a
// page reload no longer wipes uploaded images or edits. IndexedDB is used
// because it can store Blobs directly (localStorage can't). All local, no
// upload — consistent with the app's privacy stance. CSP needs nothing extra.

const DB_NAME = "smc-session";
const STORE = "snapshots";
const DB_VERSION = 1;
const MODULES: ModuleType[] = ["photoPost", "messenger", "microblog"];
const SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000;

type StoredSnapshot = {
  blob?: Blob;
  bytes?: ArrayBuffer;
  savedAt: number;
};

function isStoredSnapshot(value: unknown): value is StoredSnapshot {
  return (
    typeof value === "object" &&
    value !== null &&
    "savedAt" in value &&
    typeof (value as { savedAt?: unknown }).savedAt === "number" &&
    (("blob" in value && (value as { blob?: unknown }).blob instanceof Blob) ||
      ("bytes" in value &&
        (value as { bytes?: unknown }).bytes instanceof ArrayBuffer))
  );
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB open failed"));
  });
}

function write(
  run: (store: IDBObjectStore) => void,
): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite");
        transaction.oncomplete = () => {
          db.close();
          resolve();
        };
        // Aborts (e.g. QuotaExceededError on commit) may fire without onerror.
        transaction.onerror = transaction.onabort = () => {
          db.close();
          reject(transaction.error ?? new Error("IndexedDB write failed"));
        };
        try {
          run(transaction.objectStore(STORE));
        } catch (error) {
          try { transaction.abort(); } catch { /* already inactive */ }
          db.close();
          reject(error);
        }
      }),
  );
}

export async function putSessionSnapshot(
  module: ModuleType,
  blob: Blob,
): Promise<void> {
  const savedAt = Date.now();
  try {
    // The deployed predecessor reads this shape, so prefer it for rollback.
    await write((store) => store.put({ blob, savedAt }, module));
  } catch {
    // Some WebKit versions reject Blob values in IndexedDB. Preserve autosave
    // there using bytes, which this version can read.
    const bytes = await blob.arrayBuffer();
    await write((store) => store.put({ bytes, savedAt }, module));
  }
}

export function deleteSessionSnapshot(module: ModuleType): Promise<void> {
  return write((store) => store.delete(module));
}

export function clearSessionSnapshots(): Promise<void> {
  return write((store) => store.clear());
}

export async function getSessionSnapshots(): Promise<
  Partial<Record<ModuleType, Blob>>
> {
  const db = await openDb();
  try {
    return await new Promise<Partial<Record<ModuleType, Blob>>>(
      (resolve, reject) => {
        const out: Partial<Record<ModuleType, Blob>> = {};
        const transaction = db.transaction(STORE, "readwrite");
        const store = transaction.objectStore(STORE);
        for (const module of MODULES) {
          const request = store.get(module);
          request.onsuccess = () => {
            if (request.result instanceof Blob) {
              out[module] = request.result;
              return;
            }
            if (!isStoredSnapshot(request.result)) return;
            if (Date.now() - request.result.savedAt > SNAPSHOT_TTL_MS) {
              store.delete(module);
              return;
            }
            out[module] =
              request.result.blob ??
              new Blob([request.result.bytes!], { type: "application/zip" });
          };
        }
        transaction.oncomplete = () => resolve(out);
        transaction.onerror = transaction.onabort = () =>
          reject(transaction.error ?? new Error("IndexedDB read failed"));
      },
    );
  } finally {
    db.close();
  }
}
