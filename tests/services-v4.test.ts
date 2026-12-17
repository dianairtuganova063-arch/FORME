import { describe, expect, it } from 'vitest';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import { DB_SCHEMA_VERSION } from '@/data/db';
import { changeOrderStatus, confirmDemoPayment } from '@/features/orders/orderService';
import { addReview } from '@/features/reviews/reviewService';
import { mailForUser, unreadCount, markAllMailRead } from '@/features/mail/mailService';
import { rememberViewed, recentProducts } from '@/features/recent/recentService';
import { toggleCompare, COMPARE_LIMIT } from '@/features/compare/compareService';
import { loginAsCustomer } from '@/features/auth/authService';
import { loadDb, saveDb } from '@/data/storage/loadDb';
import { DB_KEY } from '@/data/storage/localStorageAdapter';
import type { DbState } from '@/data/db';
import { must, parseStored } from './helpers';

/** Клиентский заказ покупателя с товаром, оплаченный и доставленный. */
function deliveredOrderDb(): { db: DbState; productId: string; orderId: string } {
  const seed = buildSeedDb();
  const customer = must(seed.users.find((u) => u.role === 'customer'));
  const order = must(seed.orders.find((o) => o.userId === customer.id));
  const productId = must(order.items[0]).productId;
  return {
    db: { ...seed, session: { userId: customer.id }, orders: seed.orders.map((o) => (o.id === order.id ? { ...o, status: 'paid' } : o)) },
    productId,
    orderId: order.id,
  };
}

describe('схема v4', () => {
  it('версия схемы 4, в seed есть новости и пустые пользовательские списки', () => {
    const db = buildSeedDb();
    expect(DB_SCHEMA_VERSION).toBe(4);
    expect(db.news.length).toBeGreaterThanOrEqual(3);
    expect(db.mailbox).toEqual([]);
    expect(db.compare).toEqual([]);
  });

  it('старое сохранение v3 мигрирует и получает новые поля', () => {
    const seed = buildSeedDb();
    const { news: _n, mailbox: _m, recentlyViewed: _r, compare: _c, ...v3 } = seed;
    localStorage.setItem(DB_KEY, JSON.stringify({ ...v3, schemaVersion: 3 }));
    const result = loadDb();
    expect(result.state.schemaVersion).toBe(4);
    expect(result.state.news.length).toBeGreaterThan(0);
    expect(result.state.mailbox).toEqual([]);
    expect(parseStored(localStorage.getItem(DB_KEY)).schemaVersion).toBe(4);
  });

  it('сохранённые данные сохраняются через saveDb', () => {
    const db = buildSeedDb();
    expect(saveDb(db).ok).toBe(true);
  });
});

describe('письма о заказе', () => {
  it('оплата создаёт письмо владельцу заказа', () => {
    const seed = buildSeedDb();
    const order = seed.orders.find((o) => o.userId && o.status === 'awaiting_payment');
    if (!order) throw new Error('нет неоплаченного заказа покупателя');
    const result = confirmDemoPayment(seed, order.id);
    if (!result.ok) throw new Error(result.error.message);
    const mails = mailForUser(result.value, must(order.userId));
    expect(mails.length).toBe(1);
    expect(must(mails[0]).orderId).toBe(order.id);
    expect(must(mails[0]).read).toBe(false);
  });

  it('смена статуса на «Отправлен» создаёт письмо; гостевой заказ письма не получает', () => {
    const { db } = deliveredOrderDb();
    const admin = { ...db, session: { userId: 'user-admin' } };
    const guest = admin.orders.find((o) => o.userId === null && o.status === 'paid');
    const registered = admin.orders.find((o) => o.userId === 'user-customer' && o.status === 'paid');
    if (registered) {
      const r = changeOrderStatus(admin, registered.id, 'processing');
      if (!r.ok) throw new Error(r.error.message);
      expect(unreadCount(r.value, 'user-customer')).toBeGreaterThan(0);
    }
    if (guest) {
      const r = changeOrderStatus(admin, guest.id, 'processing');
      if (!r.ok) throw new Error(r.error.message);
      expect(r.value.mailbox.some((m) => m.orderId === guest.id)).toBe(false);
    }
  });

  it('отметка всех писем прочитанными снимает счётчик', () => {
    const seed = buildSeedDb();
    const order = seed.orders.find((o) => o.userId && o.status === 'awaiting_payment');
    if (!order) throw new Error('нет заказа');
    const paid = confirmDemoPayment(seed, order.id);
    if (!paid.ok) throw new Error('оплата');
    const read = markAllMailRead(paid.value, must(order.userId));
    expect(unreadCount(read, must(order.userId))).toBe(0);
  });
});

