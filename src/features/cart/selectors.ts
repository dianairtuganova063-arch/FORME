import type { DbState } from '@/data/db';

/** Количество единиц в корзине. Вычисляется из данных, а не хранится отдельно. */
export function cartCount(db: DbState): number {
  return db.cart.reduce((acc, item) => acc + item.quantity, 0);
}

/** Сумма корзины по актуальным ценам каталога. Строки без товара не учитываются. */
export function cartSubtotal(db: DbState): number {
  return db.cart.reduce((acc, item) => {
    const product = db.products.find((p) => p.id === item.productId);
    return product ? acc + product.price * item.quantity : acc;
  }, 0);
}
