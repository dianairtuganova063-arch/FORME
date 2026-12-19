import { z } from 'zod';
import { DB_SCHEMA_VERSION, DbStateSchema, type DbState } from '@/data/db';
import { BACKUP_KEY_PREFIX, DB_KEY, listFormeKeys, readRaw, removeRaw, writeRaw } from '@/data/storage/localStorageAdapter';
import { fail, ok, type Result } from '@/shared/result/result';

/** Формат файла резервной копии. Меняется только вместе с DB_SCHEMA_VERSION. */
export const BACKUP_FORMAT = 'forme-backup';
export const BACKUP_FORMAT_VERSION = 1;
/** Сколько автокопий хранить в localStorage. */
export const AUTO_BACKUP_KEEP = 3;

export const BackupFileSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.literal(BACKUP_FORMAT_VERSION),
  createdAt: z.string(),
  schemaVersion: z.number().int().positive(),
  db: z.unknown(),
  images: z.record(z.string(), z.string()).default({}),
});

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  createdAt: string;
  schemaVersion: number;
  db: DbState;
  /** id загруженного фото -> data URL. */
  images: Record<string, string>;
}

export type BackupError = { code: 'invalid_file' | 'newer_schema' | 'storage'; message: string };

/** Собирает файл резервной копии из текущего состояния и загруженных фото. */
export function buildBackup(db: DbState, images: Record<string, string>, now: Date = new Date()): BackupFile {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    createdAt: now.toISOString(),
    schemaVersion: DB_SCHEMA_VERSION,
    db,
    images,
  };
}

/** Проверяет текст файла: JSON, формат, схема БД. Никаких изменений состояния. */
export function parseBackup(text: string): Result<BackupFile, BackupError> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail({ code: 'invalid_file', message: 'Файл повреждён или не является резервной копией' });
  }
  const envelope = BackupFileSchema.safeParse(raw);
  if (!envelope.success) return fail({ code: 'invalid_file', message: 'Это не файл резервной копии FORME' });
  if (envelope.data.schemaVersion > DB_SCHEMA_VERSION) {
    return fail({ code: 'newer_schema', message: 'Копия создана более новой версией сайта. Откройте новую версию.' });
  }
  const db = DbStateSchema.safeParse(envelope.data.db);
  if (!db.success) return fail({ code: 'invalid_file', message: 'Данные в копии не прошли проверку' });
  return ok({ ...envelope.data, db: db.data, images: envelope.data.images });
}

/** Сохраняет автокопию текущих данных перед заменой и оставляет только последние AUTO_BACKUP_KEEP. */
export function keepAutoBackup(raw: string, now: Date = new Date()): Result<string, BackupError> {
  const key = `${BACKUP_KEY_PREFIX}${now.getTime()}`;
  const write = writeRaw(key, raw);
  if (!write.ok) return fail({ code: 'storage', message: 'Не удалось сохранить автокопию. Восстановление отменено.' });
  pruneBackups();
  return ok(key);
}

/** Оставляет последние AUTO_BACKUP_KEEP автокопий: ключи содержат метку времени и сортируются по ней. */
function pruneBackups(): void {
  const keys = listFormeKeys().filter((k) => k.startsWith(BACKUP_KEY_PREFIX)).sort();
  for (const key of keys.slice(0, Math.max(0, keys.length - AUTO_BACKUP_KEEP))) removeRaw(key);
}

/** Текущее сохранение как строка для автокопии. */
export function currentDbRaw(): string | null {
  const read = readRaw(DB_KEY);
  return read.ok ? read.raw : null;
}

/**
 * Атомарная замена: автокопия → запись нового состояния. Если автокопия не сохранилась,
 * состояние не меняется. Возвращает данные для commitDb, а запись выполняет вызывающий код.
 */
export function replaceFromBackup(current: string | null, next: BackupFile, now: Date = new Date()): Result<DbState, BackupError> {
  if (current !== null) {
    const kept = keepAutoBackup(current, now);
    if (!kept.ok) return kept;
  }
  return ok(next.db);
}
