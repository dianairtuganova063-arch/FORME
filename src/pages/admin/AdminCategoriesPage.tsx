import { useState, type FormEvent } from 'react';
import { commitDb, useStore } from '@/app/store';
import { deleteCategory, upsertCategory } from '@/features/admin/adminService';
import { Button, Notice, PageTitle, SelectField, TextArea, TextField } from '@/shared/ui/primitives';
import type { Category } from '@/entities/category/model';

export function AdminCategoriesPage() {
  const { db } = useStore();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [moveTo, setMoveTo] = useState('');

  const count = (id: string) => db.products.filter((p) => p.categoryId === id).length;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <PageTitle>Категории</PageTitle>
        <Button onClick={() => setEditing('new')}>Новая категория</Button>
      </div>
      {notice ? <div className="mb-4"><Notice tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Notice></div> : null}

      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {db.categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{c.name}</p>
              <p className="text-sm text-muted">{c.description}</p>
            </div>
            <span className="text-sm text-muted">Товаров: {count(c.id)}</span>
            <Button variant="secondary" className="min-h-11" onClick={() => setEditing(c)}>Изменить</Button>
            <Button variant="ghost" className="min-h-11" onClick={() => { setDeleteTarget(c); setMoveTo(''); }}>Удалить</Button>
          </li>
        ))}
      </ul>

      {editing ? (
        <CategoryForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          onDone={(text) => {
            setNotice({ tone: 'success', text });
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      ) : null}

      {deleteTarget ? (
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-danger/30 bg-surface p-5">
          <p className="font-medium">Удалить категорию «{deleteTarget.name}»?</p>
          {count(deleteTarget.id) > 0 ? (
            <SelectField label={`Перенести ${count(deleteTarget.id)} товаров в`} value={moveTo} onChange={(e) => setMoveTo(e.currentTarget.value)}>
              <option value="">Выберите категорию</option>
              {db.categories.filter((c) => c.id !== deleteTarget.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </SelectField>
          ) : (
            <p className="text-sm text-muted">В категории нет товаров.</p>
          )}
          <div className="flex gap-3">
            <Button variant="danger" onClick={() => {
              const result = commitDb((d) => deleteCategory(d, deleteTarget.id, moveTo || null));
              if (result.ok) {
                setNotice({ tone: 'success', text: 'Категория удалена' });
                setDeleteTarget(null);
              } else {
                setNotice({ tone: 'error', text: result.error.message });
              }
            }}>Удалить</Button>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Отмена</Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function CategoryForm({ initial, onDone, onCancel }: { initial: Category | null; onDone: (text: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = commitDb((d) => upsertCategory(d, { name, description }, initial?.id ?? null));
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    onDone(initial ? 'Категория сохранена' : 'Категория создана');
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
      <TextField label="Название" value={name} onChange={(e) => setName(e.currentTarget.value)} />
      <TextArea label="Описание" value={description} onChange={(e) => setDescription(e.currentTarget.value)} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex gap-3">
        <Button type="submit">Сохранить</Button>
        <Button variant="secondary" onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
