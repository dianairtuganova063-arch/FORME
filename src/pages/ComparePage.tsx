import { Link } from 'react-router';
import { commitDb, updateDb, useStore } from '@/app/store';
import { toggleCompare, clearCompare, COMPARE_LIMIT } from '@/features/compare/compareService';
import { formatPrice } from '@/shared/lib/money';
import { Button, ButtonLink, EmptyState, PageTitle } from '@/shared/ui/primitives';
import { ProductImage } from '@/shared/ui/ProductImage';
import { isProductAvailable } from '@/entities/product/model';

export function ComparePage() {
  const { db } = useStore();
  const items = db.compare.map((id) => db.products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const brandById = new Map(db.brands.map((b) => [b.id, b]));
  const categoryById = new Map(db.categories.map((c) => [c.id, c]));

  if (items.length === 0) {
    return <EmptyState title="Сравнивать пока нечего" action={<ButtonLink to="/catalog">В каталог</ButtonLink>}>Добавьте до {COMPARE_LIMIT} товаров кнопкой «Сравнить» в карточке.</EmptyState>;
  }

  const rows: Array<{ label: string; value: (p: (typeof items)[number]) => string }> = [
    { label: 'Бренд', value: (p) => brandById.get(p.brandId)?.name ?? '' },
    { label: 'Категория', value: (p) => categoryById.get(p.categoryId)?.name ?? '' },
    { label: 'Цена', value: (p) => formatPrice(p.price) },
    { label: 'Наличие', value: (p) => (isProductAvailable(p) ? `В наличии: ${p.stock} шт.` : 'Нет в наличии') },
    { label: 'Варианты', value: (p) => p.variants.map((v) => v.label).join(', ') },
  ];

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead={`Сравниваем товаров: ${items.length} из ${COMPARE_LIMIT}`}>Сравнение</PageTitle>
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <caption className="sr-only">Сравнение товаров</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40 p-4 text-left font-normal text-muted">Товар</th>
              {items.map((p) => (
                <th key={p.id} scope="col" className="p-4 text-left align-top">
                  <div className="flex flex-col gap-3">
                    <Link to={`/product/${p.slug}`} className="block w-36 overflow-hidden rounded-xl bg-sand">
                      <div className="aspect-[4/5]"><ProductImage src={p.images[0] ?? ''} alt={p.name} /></div>
                    </Link>
                    <span className="font-medium">{p.name}</span>
                    <button type="button" onClick={() => commitDb((d) => toggleCompare(d, p.id))} className="self-start text-xs text-muted underline">Убрать</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-line">
                <th scope="row" className="p-4 text-left font-normal text-muted">{row.label}</th>
                {items.map((p) => <td key={p.id} className="p-4">{row.value(p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => updateDb(clearCompare)}>Очистить сравнение</Button>
      </div>
    </div>
  );
}
