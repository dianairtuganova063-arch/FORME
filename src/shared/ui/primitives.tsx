import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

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
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-2xl bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/40 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="font-display text-xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-sand/60"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-3 border-t border-line px-5 py-4">{footer}</div> : null}
      </div>
    </dialog>
  );
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  children: ReactNode;
}) {
  const styles = {
    info: 'border-line bg-surface text-ink',
    success: 'border-success/30 bg-success/10 text-success',
    warning: 'border-warning/40 bg-warning/10 text-ink',
    error: 'border-danger/30 bg-danger/10 text-danger',
  } as const;
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertTriangle;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${styles[tone]}`}>
      <Icon aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <h2 className="font-display text-2xl">{title}</h2>
      {children ? <div className="text-muted">{children}</div> : null}
      {action}
    </div>
  );
}

export function PageTitle({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-2">
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{children}</h1>
      {lead ? <p className="max-w-2xl text-muted">{lead}</p> : null}
    </header>
  );
}

/** Индикатор загрузки ленивого маршрута. Не сдвигает вёрстку: занимает фиксированную высоту. */
export function PageLoading({ label = 'Загрузка…' }: { label?: string }) {
  return (
    <div className="mx-auto flex min-h-[50dvh] max-w-page items-center justify-center px-4" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-olive motion-reduce:animate-none" aria-hidden="true" />
        <span className="text-sm text-muted">{label}</span>
      </div>
    </div>
  );
}

