import { MAX_QUANTITY_PER_LINE, type CartItem } from '@/entities/cart/model';
import { findVariant, isProductAvailable, type Product } from '@/entities/product/model';
import type { DbState } from '@/data/db';
import { fail, ok, type Result } from '@/shared/result/result';

export type CartErrorCode =
  | 'product_not_found'
  | 'product_unavailable'
  | 'variant_invalid'
  | 'out_of_stock'
  | 'quantity_limit';

export type CartError = { code: CartErrorCode; message: string };

/** Максимум единиц товара в корзине — не больше остатка и не больше лимита строки. */
export function maxQuantityFor(product: Product): number {
  return Math.min(product.stock, MAX_QUANTITY_PER_LINE);
}

function findProduct(db: DbState, productId: string): Product | undefined {
  return db.products.find((p) => p.id === productId);
}

export function addToCart(
  db: DbState,
  productId: string,
  variantId: string,
  quantity = 1,
): Result<DbState, CartError> {
  const product = findProduct(db, productId);
  if (!product) return fail({ code: 'product_not_found', message: 'Товар не найден' });
  if (!isProductAvailable(product)) return fail({ code: 'product_unavailable', message: 'Товара нет в наличии' });
  if (!findVariant(product, variantId)) return fail({ code: 'variant_invalid', message: 'Выбранный вариант недоступен' });

  const existing = db.cart.find((i) => i.productId === productId && i.variantId === variantId);
  const requested = (existing?.quantity ?? 0) + quantity;
  const limit = maxQuantityFor(product);
  if (requested > limit) {
    return fail({
      code: product.stock <= limit ? 'out_of_stock' : 'quantity_limit',
      message: `В корзину можно добавить не больше ${limit} шт.`,
    });
  }

  const cart: CartItem[] = existing
    ? db.cart.map((i) => (i === existing ? { ...i, quantity: requested } : i))
    : [...db.cart, { productId, variantId, quantity }];
  return ok({ ...db, cart });
}

export function setCartQuantity(
  db: DbState,
  productId: string,
  variantId: string,
  quantity: number,
): Result<DbState, CartError> {
  const product = findProduct(db, productId);
  if (!product) return fail({ code: 'product_not_found', message: 'Товар не найден' });
  if (quantity < 1) return removeFromCart(db, productId, variantId);
  const limit = maxQuantityFor(product);
  if (quantity > limit) return fail({ code: 'quantity_limit', message: `Доступно не больше ${limit} шт.` });
  const cart = db.cart.map((i) =>
    i.productId === productId && i.variantId === variantId ? { ...i, quantity } : i,
  );
  return ok({ ...db, cart });
}

export function removeFromCart(db: DbState, productId: string, variantId: string): Result<DbState, CartError> {
  return ok({ ...db, cart: db.cart.filter((i) => !(i.productId === productId && i.variantId === variantId)) });
}

export function clearCart(db: DbState): DbState {
  return { ...db, cart: [] };
}

export interface CartLineView {
  key: string;
  item: CartItem;
  product: Product;
  variantLabel: string;
  lineTotal: number;
  /** Товар сняли с продажи или изменился остаток — строку нужно поправить перед оплатой. */
  problem: string | null;
}

/** Представление корзины из актуальных данных каталога. Цена всегда берётся из товара. */
export function buildCartView(db: DbState): CartLineView[] {
  const lines: CartLineView[] = [];
  for (const item of db.cart) {
    const product = findProduct(db, item.productId);
    if (!product) continue;
    const variant = findVariant(product, item.variantId);
    const problem = !isProductAvailable(product)
      ? 'Товара нет в наличии'
      : !variant
        ? 'Вариант недоступен'
        : item.quantity > maxQuantityFor(product)
          ? `Доступно только ${maxQuantityFor(product)} шт.`
          : null;
    lines.push({
      key: `${item.productId}::${item.variantId}`,
      item,
      product,
      variantLabel: variant?.label ?? '—',
      lineTotal: product.price * item.quantity,
      problem,
    });
  }
  return lines;
}
