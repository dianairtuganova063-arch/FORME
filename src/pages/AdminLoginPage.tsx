import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { commitDb, useStore } from '@/app/store';
import { currentUser, loginAsAdmin } from '@/features/auth/authService';
import {
  readThrottleState,
  registerLoginFailure,
  registerLoginSuccess,
  throttleStatus,
  writeThrottleState,
  type LoginThrottleState,
} from '@/features/auth/loginThrottle';
import { isAdminSessionActive, startAdminSession } from '@/features/auth/adminSession';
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
  const [throttle, setThrottle] = useState<LoginThrottleState>(() => readThrottleState());
  const [now, setNow] = useState(() => Date.now());
  const status = throttleStatus(throttle, now);
  const blocked = status.blocked;

  useEffect(() => {
    if (!blocked) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [blocked]);

  const user = currentUser(db);
  if (user?.role === 'admin' && isAdminSessionActive(user.id, Date.now())) {
    return <Navigate to="/admin" replace />;
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const currentNow = Date.now();
    const fresh = readThrottleState();
    const freshStatus = throttleStatus(fresh, currentNow);
    if (freshStatus.blocked) {
      setThrottle(fresh);
      setNow(currentNow);
      setError(`Слишком много неудачных попыток. Повторите через ${Math.ceil(freshStatus.remainingMs / 1000)} с.`);
      return;
    }
    if (!captchaOk) {
      setError('Сначала пройдите проверку «Я не робот».');
      return;
    }
    const form = new FormData(event.currentTarget);
    const password = formText(form, 'password');
    const result = commitDb((d) => loginAsAdmin(d, password));
    if (!result.ok) {
      const outcome = registerLoginFailure(fresh, currentNow);
      writeThrottleState(outcome.state);
      setThrottle(outcome.state);
      setNow(currentNow);
      setAttempts((n) => n + 1);
      setError(
        outcome.blocked
          ? `Слишком много неудачных попыток. Вход заблокирован на ${Math.ceil(outcome.remainingMs / 1000)} с.`
          : result.error.message,
      );
      // После неудачи задание CAPTCHA сбрасывается, чтобы ответ нельзя было переиспользовать.
      setCaptchaOk(false);
      setCaptchaReset((n) => n + 1);
      return;
    }
    const success = registerLoginSuccess();
    writeThrottleState(success.state);
    setThrottle(success.state);
    setError(null);
    const adminId = result.value.session?.userId;
    if (adminId) startAdminSession(adminId, currentNow);
    void navigate('/admin');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <PageTitle lead="Раздел управления магазином доступен только сотрудникам. Введите пароль администратора.">
        Управление FORME
      </PageTitle>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6" noValidate>
        <fieldset disabled={blocked} className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
          <TextField
            label="Пароль администратора"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={blocked}
          />
          <TextTitleCaptchaGate resetKey={captchaReset} onVerified={setCaptchaOk} />
          {error ? <Notice tone="error">{error}</Notice> : null}
          {blocked ? (
            <Notice tone="warning">
              Вход временно заблокирован. Повторите через {Math.ceil(status.remainingMs / 1000)} с.
            </Notice>
          ) : null}
          {attempts >= 3 && !blocked ? (
            <Notice tone="warning">Несколько неудачных попыток. Попросите владельца проверить пароль.</Notice>
          ) : null}
          <Button type="submit" disabled={!captchaOk || blocked}>Войти в управление</Button>
        </fieldset>
      </form>
      <p className="mt-6 text-sm text-muted">Для покупателей вход в кабинет находится на странице «Вход в аккаунт».</p>
    </div>
  );
}
