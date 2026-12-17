import type { DbState } from '@/data/db';

const RECENT_LIMIT = 8;

/** Запоминает просмотр товара: новые в начале, без дублей, не больше восьми. */
export function rememberViewed(db: DbState, productId: string): DbState {
  if (db.recentlyViewed[0] === productId) return db;
  const next = [productId, ...db.recentlyViewed.filter((id) => id !== productId)].slice(0, RECENT_LIMIT);
  return { ...db, recentlyViewed: next };
}

/** Товары из недавно просмотренных, в порядке просмотра. Неактивные и удалённые пропускаются. */
export function recentProducts(db: DbState, excludeId?: string) {
  return db.recentlyViewed
    .filter((id) => id !== excludeId)
    .map((id) => db.products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isActive));
}
