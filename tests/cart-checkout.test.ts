import { describe, expect, it } from 'vitest';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import type { DbState } from '@/data/db';
import { addToCart, buildCartView, setCartQuantity, maxQuantityFor } from '@/features/cart/cartService';
import { cartSubtotal } from '@/features/cart/selectors';
import { placeOrder } from '@/features/checkout/checkoutService';
import { calculateDeliveryCost } from '@/entities/order/factory';
import { FREE_DELIVERY_THRESHOLD, COURIER_DELIVERY_COST } from '@/entities/order/model';
import { generateOrderNumber } from '@/shared/lib/ids';
import { must } from './helpers';

const VALID_FORM = {
  name: 'Иван Петров',
  phone: '+7 900 000-00-01',
  email: 'customer@forme.local',
  deliveryMethod: 'courier',
  address: 'г. Москва, ул. Тестовая, 1',
  comment: '',
  captchaPassed: true,
};

function withProduct(db: DbState, slug: string) {
  const product = db.products.find((p) => p.slug === slug);
  if (!product) throw new Error(`нет товара ${slug}`);
  return product;
}

describe('корзина', () => {
  it('не добавляет больше остатка', () => {
    const db = buildSeedDb();
    const product = db.products.find((p) => p.stock > 0);
    if (!product) throw new Error('нет товара в наличии');
    const variantId = product.variants[0]?.id ?? '';
    const result = addToCart(db, product.id, variantId, product.stock + 1);
    expect(result.ok).toBe(false);
  });

  it('объединяет одинаковый товар и вариант в одну строку', () => {
    const db = buildSeedDb();
    const product = db.products.find((p) => p.stock >= 2 && p.variants.length > 0);
    if (!product) throw new Error('нет подходящего товара');
    const variantId = product.variants[0]?.id ?? '';
    const once = addToCart(db, product.id, variantId, 1);
    if (!once.ok) throw new Error('не добавилось');
    const twice = addToCart(once.value, product.id, variantId, 1);
    if (!twice.ok) throw new Error('не добавилось второй раз');
    expect(twice.value.cart).toHaveLength(1);
    expect(twice.value.cart[0]?.quantity).toBe(2);
  });

  it('не принимает неверный вариант', () => {
    const db = buildSeedDb();
    const product = db.products[0];
    if (!product) throw new Error('нет товара');
    const result = addToCart(db, product.id, 'no-such-variant');
    expect(result.ok).toBe(false);
  });

  it('пересчитывает сумму по актуальной цене из каталога', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 2));
    const withItem = addToCart(db, product.id, must(product.variants[0]).id, 2);
    if (!withItem.ok) throw new Error('не добавилось');
    expect(cartSubtotal(withItem.value)).toBe(product.price * 2);
  });

  it('ограничивает количество остатком при изменении', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 1));
    const added = addToCart(db, product.id, must(product.variants[0]).id, 1);
    if (!added.ok) throw new Error('не добавилось');
    const over = setCartQuantity(added.value, product.id, must(product.variants[0]).id, product.stock + 5);
    expect(over.ok).toBe(false);
    expect(maxQuantityFor(product)).toBeLessThanOrEqual(99);
  });

  it('помечает строку, если товар сняли с продажи', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 1));
    const added = addToCart(db, product.id, must(product.variants[0]).id, 1);
    if (!added.ok) throw new Error('не добавилось');
    const hidden: DbState = {
      ...added.value,
      products: added.value.products.map((p) => (p.id === product.id ? { ...p, isActive: false } : p)),
    };
    expect(buildCartView(hidden)[0]?.problem).toBe('Товара нет в наличии');
  });
});

describe('доставка и итог', () => {
  it('курьер бесплатен от порога, самовывоз бесплатен всегда', () => {
    expect(calculateDeliveryCost('courier', FREE_DELIVERY_THRESHOLD)).toBe(0);
    expect(calculateDeliveryCost('courier', FREE_DELIVERY_THRESHOLD - 1)).toBe(COURIER_DELIVERY_COST);
    expect(calculateDeliveryCost('pickup', 100)).toBe(0);
  });
});

describe('оформление заказа', () => {
  it('отказывает без прохождения CAPTCHA', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 1));
    const cart = addToCart(db, product.id, must(product.variants[0]).id, 1);
    if (!cart.ok) throw new Error('не добавилось');
    const result = placeOrder(cart.value, { ...VALID_FORM, captchaPassed: false });
    expect(result.ok).toBe(false);
  });

  it('отказывает для пустой корзины', () => {
    const result = placeOrder(buildSeedDb(), VALID_FORM);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('empty_cart');
  });

  it('создаёт заказ, уменьшает остаток и очищает корзину; исходное состояние не меняется', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 2));
    const cart = addToCart(db, product.id, must(product.variants[0]).id, 2);
    if (!cart.ok) throw new Error('не добавилось');
    const before = JSON.stringify(cart.value);

    const result = placeOrder(cart.value, VALID_FORM, new Date('2026-06-01T10:00:00Z'), () => 0.5);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(JSON.stringify(cart.value)).toBe(before);
    expect(result.value.db.cart).toHaveLength(0);
    const updated = withProduct(result.value.db, product.slug);
    expect(updated.stock).toBe(product.stock - 2);
    expect(result.value.order.items[0]?.unitPrice).toBe(product.price);
    expect(result.value.order.total).toBe(result.value.order.subtotal + result.value.order.deliveryCost);
    expect(result.value.order.statusHistory[0]?.status).toBe('new');
  });

  it('не позволяет заказать больше остатка и не меняет данные при ошибке', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 1));
    const cart = addToCart(db, product.id, must(product.variants[0]).id, 1);
    if (!cart.ok) throw new Error('не добавилось');
    // Имитация: остаток уменьшился после добавления в корзину (другая вкладка).
    const reduced: DbState = {
      ...cart.value,
      products: cart.value.products.map((p) => (p.id === product.id ? { ...p, stock: 0 } : p)),
    };
    const result = placeOrder(reduced, VALID_FORM);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('stock_problem');
  });

  it('возвращает ошибки полей формы', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 1));
    const cart = addToCart(db, product.id, must(product.variants[0]).id, 1);
    if (!cart.ok) throw new Error('не добавилось');
    const result = placeOrder(cart.value, { ...VALID_FORM, name: 'И', email: 'not-email' });
    expect(result.ok).toBe(false);
    if (!result.ok && result.error.fields) {
      expect(result.error.fields.name).toBeDefined();
      expect(result.error.fields.email).toBeDefined();
    }
  });
});

describe('номер заказа', () => {
  it('генерирует уникальный номер, пропуская занятые', () => {
    const existing = new Set(['FM-20260601-0000']);
    const values = [0, 0, 0.5];
    let i = 0;
    const number = generateOrderNumber(existing, new Date(2026, 5, 1), () => values[i++] ?? 0.9);
    expect(number).toMatch(/^FM-20260601-\d{4}$/);
    expect(existing.has(number)).toBe(false);
  });
});
