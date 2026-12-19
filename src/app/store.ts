import { useSyncExternalStore } from 'react';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import type { DbState } from '@/data/db';
import { loadDb, saveDb, type LoadStatus } from '@/data/storage/loadDb';
import { BACKUP_KEY_PREFIX, listFormeKeys, removeRaw } from '@/data/storage/localStorageAdapter';
import { fail, ok, type Result } from '@/shared/result/result';

/**
 * Единое хранилище приложения. Компоненты читают состояние через useStore
 * и меняют его только через commitDb, который применяет сервис и сохраняет результат.
 */
export interface StoreSnapshot {
  db: DbState;
  /** Статус загрузки: показывается баннером, если данные восстановлены или хранилище недоступно. */
  status: LoadStatus;
  /** Ошибка записи. Состояние в памяти остаётся актуальным, но при перезагрузке может откатиться. */
  persistError: string | null;
}

const initial = loadDb();
let snapshot: StoreSnapshot = { db: initial.state, status: initial.status, persistError: null };
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): StoreSnapshot {
  return snapshot;
}

export function useStore(): StoreSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Применяет операцию к актуальному состоянию и сохраняет результат одной записью.
 * Ошибка операции не меняет данные. Операции, которые возвращают дополнительные данные
 * (например, созданный заказ), используют `db` из результата.
 */
export function commitWithResult<T extends { db: DbState }, E extends { code: string; message: string; fields?: Record<string, string> }>(
  operation: (db: DbState) => Result<T, E>,
): Result<T, E> {
  const result = operation(snapshot.db);
  if (!result.ok) return result;
  const write = saveDb(result.value.db);
  snapshot = { ...snapshot, db: result.value.db, persistError: write.ok ? null : write.reason };
  emit();
  return result;
}

export function commitDb<E extends { code: string; message: string; fields?: Record<string, string> }>(
  operation: (db: DbState) => Result<DbState, E>,
): Result<DbState, E> {
  const result = operation(snapshot.db);
  if (!result.ok) return result;
  const write = saveDb(result.value);
  snapshot = {
    ...snapshot,
    db: result.value,
    persistError: write.ok ? null : write.reason,
  };
  emit();
  return result;
}
/**
 * Возвращает исходные данные магазина: без пользовательских заказов, корзины и сессии.
 * Резервные копии повреждённых данных тоже удаляются, чтобы не копить устаревшие файлы.
 */
export function resetDemoData(): void {
  for (const key of listFormeKeys()) {
    if (key.startsWith(BACKUP_KEY_PREFIX)) removeRaw(key);
  }
  commitDb(() => ok(buildSeedDb()));
}

export function dismissStatusBanner(): void {
  snapshot = { ...snapshot, status: { kind: 'loaded' } };
  emit();
}

export { fail, ok };





/** Мутация без ошибки (сессия, сброс): применяет функцию к состоянию и сохраняет. */
export function updateDb(update: (db: DbState) => DbState): void {
  commitDb((db) => ok(update(db)));
}