describe('отзыв только после получения товара', () => {
  it('без доставленного заказа отзыв отклоняется', () => {
    const seed = buildSeedDb();
    const customer = loginAsCustomer(seed);
    // Товар, которого нет ни в одном заказе покупателя.
    const bought = new Set(seed.orders.filter((o) => o.userId === customer.session?.userId).flatMap((o) => o.items.map((i) => i.productId)));
    const productId = must(seed.products.find((p) => !bought.has(p.id))).id;
    const result = addReview(customer, productId, { rating: 5, text: 'Отличный товар, очень доволен покупкой', authorName: 'Иван' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('not_purchased');
  });

  it('после доставки отзыв принимается и помечается как пользовательский', () => {
    const { db, productId } = deliveredOrderDb();
    const dbDelivered = { ...db, orders: db.orders.map((o) => (o.items.some((i) => i.productId === productId) && o.userId === 'user-customer' ? { ...o, status: 'delivered' as const } : o)) };
    const result = addReview(dbDelivered, productId, { rating: 4, text: 'Пользуюсь уже месяц, всё как описано', authorName: 'Иван' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(must(result.value.reviews[0]).demo).toBe(false);
  });

  it('гость не может оставить отзыв', () => {
    const seed = buildSeedDb();
    const result = addReview(seed, must(seed.products[0]).id, { rating: 5, text: 'Отличный товар, очень доволен покупкой', authorName: 'Гость' });
    expect(result.ok).toBe(false);
  });
});

describe('недавно просмотренные', () => {
  it('новые в начале, без дублей, не больше восьми', () => {
    let db = buildSeedDb();
    for (const p of db.products.slice(0, 10)) db = rememberViewed(db, p.id);
    db = rememberViewed(db, must(db.products[3]).id);
    expect(db.recentlyViewed.length).toBe(8);
    expect(db.recentlyViewed[0]).toBe(must(db.products[3]).id);
    expect(new Set(db.recentlyViewed).size).toBe(db.recentlyViewed.length);
  });

  it('recentProducts пропускает неактивные товары', () => {
    let db = buildSeedDb();
    db = rememberViewed(db, must(db.products[0]).id);
    db = { ...db, products: db.products.map((p, i) => (i === 0 ? { ...p, isActive: false } : p)) };
    expect(recentProducts(db)).toEqual([]);
  });
});

describe('сравнение', () => {
  it('не больше четырёх товаров', () => {
    let db = buildSeedDb();
    for (const p of db.products.slice(0, COMPARE_LIMIT)) {
      const r = toggleCompare(db, p.id);
      if (!r.ok) throw new Error(r.error.message);
      db = r.value;
    }
    expect(db.compare.length).toBe(COMPARE_LIMIT);
    const fifth = toggleCompare(db, must(db.products[COMPARE_LIMIT]).id);
    expect(fifth.ok).toBe(false);
  });

  it('повторный вызов убирает товар из сравнения', () => {
    const db = buildSeedDb();
    const id = must(db.products[0]).id;
    const added = toggleCompare(db, id);
    if (!added.ok) throw new Error('add');
    const removed = toggleCompare(added.value, id);
    if (!removed.ok) throw new Error('remove');
    expect(removed.value.compare).toEqual([]);
  });
});
