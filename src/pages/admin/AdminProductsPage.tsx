import { useMemo, useState, type FormEvent } from 'react';
import { commitDb, useStore } from '@/app/store';
import { upsertProduct, deleteProduct, type ProductDraft } from '@/features/admin/adminService';
import { formatPrice } from '@/shared/lib/money';
import { Button, Dialog, Notice, PageTitle, SelectField, TextArea, TextField } from '@/shared/ui/primitives';
import type { Product } from '@/entities/product/model';

const EMPTY_DRAFT: ProductDraft = {
  name: '',
  brandId: '',
  categoryId: '',
  price: '',
  stock: '',
  description: '',
  isActive: true,
  variantKind: 'one',
  imageRef: null,
};

export function AdminProductsPage() {
  const { db } = useStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return db.products;
    return db.products.filter((p) => p.name.toLowerCase().includes(q) || p.slug.includes(q));
  }, [db.products, query]);

  const brandName = (id: string) => db.brands.find((b) => b.id === id)?.name ?? '—';
  const categoryName = (id: string) => db.categories.find((c) => c.id === id)?.name ?? '—';

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <PageTitle>Товары</PageTitle>
        <Button onClick={() => setEditing('new')}>Новый товар</Button>
      </div>

      {notice ? <div className="mb-4"><Notice tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Notice></div> : null}

      <TextField label="Поиск по названию" value={query} onChange={(e) => setQuery(e.currentTarget.value)} className="mb-4 max-w-md" />

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Название</th>
              <th scope="col" className="px-4 py-3 font-medium">Бренд</th>
              <th scope="col" className="px-4 py-3 font-medium">Категория</th>
              <th scope="col" className="px-4 py-3 font-medium">Цена</th>
              <th scope="col" className="px-4 py-3 font-medium">Остаток</th>
              <th scope="col" className="px-4 py-3 font-medium">Статус</th>
              <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Действия</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3">{brandName(p.brandId)}</td>
                <td className="px-4 py-3">{categoryName(p.categoryId)}</td>
                <td className="px-4 py-3">{formatPrice(p.price)}</td>
                <td className="px-4 py-3">{p.stock}</td>
                <td className="px-4 py-3">{p.isActive ? 'Активен' : 'Скрыт'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" className="min-h-11" onClick={() => setEditing(p)}>Изменить</Button>
                    <Button variant="ghost" className="min-h-11" onClick={() => setToDelete(p)}>Удалить</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing ? (
        <ProductForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setNotice({ tone: 'success', text });
            setEditing(null);
          }}
          onError={(text) => setNotice({ tone: 'error', text })}
        />
      ) : null}

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Удалить товар?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>Отмена</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!toDelete) return;
                const result = commitDb((d) => deleteProduct(d, toDelete.id));
                setNotice(result.ok ? { tone: 'success', text: 'Товар удалён' } : { tone: 'error', text: result.error.message });
                setToDelete(null);
              }}
            >
              Удалить
            </Button>
          </>
        }
      >
        <p className="text-sm">«{toDelete?.name}» будет удалён из каталога. Заказы с этим товаром сохранят снимок названия и цены.</p>
      </Dialog>
    </>
  );
}

function ProductForm({
  initial,
  onClose,
  onSaved,
  onError,
}: {
  initial: Product | null;
  onClose: () => void;
  onSaved: (text: string) => void;
  onError: (text: string) => void;
}) {
  const { db } = useStore();
  const [draft, setDraft] = useState<ProductDraft>(() =>
    initial
      ? {
          name: initial.name,
          brandId: initial.brandId,
          categoryId: initial.categoryId,
          price: String(initial.price),
          stock: String(initial.stock),
          description: initial.description,
          isActive: initial.isActive,
          variantKind: 'one',
          imageRef: initial.images[0]?.startsWith('upload:') ? initial.images[0] : null,
        }
      : EMPTY_DRAFT,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = commitDb((d) => upsertProduct(d, draft, initial?.id ?? null));
    if (!result.ok) {
      setErrors('fields' in result.error ? (result.error.fields ?? {}) : {});
      onError(result.error.message);
      return;
    }
    onSaved(initial ? 'Товар сохранён' : 'Товар создан');
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={initial ? 'Редактирование товара' : 'Новый товар'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button type="submit" form="product-form">Сохранить</Button>
        </>
      }
    >
      <form id="product-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Название" value={draft.name} onChange={(e) => set('name', e.currentTarget.value)} error={errors.name} />
        <SelectField label="Бренд" value={draft.brandId} onChange={(e) => set('brandId', e.currentTarget.value)} error={errors.brandId}>
          <option value="">Выберите бренд</option>
          {db.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </SelectField>
        <SelectField label="Категория" value={draft.categoryId} onChange={(e) => set('categoryId', e.currentTarget.value)} error={errors.categoryId}>
          <option value="">Выберите категорию</option>
          {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Цена, ₽" inputMode="numeric" value={draft.price} onChange={(e) => set('price', e.currentTarget.value)} error={errors.price} />
          <TextField label="Остаток, шт." inputMode="numeric" value={draft.stock} onChange={(e) => set('stock', e.currentTarget.value)} error={errors.stock} />
        </div>
        <TextArea label="Описание" value={draft.description} onChange={(e) => set('description', e.currentTarget.value)} error={errors.description} />
        <SelectField label="Варианты" value={draft.variantKind} onChange={(e) => set('variantKind', e.currentTarget.value as ProductDraft['variantKind'])}>
          <option value="one">Один размер</option>
          <option value="shoe">Обувь EU 39–45</option>
          <option value="apparel">Одежда XS–XL</option>
          <option value="size3">S / M / L</option>
        </SelectField>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-olive" checked={draft.isActive} onChange={(e) => set('isActive', e.currentTarget.checked)} />
          Показывать в каталоге
        </label>
      </form>
    </Dialog>
  );
}
