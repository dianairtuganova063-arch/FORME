import type { DbState } from '@/data/db';
import { ok, type Result } from '@/shared/result/result';

export function isFavorite(db: DbState, productId: string): boolean {
  return db.favorites.includes(productId);
}

/** Переключает товар в избранном. Ошибок нет: товар без наличия тоже можно сохранить. */
export function toggleFavorite(db: DbState, productId: string): Result<DbState, { code: 'not_found'; message: string }> {
  if (!db.products.some((p) => p.id === productId)) {
    return { ok: false, error: { code: 'not_found', message: 'Товар не найден' } };
  }
  const favorites = isFavorite(db, productId)
    ? db.favorites.filter((id) => id !== productId)
    : [...db.favorites, productId];
  return ok({ ...db, favorites });
}
