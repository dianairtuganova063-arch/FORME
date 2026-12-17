/**
 * Единственное место, где приложение обращается к window.localStorage.
 * Все ключи имеют префикс `forme:`. Ошибки доступа не выбрасываются наружу.
 */
export const STORAGE_PREFIX = 'forme:';
export const DB_KEY = `${STORAGE_PREFIX}db`;
export const BACKUP_KEY_PREFIX = `${STORAGE_PREFIX}backup:`;

export type ReadResult =
  | { ok: true; raw: string | null }
  | { ok: false; reason: string };

export type WriteResult = { ok: true } | { ok: false; reason: string };

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readRaw(key: string): ReadResult {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'localStorage недоступен' };
  try {
    return { ok: true, raw: storage.getItem(key) };
  } catch (error) {
    return { ok: false, reason: describe(error) };
  }
}

export function writeRaw(key: string, value: string): WriteResult {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'localStorage недоступен' };
  try {
    storage.setItem(key, value);
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: describe(error) };
  }
}

export function removeRaw(key: string): void {
  try {
    getStorage()?.removeItem(key);
  } catch {
    // Удаление не критично: при ошибке данные будут перезаписаны при следующем сохранении.
  }
}

/** Ключи с префиксом приложения — для резервных копий и сброса. */
export function listFormeKeys(): string[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) keys.push(key);
    }
    return keys;
  } catch {
    return [];
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : 'неизвестная ошибка хранилища';
}
