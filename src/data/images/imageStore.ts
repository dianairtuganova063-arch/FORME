export { parseImageRef } from './imageRef';
export type { ImageRef } from './imageRef';

export interface ImageStore {
  put(blob: Blob): Promise<string>;
  get(id: string): Promise<Blob | null>;
  remove(id: string): Promise<void>;
  list(): Promise<string[]>;
}

const DB_NAME = 'forme-images';
const STORE_NAME = 'images';

export function createImageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export class IndexedDbImageStore implements ImageStore {
  private readonly dbName: string;
  private readonly storeName: string;
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor(dbName: string = DB_NAME, storeName: string = STORE_NAME) {
    this.dbName = dbName;
    this.storeName = storeName;
  }

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise !== null) return this.dbPromise;

    const promise = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB недоступна'));
        return;
      }
      let request: IDBOpenDBRequest;
      try {
        request = indexedDB.open(this.dbName, 1);
      } catch (error) {
        reject(error instanceof Error ? error : new Error('IndexedDB open failed'));
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
      request.onblocked = () => reject(new Error('IndexedDB open blocked'));
    });

    this.dbPromise = promise;
    void promise.catch(() => {
      if (this.dbPromise === promise) this.dbPromise = null;
    });
    return promise;
  }

  async put(blob: Blob): Promise<string> {
    const db = await this.open();
    const id = createImageId();
    const tx = db.transaction(this.storeName, 'readwrite');
    const done = transactionDone(tx);
    tx.objectStore(this.storeName).put(blob, id);
    await done;
    return id;
  }

  async get(id: string): Promise<Blob | null> {
    const db = await this.open();
    const tx = db.transaction(this.storeName, 'readonly');
    const request = tx.objectStore(this.storeName).get(id) as IDBRequest<unknown>;
    const result = await requestToPromise(request);
    return result instanceof Blob ? result : null;
  }

  async remove(id: string): Promise<void> {
    const db = await this.open();
    const tx = db.transaction(this.storeName, 'readwrite');
    const done = transactionDone(tx);
    tx.objectStore(this.storeName).delete(id);
    await done;
  }

  async list(): Promise<string[]> {
    const db = await this.open();
    const tx = db.transaction(this.storeName, 'readonly');
    const keys = await requestToPromise<IDBValidKey[]>(tx.objectStore(this.storeName).getAllKeys());
    return keys.filter((key): key is string => typeof key === 'string');
  }
}

export class MemoryImageStore implements ImageStore {
  private readonly items = new Map<string, Blob>();

  put(blob: Blob): Promise<string> {
    const id = createImageId();
    this.items.set(id, blob);
    return Promise.resolve(id);
  }

  get(id: string): Promise<Blob | null> {
    return Promise.resolve(this.items.get(id) ?? null);
  }

  remove(id: string): Promise<void> {
    this.items.delete(id);
    return Promise.resolve();
  }

  list(): Promise<string[]> {
    return Promise.resolve([...this.items.keys()]);
  }
}

export interface ImageStoreFactoryResult {
  store: ImageStore;
  persistent: boolean;
}

/** При недоступности IndexedDB переключается на хранилище в памяти: фото не переживут перезагрузку. */
export async function createImageStore(): Promise<ImageStoreFactoryResult> {
  const candidate = new IndexedDbImageStore();
  try {
    await candidate.list();
    return { store: candidate, persistent: true };
  } catch {
    return { store: new MemoryImageStore(), persistent: false };
  }
}
