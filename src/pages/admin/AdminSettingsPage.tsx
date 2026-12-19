import { useState, type FormEvent } from 'react';
import { changeAdminPassword } from '@/features/auth/adminCredential';
import { Button, Notice, PageTitle, TextField } from '@/shared/ui/primitives';

/** Настройки администратора: смена пароля. Текущий пароль проверяется перед сохранением. */
export function AdminSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = changeAdminPassword({ currentPassword, newPassword, confirmPassword });
    if (!result.ok) {
      if (result.error.code === 'validation') {
        setFieldErrors(result.error.fields ?? {});
      } else {
        setFieldErrors({});
      }
      setNotice({ tone: 'error', text: result.error.message });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFieldErrors({});
    setNotice({ tone: 'success', text: 'Пароль администратора изменён' });
  };

  return (
    <div className="mx-auto max-w-md">
      <PageTitle lead="Пароль хранится в браузере только в виде хеша с солью. После смены используйте новый пароль при следующем входе.">
        Настройки доступа
      </PageTitle>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6" noValidate>
        <TextField
          label="Текущий пароль"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.currentTarget.value)}
          required
        />
        <TextField
          label="Новый пароль"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.currentTarget.value)}
          error={fieldErrors.newPassword}
          hint="Минимум 8 символов"
          required
        />
        <TextField
          label="Повтор нового пароля"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.currentTarget.value)}
          error={fieldErrors.confirmPassword}
          required
        />
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        <Button type="submit">Сохранить пароль</Button>
      </form>
    </div>
  );
}
