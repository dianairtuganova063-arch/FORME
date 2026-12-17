import { useId, useState } from 'react';
import { createChallenge, verifyCaptcha, type CaptchaChallenge } from './captcha';
import { Button } from '@/shared/ui/primitives';

interface TextCaptchaProps {
  /** Вызывается при изменении состояния прохождения. true — проверка пройдена для текущего задания. */
  onVerifiedChange: (verified: boolean) => void;
  /** Сбрасывает задание извне, например после успешной отправки формы. */
  resetKey: number;
  /** Показывать блок сразу (для админ-входа) или после клика на чекбокс. */
  alwaysVisibleChallenge?: boolean;
}

/**
 * Учебная текстовая CAPTCHA без изображений.
 * Не защита от ботов: вся проверка выполняется в браузере.
 */
export function TextCaptcha({ onVerifiedChange, resetKey, alwaysVisibleChallenge = false }: TextCaptchaProps) {
  const [checked, setChecked] = useState(alwaysVisibleChallenge);
  const [challenge, setChallenge] = useState<CaptchaChallenge | null>(null);
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'empty' | 'not_number' | 'passed'>('idle');
  const [seenResetKey, setSeenResetKey] = useState(resetKey);
  const inputId = useId();
  const messageId = useId();

  if (seenResetKey !== resetKey) {
    setSeenResetKey(resetKey);
    setChecked(alwaysVisibleChallenge);
    setChallenge(alwaysVisibleChallenge ? createChallenge() : null);
    setAnswer('');
    setStatus('idle');
    onVerifiedChange(false);
  }

  const onToggle = (value: boolean) => {
    setChecked(value);
    if (value) {
      setChallenge(createChallenge(undefined, challenge?.question));
      setAnswer('');
      setStatus('idle');
    } else {
      setChallenge(null);
      setStatus('idle');
      onVerifiedChange(false);
    }
  };

  const onVerify = () => {
    if (!challenge) return;
    const result = verifyCaptcha(challenge, answer);
    if (result.ok) {
      setStatus('passed');
      onVerifiedChange(true);
      return;
    }
    onVerifiedChange(false);
    setStatus(result.reason === 'empty' ? 'empty' : result.reason === 'not_a_number' ? 'not_number' : 'wrong');
  };

  const onRefresh = () => {
    setChallenge(createChallenge(undefined, challenge?.question));
    setAnswer('');
    setStatus('idle');
    onVerifiedChange(false);
  };

  const message =
    status === 'passed'
      ? 'Проверка пройдена'
      : status === 'wrong'
        ? 'Ответ неверный. Попробуйте ещё раз или обновите задание.'
        : status === 'empty'
          ? 'Введите ответ'
          : status === 'not_number'
            ? 'Ответ должен быть числом'
            : '';

  const passed = status === 'passed';

  return (
    <fieldset className="rounded-xl border border-line bg-surface p-4">
      <legend className="sr-only">Проверка «Я не робот»</legend>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={checked || passed}
          disabled={alwaysVisibleChallenge || passed}
          onChange={(e) => onToggle(e.currentTarget.checked)}
          className="h-5 w-5 accent-olive"
        />
        <span>Я не робот</span>
        {passed ? <span className="ml-auto text-xs font-medium text-success">Проверка пройдена</span> : null}
      </label>

      {checked && challenge && !passed ? (
        <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3">
          <label htmlFor={inputId} className="text-sm font-medium">
            {challenge.question}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={answer}
              onChange={(e) => setAnswer(e.currentTarget.value)}
              aria-describedby={messageId}
              aria-invalid={status === 'wrong' || status === 'empty' || status === 'not_number' ? true : undefined}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onVerify();
                }
              }}
              className="min-h-11 flex-1 rounded-xl border border-line bg-paper px-3.5 text-base"
            />
            <div className="flex gap-2">
              <Button variant="primary" onClick={onVerify} className="flex-1 sm:flex-none">
                Подтвердить
              </Button>
              <Button variant="secondary" onClick={onRefresh} aria-label="Обновить задание">
                Обновить
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <p id={messageId} role="status" aria-live="polite" className={`mt-2 text-sm ${passed ? 'text-success' : 'text-danger'}`}>
        {message}
      </p>
      <p className="mt-2 text-xs text-muted">
        Проверка защищает форму от автоматической отправки.
      </p>
    </fieldset>
  );
}
