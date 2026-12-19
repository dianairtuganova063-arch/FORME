import { DB_SCHEMA_VERSION, DbStateSchema, type DbState } from '@/data/db';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import {
  BACKUP_KEY_PREFIX,
  DB_KEY,
  readRaw,
  writeRaw,
} from '@/data/storage/localStorageAdapter';

export type LoadStatus =
  | { kind: 'fresh' }
  | { kind: 'loaded' }
  | { kind: 'recovered'; reason: string }
  | { kind: 'unavailable'; reason: string };

export interface LoadResult {
  state: DbState;
  status: LoadStatus;
}

/**
 * Загрузка состояния при старте:
 * - пустое хранилище → seed;
 * - корректные данные той же версии → используются как есть (пользовательские изменения не перезаписываются);
 * - старая версия → миграция;
 * - повреждённые данные → копия сохраняется в backup-ключ, поднимается seed.
 * Никогда не выбрасывает исключение: белого экрана из-за хранилища быть не должно.
 */
export function loadDb(now: Date = new Date()): LoadResult {
  const read = readRaw(DB_KEY);
  if (!read.ok) {
    return {
      state: buildSeedDb(),
      status: { kind: 'unavailable', reason: read.reason },
    };
  }

  if (read.raw === null) {
    const state = buildSeedDb();
    const write = saveDb(state);
    return {
      state,
      status: write.ok ? { kind: 'fresh' } : { kind: 'unavailable', reason: write.reason },
    };
  }

  const migrated = parseAndMigrate(read.raw);
  if (migrated.ok) {
    // Миграция сохраняется сразу: иначе при каждом открытии она повторялась бы из старых данных.
    if (migrated.upgraded) saveDb(migrated.state);
    return { state: migrated.state, status: { kind: 'loaded' } };
  }

  // Повреждённые данные сохраняем для диагностики и поднимаем seed.
  const backupKey = `${BACKUP_KEY_PREFIX}${now.getTime()}`;
  writeRaw(backupKey, read.raw);
  const state = buildSeedDb();
  saveDb(state);
  return { state, status: { kind: 'recovered', reason: migrated.reason } };
}

export type SaveResult = { ok: true } | { ok: false; reason: string };

/** Запись выполняется только после успешно сформированного нового состояния. */
export function saveDb(state: DbState): SaveResult {
  const serialized = JSON.stringify(state);
  return writeRaw(DB_KEY, serialized);
}


type ParseOutcome = { ok: true; state: DbState; upgraded: boolean } | { ok: false; reason: string };

/** Разбирает строку хранилища, при необходимости мигрирует её и проверяет по схеме. */
function parseAndMigrate(raw: string): ParseOutcome {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'Данные хранилища повреждены (некорректный JSON)' };
  }

  const version = readVersion(parsed);
  if (version === null) return { ok: false, reason: 'Нет версии схемы' };
  if (version > DB_SCHEMA_VERSION) {
    return { ok: false, reason: `Версия данных ${version} новее поддерживаемой ${DB_SCHEMA_VERSION}` };
  }

  const needsUpgrade = version < DB_SCHEMA_VERSION;
  // Старую схему мигрируем, а в актуальной обновляем учебные отзывы из seed, не трогая отзывы покупателей.
  const upgraded = needsUpgrade ? migrate(parsed as Record<string, unknown>, version) : refreshDemoReviews(parsed);
  const result = DbStateSchema.safeParse(upgraded);
  const restored = !needsUpgrade && JSON.stringify(upgraded) !== JSON.stringify(parsed);
  if (!result.success) {
    return { ok: false, reason: 'Структура данных не прошла проверку схемы' };
  }
  return { ok: true, state: result.data, upgraded: needsUpgrade || restored };
}

function readVersion(value: unknown): number | null {
  if (typeof value !== 'object' || value === null || !('schemaVersion' in value)) return null;
  const version = value.schemaVersion;
  return typeof version === 'number' && Number.isInteger(version) ? version : null;
}


/**
 * Учебные отзывы (demo: true) всегда берутся из актуального seed: так исправления текстов доходят до
 * уже сохранённых браузеров. Отзывы покупателей (demo: false) не трогаются.
 */
function refreshDemoReviews(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  const data = value as Record<string, unknown>;
  const userReviews = Array.isArray(data.reviews)
    ? (data.reviews as Array<{ demo?: boolean }>).filter((r) => r.demo !== true)
    : [];
  const seedReviews = buildSeedDb().reviews;
  const current = Array.isArray(data.reviews) ? data.reviews : [];
  const same = current.length === seedReviews.length + userReviews.length
    && JSON.stringify(current.filter((r) => (r as { demo?: boolean }).demo === true)) === JSON.stringify(seedReviews);
  if (same) return data;
  return { ...data, reviews: [...userReviews, ...seedReviews] };
}

/** Миграции: версия 1 → 2 добавляет список отзывов. Остальные данные не меняются. */
function migrate(data: Record<string, unknown>, fromVersion: number): unknown {
  let next: Record<string, unknown> = { ...data };
  if (fromVersion < 2) {
    // Старые сохранения не содержат отзывов: подставляем учебные отзывы из seed.
    const seedReviews = buildSeedDb().reviews;
    next = { ...next, reviews: Array.isArray(next.reviews) && next.reviews.length > 0 ? next.reviews : seedReviews, schemaVersion: 2 };
  }
  if (fromVersion < 3) {
    next = { ...next, favorites: Array.isArray(next.favorites) ? next.favorites : [], schemaVersion: 3 };
  }
  if (fromVersion < 4) {
    // Версия 4: новости, сообщения в кабинете, недавно просмотренные и сравнение. Старые данные не меняются.
    const seed = buildSeedDb();
    next = {
      ...next,
      recentlyViewed: Array.isArray(next.recentlyViewed) ? next.recentlyViewed : [],
      compare: Array.isArray(next.compare) ? next.compare : [],
      news: Array.isArray(next.news) && next.news.length > 0 ? next.news : seed.news,
      mailbox: Array.isArray(next.mailbox) ? next.mailbox : [],
      schemaVersion: 4,
    };
  }
  return next;
}







