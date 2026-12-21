import { beforeEach, describe, expect, it } from 'vitest';
import { buildSeedDb, SEED_BRANDS, SEED_CATEGORIES } from '@/data/seed/buildSeedDb';
import { DB_KEY, BACKUP_KEY_PREFIX } from '@/data/storage/localStorageAdapter';
import { loadDb, saveDb } from '@/data/storage/loadDb';
import { DB_SCHEMA_VERSION } from '@/data/db';
import { changeOrderStatus, confirmDemoPayment } from '@/features/orders/orderService';
import { canTransition } from '@/entities/order/model';
import { filterProducts, DEFAULT_FILTERS, filtersFromParams, filtersToParams, sortProducts } from '@/features/catalog/catalogQuery';
import { switchKeyboardLayout } from '@/shared/lib/keyboardLayout';
import { formatPrice } from '@/shared/lib/money';

/** Сессия администратора для тестов без знания пароля: проверяет только роль, а не пароль. */
const asAdmin = (db: ReturnType<typeof buildSeedDb>) => ({ ...db, session: { userId: 'user-admin' } });
import { upsertProduct, deleteCategory } from '@/features/admin/adminService';
import { must } from './helpers';

/** Пароль из окружения: в репозитории не хранится. Без него тесты входа администратора пропускаются. */


beforeEach(() => {
  localStorage.clear();
});

describe('seed', () => {
  it('содержит достаточное количество данных по ТЗ', () => {
    const db = buildSeedDb();
    expect(db.products.length).toBeGreaterThanOrEqual(60);
    expect(SEED_CATEGORIES.length).toBeGreaterThanOrEqual(6);
    expect(SEED_CATEGORIES.length).toBeLessThanOrEqual(8);
    expect(SEED_BRANDS.length).toBeGreaterThanOrEqual(8);
    expect(SEED_BRANDS.length).toBeLessThanOrEqual(10);
    expect(db.users.map((u) => u.email)).toEqual(['customer@forme.local', 'admin@forme.local']);
  });

  it('ссылки товаров на бренды и категории не битые', () => {
    const db = buildSeedDb();
    const brands = new Set(db.brands.map((b) => b.id));
    const categories = new Set(db.categories.map((c) => c.id));
    for (const p of db.products) {
      expect(brands.has(p.brandId)).toBe(true);
      expect(categories.has(p.categoryId)).toBe(true);
      expect(Number.isInteger(p.price)).toBe(true);
    }
  });

  it('seed содержит заказы с разными статусами', () => {
    const statuses = new Set(buildSeedDb().orders.map((o) => o.status));
    expect(statuses.size).toBeGreaterThanOrEqual(2);
  });

});

describe('хранилище', () => {
  it('первый запуск записывает seed', () => {
    const result = loadDb();
    expect(result.status.kind).toBe('fresh');
    expect(localStorage.getItem(DB_KEY)).not.toBeNull();
  });

  it('обычный запуск не перезаписывает изменения пользователя', () => {
    const first = loadDb();
    const changed = { ...first.state, cart: [{ productId: must(first.state.products[0]).id, variantId: must(must(first.state.products[0]).variants[0]).id, quantity: 2 }] };
    saveDb(changed);
    const second = loadDb();
    expect(second.status.kind).toBe('loaded');
    expect(second.state.cart).toHaveLength(1);
  });

  it('повреждённые данные не приводят к падению и сохраняются в резервную копию', () => {
    localStorage.setItem(DB_KEY, '{not json');
    const result = loadDb();
    expect(result.status.kind).toBe('recovered');
    expect(result.state.products.length).toBeGreaterThanOrEqual(60);
    const backups = Object.keys(localStorage).filter((k) => k.startsWith(BACKUP_KEY_PREFIX));
    expect(backups.length).toBe(1);
  });

  it('данные структурно неверной формы отклоняются, а не используются', () => {
    localStorage.setItem(DB_KEY, JSON.stringify({ schemaVersion: DB_SCHEMA_VERSION, products: 'oops' }));
    expect(loadDb().status.kind).toBe('recovered');
  });

  it('данные более новой версии не трогаются', () => {
    localStorage.setItem(DB_KEY, JSON.stringify({ schemaVersion: DB_SCHEMA_VERSION + 1 }));
    expect(loadDb().status.kind).toBe('recovered');
  });
});

describe('статусы заказов', () => {
  it('запрещает недопустимые переходы', () => {
    expect(canTransition('new', 'delivered')).toBe(false);
    expect(canTransition('paid', 'processing')).toBe(true);
    expect(canTransition('delivered', 'cancelled')).toBe(false);
  });

  it('изменение статуса пишет историю и применяется только администратору', () => {
    const db = buildSeedDb();
    const order = db.orders.find((o) => o.status === 'paid');
    if (!order) throw new Error('нет оплаченного заказа в seed');
    expect(changeOrderStatus(db, order.id, 'processing').ok).toBe(false);

    const admin = { ok: true as const, value: asAdmin(db) };
    const changed = changeOrderStatus(admin.value, order.id, 'processing');
    expect(changed.ok).toBe(true);
    if (changed.ok) {
      const updated = changed.value.orders.find((o) => o.id === order.id);
      expect(updated?.status).toBe('processing');
      expect(updated?.statusHistory.at(-1)?.status).toBe('processing');
    }
  });

  it('демо-оплата переводит заказ в «Оплачен»', () => {
    const db = buildSeedDb();
    const order = db.orders.find((o) => o.status === 'awaiting_payment');
    if (!order) throw new Error('нет заказа, ожидающего оплаты');
    const paid = confirmDemoPayment(db, order.id);
    expect(paid.ok).toBe(true);
    if (paid.ok) expect(paid.value.orders.find((o) => o.id === order.id)?.status).toBe('paid');
  });

  it('отмена возвращает товары на склад', () => {
    const db = buildSeedDb();
    const order = db.orders.find((o) => o.status === 'new' || o.status === 'awaiting_payment');
    if (!order) throw new Error('нет подходящего заказа');
    const admin = { ok: true as const, value: asAdmin(db) };
    const item = must(order.items[0]);
    const before = must(admin.value.products.find((p) => p.id === item.productId)).stock;
    const cancelled = changeOrderStatus(admin.value, order.id, 'cancelled');
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      const after = must(cancelled.value.products.find((p) => p.id === item.productId)).stock;
      expect(after).toBe(before + order.items.filter((i) => i.productId === item.productId).reduce((a, i) => a + i.quantity, 0));
    }
  });
});

