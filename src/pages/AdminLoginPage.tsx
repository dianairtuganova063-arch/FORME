import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { commitDb, useStore } from '@/app/store';
import { currentUser, loginAsAdmin } from '@/features/auth/authService';
import { TextTitleCaptchaGate } from '@/features/captcha/CaptchaGate';
import { Button, Notice, PageTitle, TextField } from '@/shared/ui/primitives';
import { formText } from '@/shared/lib/formData';

/**
 * Вход администратора: отдельная парольная форма без кнопки быстрого входа.
 * Пароль проверяется по SHA-256 хешу в браузере. Это клиентская проверка, не серверная защита.
 */
export function AdminLoginPage() {
  const { db } = useStore();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [captchaOk, setCaptchaOk] = useState(false);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const user = currentUser(db);
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!captchaOk) {
      setError('Сначала пройдите проверку «Я не робот».');
      return;
    }
    const form = new FormData(event.currentTarget);
    const password = formText(form, 'password');
    const result = commitDb((d) => loginAsAdmin(d, password));
    if (!result.ok) {
      setAttempts((n) => n + 1);
      setError(result.error.message);
      // После неудачи задание CAPTCHA сбрасывается, чтобы ответ нельзя было переиспользовать.
      setCaptchaOk(false);
      setCaptchaReset((n) => n + 1);
      return;
    }
    setError(null);
    void navigate('/admin');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <PageTitle lead="Раздел управления магазином доступен только сотрудникам. Введите пароль администратора.">
        Управление FORME
      </PageTitle>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6" noValidate>
        <TextField
          label="Пароль администратора"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <TextTitleCaptchaGate resetKey={captchaReset} onVerified={setCaptchaOk} />
        {error ? <Notice tone="error">{error}</Notice> : null}
        {attempts >= 3 ? <Notice tone="warning">Несколько неудачных попыток. Попросите владельца проверить пароль.</Notice> : null}
        <Button type="submit" disabled={!captchaOk}>Войти в управление</Button>
      </form>
      <p className="mt-6 text-sm text-muted">Для покупателей вход в кабинет находится на странице «Вход в аккаунт».</p>
    </div>
  );
}

