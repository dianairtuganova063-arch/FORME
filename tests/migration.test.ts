import { beforeEach, describe, expect, it } from 'vitest';
import { DB_KEY } from '@/data/storage/localStorageAdapter';
import { DB_SCHEMA_VERSION } from '@/data/db';
import { loadDb } from '@/data/storage/loadDb';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import { must, parseStored } from './helpers';

beforeEach(() => {
  localStorage.clear();
});

describe('миграция сохранений v1 → v2', () => {
  it('старое сохранение без отзывов получает учебные отзывы и записывается с текущей версией', () => {
    const seed = buildSeedDb();
    const { reviews: _omit, ...v1 } = seed;
    localStorage.setItem(DB_KEY, JSON.stringify({ ...v1, schemaVersion: 1 }));

    const result = loadDb();

    expect(result.status.kind).toBe('loaded');
    expect(result.state.reviews.length).toBe(seed.reviews.length);
    const stored = parseStored(localStorage.getItem(DB_KEY));
    expect(stored.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(Array.isArray(stored.reviews)).toBe(true);
  });

  it('миграция не трогает заказы и корзину пользователя', () => {
    const seed = buildSeedDb();
    const { reviews: _omit, ...v1 } = seed;
    const cart = [{ productId: must(seed.products[0]).id, variantId: must(must(seed.products[0]).variants[0]).id, quantity: 2 }];
    localStorage.setItem(DB_KEY, JSON.stringify({ ...v1, cart, schemaVersion: 1 }));

    const result = loadDb();

    expect(result.state.cart).toEqual(cart);
    expect(result.state.orders.length).toBe(seed.orders.length);
  });

  it('после миграции повторная загрузка не меняет данные', () => {
    const seed = buildSeedDb();
    const { reviews: _omit, ...v1 } = seed;
    localStorage.setItem(DB_KEY, JSON.stringify({ ...v1, schemaVersion: 1 }));
    loadDb();
    const once = localStorage.getItem(DB_KEY);
    loadDb();
    expect(localStorage.getItem(DB_KEY)).toBe(once);
  });
});


describe('восстановление отзывов', () => {
  it('текущая версия с пустым списком отзывов получает учебные отзывы и сохраняет их', () => {
    const seed = buildSeedDb();
    localStorage.setItem(DB_KEY, JSON.stringify({ ...seed, reviews: [], schemaVersion: DB_SCHEMA_VERSION }));
    const result = loadDb();
    expect(result.state.reviews.length).toBe(seed.reviews.length);
    const stored = parseStored(localStorage.getItem(DB_KEY));
    expect(Array.isArray(stored.reviews) && stored.reviews.length).toBe(seed.reviews.length);
  });

  it('пользовательские отзывы сохраняются и не заменяются', () => {
    const seed = buildSeedDb();
    const mine = { id: 'rev-mine', productId: must(seed.products[0]).id, authorName: 'Анна', rating: 5, text: 'Мой собственный отзыв', createdAt: '2026-01-01T00:00:00.000Z', demo: false };
    localStorage.setItem(DB_KEY, JSON.stringify({ ...seed, reviews: [mine], schemaVersion: DB_SCHEMA_VERSION }));
    const result = loadDb();
    // Пользовательский отзыв сохраняется первым; демо-отзывы берутся из актуального seed.
    expect(result.state.reviews[0]).toEqual(mine);
    expect(result.state.reviews.length).toBe(seed.reviews.length + 1);
  });
});
