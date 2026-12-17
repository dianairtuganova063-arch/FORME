import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useStore } from '@/app/store';
import { ProductCard } from '@/entities/product/ProductCard';
import {
  SORT_LABELS,
  activeFilterCount,
  filterProducts,
  filtersFromParams,
  filtersToParams,
  type CatalogFilters,
  type SortKey,
} from '@/features/catalog/catalogQuery';
import { Button, EmptyState, PageTitle, SelectField, TextField } from '@/shared/ui/primitives';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';
import { formatPrice } from '@/shared/lib/money';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

const PAGE_SIZE = 12;

const PRICE_PRESETS: ReadonlyArray<{ label: string; min: number | null; max: number | null }> = [
  { label: 'Любая цена', min: null, max: null },
  { label: 'до 3 000 ₽', min: null, max: 3000 },
  { label: '3 000–10 000 ₽', min: 3000, max: 10000 },
  { label: 'от 10 000 ₽', min: 10000, max: null },
];

export function CatalogPage() {
  const { db } = useStore();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);
  const [searchInput, setSearchInput] = useState(filters.query);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const debouncedQuery = useDebouncedValue(searchInput, 220);

  // Адрес — источник истины. Поле поиска обновляется при переходе назад/вперёд или по ссылке из шапки.
  useEffect(() => {
    setSearchInput(filters.query);
  }, [filters.query]);

  // В адрес пишем запрос только после паузы ввода, чтобы не плодить записи истории.
  useEffect(() => {
    if (debouncedQuery === filters.query) return;
    setParams(filtersToParams({ ...filters, query: debouncedQuery }), { replace: true });
  }, [debouncedQuery, filters, setParams]);

  const results = useMemo(
    () => filterProducts(db.products, { ...filters, query: debouncedQuery }, db.brands, db.categories),
    [db.products, db.brands, db.categories, filters, debouncedQuery],
  );
  const brandById = useMemo(() => new Map(db.brands.map((b) => [b.id, b])), [db.brands]);
  const categoryName = db.categories.find((c) => c.id === filters.categoryId)?.name;
  const brandName = db.brands.find((b) => b.id === filters.brandId)?.name;

  const update = (next: Partial<CatalogFilters>) => {
    setVisible(PAGE_SIZE);
    setParams(filtersToParams({ ...filters, ...next }), { replace: true });
  };
  const reset = () => setParams(new URLSearchParams(), { replace: true });
  const activeCount = activeFilterCount(filters);
  const priceKey = PRICE_PRESETS.findIndex((p) => p.min === filters.minPrice && p.max === filters.maxPrice);

  const filterBody = (
    <div className="flex flex-col gap-6">
      <SelectField
        label="Категория"
        value={filters.categoryId ?? ''}
        onChange={(e) => update({ categoryId: e.currentTarget.value || null })}
      >
        <option value="">Все категории</option>
        {db.categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </SelectField>
      <SelectField label="Бренд" value={filters.brandId ?? ''} onChange={(e) => update({ brandId: e.currentTarget.value || null })}>
        <option value="">Все бренды</option>
        {db.brands.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </SelectField>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Цена</legend>
        {PRICE_PRESETS.map((preset, i) => (
          <label key={preset.label} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input
              type="radio"
              name="price"
              className="h-5 w-5 accent-olive"
              checked={priceKey === i || (priceKey === -1 && i === 0)}
              onChange={() => update({ minPrice: preset.min, maxPrice: preset.max })}
            />
            {preset.label}
          </label>
        ))}
      </fieldset>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="h-5 w-5 accent-olive"
          checked={filters.inStockOnly}
          onChange={(e) => update({ inStockOnly: e.currentTarget.checked })}
        />
        Только в наличии
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead={`Найдено товаров: ${results.length}${activeCount ? `, фильтров: ${activeCount}` : ''}`}>
        {filters.query ? `Поиск: «${filters.query}»` : categoryName ?? brandName ?? 'Каталог'}
      </PageTitle>

      <form
        role="search"
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(e) => e.preventDefault()}
      >
        <TextField
          label="Поиск по каталогу"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.currentTarget.value)}
          placeholder="Название, бренд, категория"
          className="flex-1"
          enterKeyHint="search"
        />
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1 lg:hidden" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
            Фильтры{activeCount ? ` (${activeCount})` : ''}
          </Button>
          <SelectField label="Сортировка" value={filters.sort} onChange={(e) => update({ sort: e.currentTarget.value as SortKey })} className="flex-1 sm:w-56">
            {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
              <option key={key} value={key}>{SORT_LABELS[key]}</option>
            ))}
          </SelectField>
        </div>
      </form>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Фильтры">
          {filterBody}
          {activeCount > 0 || filters.query ? (
            <Button variant="ghost" className="mt-6" onClick={reset}>Сбросить фильтры</Button>
          ) : null}
        </aside>

        <section aria-label="Товары">
          {results.length === 0 ? (
            <EmptyState title="Ничего не найдено" action={<Button variant="secondary" onClick={reset}>Сбросить фильтры</Button>}>
              Попробуйте другой запрос или уберите часть фильтров.
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
              {results.slice(0, visible).map((product, i) => (
                <li key={product.id}>
                  <ProductCard product={product} brand={brandById.get(product.brandId)} priority={i < 4} action={<FavoriteButton productId={product.id} name={product.name} />} />
                </li>
              ))}
            </ul>
          )}
          {results.length > visible ? (
            <div className="mt-10 flex flex-col items-center gap-3">
              <p className="text-sm text-muted">Показано {visible} из {results.length}</p>
              <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>Показать ещё</Button>
            </div>
          ) : null}
          {results.length > 0 ? (
            <p className="mt-8 text-sm text-muted">Минимальная цена в выборке: {formatPrice(Math.min(...results.map((p) => p.price)))}</p>
          ) : null}
        </section>
      </div>

      {sheetOpen ? (
        <FilterSheet onClose={() => setSheetOpen(false)} onReset={reset}>
          {filterBody}
        </FilterSheet>
      ) : null}
    </div>
  );
}

function FilterSheet({ children, onClose, onReset }: { children: React.ReactNode; onClose: () => void; onReset: () => void }) {
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Фильтры">
      <button type="button" aria-label="Закрыть фильтры" className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div
        className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl bg-paper shadow-xl"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        <div className="flex gap-3 border-t border-line bg-paper px-5 py-4">
          <Button variant="secondary" className="flex-1" onClick={onReset}>Сбросить</Button>
          <Button className="flex-1" onClick={onClose}>Применить</Button>
        </div>
      </div>
    </div>
  );
}



