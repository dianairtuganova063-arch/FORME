import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { commitDb } from '@/app/store';
import { registerCustomer, type AuthError } from '@/features/auth/authService';
import { TextTitleCaptchaGate } from '@/features/captcha/CaptchaGate';
import { Button, Notice, PageTitle, TextField } from '@/shared/ui/primitives';
import { formText } from '@/shared/lib/formData';

export function RegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<AuthError | null>(null);
  const [captchaOk, setCaptchaOk] = useState(false);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!captchaOk || submitting) return;
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const result = commitDb((d) =>
      registerCustomer(d, {
        name: formText(form, 'name'),
        email: formText(form, 'email'),
        phone: formText(form, 'phone'),
      }),
    );
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setCaptchaOk(false);
    setCaptchaReset((n) => n + 1);
    void navigate('/profile');
  };

  const fields = error?.code === 'validation' ? (error.fields ?? {}) : {};

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <PageTitle lead="Регистрация создаёт локальный профиль покупателя в этом браузере. Пароль не требуется.">
        Регистрация
      </PageTitle>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6">
        <TextField label="Имя" name="name" autoComplete="name" error={fields.name} required />
        <TextField label="Email" name="email" type="email" inputMode="email" autoComplete="email" error={fields.email} required />
        <TextField label="Телефон" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 900 000-00-00" error={fields.phone} required />
        <TextTitleCaptchaGate resetKey={captchaReset} onVerified={setCaptchaOk} />
        {error && error.code !== 'validation' ? <Notice tone="error">{error.message}</Notice> : null}
        <Button type="submit" disabled={!captchaOk || submitting}>Создать профиль</Button>
        {!captchaOk ? <p className="text-sm text-muted">Пройдите проверку «Я не робот», чтобы продолжить.</p> : null}
      </form>
    </div>
  );
}