describe('поиск и фильтры', () => {
  const db = buildSeedDb();
  const search = (q: string) => filterProducts(db.products, { ...DEFAULT_FILTERS, query: q }, db.brands, db.categories);

  it('поиск без учёта регистра и по частичному совпадению', () => {
    expect(search('КРОСС').length).toBeGreaterThan(0);
    expect(search('кросс').length).toBe(search('КРОСС').length);
  });

  it('поиск по бренду и категории', () => {
    expect(search('kestrel').every((p) => p.brandId === 'brand-kestrel' || p.name.toLowerCase().includes('kestrel'))).toBe(true);
    expect(search('туризм').length).toBeGreaterThan(0);
  });

  it('запрос в английской раскладке: rhjccjdrb → кроссовки', () => {
    expect(switchKeyboardLayout('rhjccjdrb')).toBe('кроссовки');
    expect(search('rhjccjdrb').length).toBe(search('кроссовки').length);
    expect(search('rhjccjdrb').length).toBeGreaterThan(0);
  });

  it('пример из ТЗ rjhjcrjdrb не даёт «кроссовки» — это зафиксировано отдельно', () => {
    expect(switchKeyboardLayout('rjhjcrjdrb')).toBe('коросковки');
  });

  it('несуществующий запрос даёт пустой результат, а не случайные совпадения', () => {
    expect(search('zzzqqqxxx')).toHaveLength(0);
  });

  it('фильтр по цене и наличию', () => {
    const cheap = filterProducts(db.products, { ...DEFAULT_FILTERS, maxPrice: 2000 }, db.brands, db.categories);
    expect(cheap.every((p) => p.price <= 2000)).toBe(true);
    const inStock = filterProducts(db.products, { ...DEFAULT_FILTERS, inStockOnly: true }, db.brands, db.categories);
    expect(inStock.every((p) => p.stock > 0)).toBe(true);
  });

  it('сортировка по цене', () => {
    const asc = sortProducts(db.products, 'price_asc');
    for (let i = 1; i < asc.length; i += 1) expect(must(asc[i]).price).toBeGreaterThanOrEqual(must(asc[i - 1]).price);
  });

  it('ссылки категорий в шапке ведут на существующие категории с товарами', () => {
    const categoryLinks = ['cat-running', 'cat-fitness', 'cat-outdoor'];
    for (const id of categoryLinks) {
      expect(db.categories.some((c) => c.id === id)).toBe(true);
      const filters = filtersFromParams(new URLSearchParams({ category: id }));
      expect(filterProducts(db.products, filters, db.brands, db.categories).length).toBeGreaterThan(0);
    }
  });
  it('параметры адреса сохраняют фильтры', () => {
    const params = filtersToParams({ ...DEFAULT_FILTERS, query: 'бег', sort: 'price_desc', inStockOnly: true });
    expect(filtersFromParams(params)).toMatchObject({ query: 'бег', sort: 'price_desc', inStockOnly: true });
  });
});

describe('админ-сервисы', () => {
  it('товар не сохраняется без прав администратора', () => {
    const db = buildSeedDb();
    const result = upsertProduct(db, { name: 'Тест', brandId: 'brand-forma', categoryId: 'cat-fitness', price: '1000', stock: '5', description: '', isActive: true, variantKind: 'one', imageRef: null }, null);
    expect(result.ok).toBe(false);
  });

  it('валидация: цена дробная или отрицательная отклоняется', () => {
    const db = { ok: true as const, value: asAdmin(buildSeedDb()) };
    const result = upsertProduct(db.value, { name: 'Тест', brandId: 'brand-forma', categoryId: 'cat-fitness', price: '10.5', stock: '-1', description: '', isActive: true, variantKind: 'one', imageRef: null }, null);
    expect(result.ok).toBe(false);
    if (!result.ok && 'fields' in result.error) {
      expect(result.error.fields?.price).toBeDefined();
      expect(result.error.fields?.stock).toBeDefined();
    }
  });

  it('категорию с товарами нельзя удалить без переноса', () => {
    const db = asAdmin(buildSeedDb());
    const result = deleteCategory(db, 'cat-running', null);
    expect(result.ok).toBe(false);
  });

  it('категорию можно удалить с переносом товаров', () => {
    const db = asAdmin(buildSeedDb());
    const result = deleteCategory(db, 'cat-running', 'cat-fitness');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.products.some((p) => p.categoryId === 'cat-running')).toBe(false);
  });
});

describe('деньги', () => {
  it('форматирует рубли без дробной части', () => {
    expect(formatPrice(12990)).toMatch(/12\s990/);
  });
});





