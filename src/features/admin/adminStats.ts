import type { DbState } from '@/data/db';

export const LOW_STOCK_THRESHOLD = 3;

/** Все показатели вычисляются из текущего состояния. */
export function dashboardStats(db: DbState): {
  activeProducts: number;
  orders: number;
  customers: number;
  lowStock: number;
} {
  return {
    activeProducts: db.products.filter((p) => p.isActive).length,
    orders: db.orders.length,
    customers: db.users.filter((u) => u.role === 'customer').length,
    lowStock: db.products.filter((p) => p.isActive && p.stock <= LOW_STOCK_THRESHOLD).length,
  };
}
