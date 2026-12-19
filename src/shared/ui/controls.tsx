import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

/**
 * Базовые элементы управления: кнопки, ссылки-кнопки и поля ввода.
 * Стили кнопок общие для всего сайта (см. .btn-primary и .btn-secondary в index.css).
 */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const BUTTON_CLASSES: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'inline-flex min-h-12 items-center justify-center rounded-full px-5 font-semibold text-ink transition-colors hover:bg-sand',
  danger: 'inline-flex min-h-12 items-center justify-center rounded-full bg-danger px-6 font-semibold text-white transition-opacity hover:opacity-90',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}

export function ButtonLink({
  to,
  children,
  variant = 'primary',
  className = '',
  ...rest
}: { to: string; children: ReactNode; variant?: ButtonVariant; className?: string } & {
  onClick?: () => void;
}) {
  return (
    <a
      href={`#${to}`}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors ${BUTTON_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </a>
  );
}

interface FieldShellProps {
  label: string;
  error?: string | undefined;
  hint?: string;
  id?: string;
}

function useFieldIds(id?: string) {
  const generated = useId();
  const base = id ?? generated;
  return { inputId: base, errorId: `${base}-error`, hintId: `${base}-hint` };
}

export function TextField({
  label,
  error,
  hint,
  id,
  className = '',
  ...input
}: FieldShellProps & InputHTMLAttributes<HTMLInputElement>) {
  const { inputId, errorId, hintId } = useFieldIds(id);
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`min-h-11 rounded-xl border bg-surface px-3.5 text-base text-ink placeholder:text-muted/70 ${error ? 'border-danger' : 'border-line'}`}
        {...input}
      />
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextArea({
  label,
  error,
  id,
  className = '',
  ...rest
}: FieldShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { inputId, errorId } = useFieldIds(id);
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-24 rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink ${error ? 'border-danger' : 'border-line'}`}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SelectField({
  label,
  error,
  id,
  className = '',
  children,
  ...rest
}: FieldShellProps & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  const { inputId, errorId } = useFieldIds(id);
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-11 rounded-xl border bg-surface px-3 text-base text-ink ${error ? 'border-danger' : 'border-line'}`}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Модальное окно на нативном <dialog>: фокус-ловушка, Esc и восстановление фокуса встроены. */
