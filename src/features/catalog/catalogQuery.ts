import type { Brand } from '@/entities/brand/model';
import type { Category } from '@/entities/category/model';
import type { Product } from '@/entities/product/model';
import { switchKeyboardLayout } from '@/shared/lib/keyboardLayout';

export type SortKey = 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'name';

export interface CatalogFilters {
  query: string;
  categoryId: string | null;
  brandId: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  sort: SortKey;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  query: '',
  categoryId: null,
  brandId: null,
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  sort: 'featured',
};

export const SORT_LABELS: Readonly<Record<SortKey, string>> = {
  featured: 'Рекомендуемые',
  newest: 'Новинки',
  price_asc: 'Сначала дешевле',
  price_desc: 'Сначала дороже',
  name: 'По названию',
};

/** Нормализация для поиска: регистр, «ё» и лишние пробелы. */
export function normalizeText(value: string): string {
  return value.toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ').trim();
}

interface SearchContext {
  brandById: ReadonlyMap<string, Brand>;
  categoryById: ReadonlyMap<string, Category>;
}

function haystack(product: Product, ctx: SearchContext): string {
  const brand = ctx.brandById.get(product.brandId)?.name ?? '';
  const categoryEntry = ctx.categoryById.get(product.categoryId);
  // В индекс входят название и описание категории: так «кроссовки» находит обувь.
  const category = [categoryEntry?.name ?? '', categoryEntry?.description ?? ''].join(' ');
  return normalizeText([product.name, brand, category, product.description].join(' '));
}

/** Все слова запроса должны встречаться (частичное совпадение). */
function matchesTokens(text: string, query: string): boolean {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  return tokens.every((token) => text.includes(token));
}

export function filterProducts(
  products: readonly Product[],
  filters: CatalogFilters,
  brands: readonly Brand[],
  categories: readonly Category[],
): Product[] {
  const ctx: SearchContext = {
    brandById: new Map(brands.map((b) => [b.id, b])),
    categoryById: new Map(categories.map((c) => [c.id, c])),
  };

  const query = normalizeText(filters.query);
  const base = products.filter((p) => {
    if (!p.isActive) return false;
    if (filters.categoryId && p.categoryId !== filters.categoryId) return false;
    if (filters.brandId && p.brandId !== filters.brandId) return false;
    if (filters.minPrice !== null && p.price < filters.minPrice) return false;
    if (filters.maxPrice !== null && p.price > filters.maxPrice) return false;
    if (filters.inStockOnly && p.stock <= 0) return false;
    return true;
  });

  if (query.length === 0) return sortProducts(base, filters.sort);

  const direct = base.filter((p) => matchesTokens(haystack(p, ctx), query));
  if (direct.length > 0) return sortProducts(direct, filters.sort);

  // Запасной вариант: запрос набран в другой раскладке. Используется только если прямых совпадений нет.
  const switched = switchKeyboardLayout(query);
  if (switched) {
    const fallback = base.filter((p) => matchesTokens(haystack(p, ctx), switched));
    if (fallback.length > 0) return sortProducts(fallback, filters.sort);
  }
  return [];
}

export function sortProducts(products: readonly Product[], sort: SortKey): Product[] {
  const copy = [...products];
  switch (sort) {
    case 'featured':
      return copy.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.name.localeCompare(b.name, 'ru'));
    case 'newest':
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'price_asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }
}

export function activeFilterCount(filters: CatalogFilters): number {
  let count = 0;
  if (filters.categoryId) count += 1;
  if (filters.brandId) count += 1;
  if (filters.minPrice !== null || filters.maxPrice !== null) count += 1;
  if (filters.inStockOnly) count += 1;
  return count;
}

/** Параметры адреса. Фильтры сохраняются при обновлении страницы. */
export function filtersFromParams(params: URLSearchParams): CatalogFilters {
  const num = (key: string): number | null => {
    const raw = params.get(key);
    if (raw === null || raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  };
  const sortRaw = params.get('sort');
  const sort = (Object.keys(SORT_LABELS) as SortKey[]).find((k) => k === sortRaw) ?? 'featured';
  return {
    query: params.get('q') ?? '',
    categoryId: params.get('category'),
    brandId: params.get('brand'),
    minPrice: num('min'),
    maxPrice: num('max'),
    inStockOnly: params.get('stock') === '1',
    sort,
  };
}

export function filtersToParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.categoryId) params.set('category', filters.categoryId);
  if (filters.brandId) params.set('brand', filters.brandId);
  if (filters.minPrice !== null) params.set('min', String(filters.minPrice));
  if (filters.maxPrice !== null) params.set('max', String(filters.maxPrice));
  if (filters.inStockOnly) params.set('stock', '1');
  if (filters.sort !== 'featured') params.set('sort', filters.sort);
  return params;
}
