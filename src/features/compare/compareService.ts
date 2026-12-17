import type { DbState } from '@/data/db';
import { fail, ok, type Result } from '@/shared/result/result';

export const COMPARE_LIMIT = 4;

export function isInCompare(db: DbState, productId: string): boolean {
  return db.compare.includes(productId);
}

/** Добавляет или убирает товар из сравнения. Не больше четырёх. */
export function toggleCompare(db: DbState, productId: string): Result<DbState, { code: 'limit' | 'not_found'; message: string }> {
  if (!db.products.some((p) => p.id === productId)) return fail({ code: 'not_found', message: 'Товар не найден' });
  if (isInCompare(db, productId)) return ok({ ...db, compare: db.compare.filter((id) => id !== productId) });
  if (db.compare.length >= COMPARE_LIMIT) {
    return fail({ code: 'limit', message: `Сравнивать можно не больше ${COMPARE_LIMIT} товаров` });
  }
  return ok({ ...db, compare: [...db.compare, productId] });
}

export function clearCompare(db: DbState): DbState {
  return { ...db, compare: [] };
}
