import { useRef, useState, type ChangeEvent } from 'react';
import { commitDb, useStore } from '@/app/store';
import { buildBackup, currentDbRaw, parseBackup, replaceFromBackup } from '@/features/admin/backupService';
import { requireAdmin } from '@/features/auth/authService';
import { ok } from '@/shared/result/result';
import { Button, Notice, PageTitle } from '@/shared/ui/primitives';

const LAST_BACKUP_KEY = 'forme:last-backup-at';
const REMIND_AFTER_DAYS = 7;

/** Напоминание: вернёт true, если копию не делали больше REMIND_AFTER_DAYS дней (или никогда). */
export function backupReminderDue(lastIso: string | null, now: Date = new Date()): boolean {
  if (lastIso === null) return true;
  const last = Date.parse(lastIso);
  if (Number.isNaN(last)) return true;
  return now.getTime() - last > REMIND_AFTER_DAYS * 24 * 60 * 60 * 1000;
}

export function AdminBackupPage() {
  const { db } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const access = requireAdmin(db);
  if (!access.ok) return null;

  const download = () => {
    const backup = buildBackup(db, {});
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `forme-backup-${backup.createdAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    try {
      localStorage.setItem(LAST_BACKUP_KEY, backup.createdAt);
    } catch {
      // Без записи даты напоминание просто не скроется; сама копия уже скачана.
    }
    setNotice({ tone: 'success', text: 'Резервная копия скачана' });
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) {
      setNotice({ tone: 'error', text: parsed.error.message });
      return;
    }
    if (!window.confirm('Заменить текущие данные данными из копии? Перед заменой сохранится автокопия.')) return;
    const replaced = replaceFromBackup(currentDbRaw(), parsed.value);
    if (!replaced.ok) {
      setNotice({ tone: 'error', text: replaced.error.message });
      return;
    }
    const result = commitDb(() => ok(replaced.value));
    setNotice(result.ok ? { tone: 'success', text: 'Данные восстановлены из копии' } : { tone: 'error', text: result.error.message });
  };

  return (
    <>
      <PageTitle lead="Копия сохраняет заказы, товары, отзывы и настройки в файл на вашем компьютере.">Резервная копия</PageTitle>
      {notice ? <Notice tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Notice> : null}
      <div className="mt-6 flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl">Скачать копию</h2>
          <p className="text-sm text-muted">Файл можно хранить на флешке или в облаке. Загруженные фото в эту версию копии не входят.</p>
          <Button className="self-start" onClick={download}>Скачать копию</Button>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl">Восстановить из копии</h2>
          <p className="text-sm text-muted">Текущие данные будут заменены. Перед заменой сохраняется автокопия (хранятся последние три).</p>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" id="backup-file" onChange={(e) => void onFile(e)} />
          <label htmlFor="backup-file" className="inline-flex min-h-11 w-fit cursor-pointer items-center rounded-full border border-ink px-5 text-sm font-medium hover:bg-ink hover:text-paper">Выбрать файл копии</label>
        </div>
      </div>
    </>
  );
}
