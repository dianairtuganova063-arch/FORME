import { createImageStore, MemoryImageStore, type ImageStore } from './imageStore';

export interface ImageStoreResolution {
  store: ImageStore;
  persistent: boolean;
}

let pending: Promise<ImageStoreResolution> | null = null;

/** Ленивая инициализация хранилища изображений без побочных эффектов при импорте. */
export function ensureImageStore(): Promise<ImageStoreResolution> {
  if (pending === null) {
    pending = createImageStore().catch(() => ({
      store: new MemoryImageStore(),
      persistent: false,
    }));
  }
  return pending;
}

export async function getImageStore(): Promise<ImageStore> {
  const { store } = await ensureImageStore();
  return store;
}
