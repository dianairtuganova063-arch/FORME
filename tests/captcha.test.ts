import { describe, expect, it } from 'vitest';
import { createChallenge, verifyCaptcha } from '@/features/captcha/captcha';

describe('текстовая CAPTCHA', () => {
  it('принимает правильный ответ', () => {
    const challenge = createChallenge(() => 0);
    expect(verifyCaptcha(challenge, String(challenge.answer))).toEqual({ ok: true });
  });

  it('отклоняет неправильный ответ', () => {
    const challenge = createChallenge(() => 0);
    expect(verifyCaptcha(challenge, String(challenge.answer + 1))).toEqual({ ok: false, reason: 'wrong' });
  });

  it('отклоняет пустой ввод и нечисловой ввод', () => {
    const challenge = createChallenge(() => 0);
    expect(verifyCaptcha(challenge, '   ')).toEqual({ ok: false, reason: 'empty' });
    expect(verifyCaptcha(challenge, 'семь')).toEqual({ ok: false, reason: 'not_a_number' });
  });

  it('проверяет по данным задания, а не по значению из интерфейса', () => {
    const challenge = createChallenge(() => 0);
    const forged = { ...challenge, answer: 999 };
    expect(verifyCaptcha(forged, '999').ok).toBe(true);
    // Исходное задание без подмены не принимает фиктивный ответ.
    expect(verifyCaptcha(challenge, '999').ok).toBe(false);
  });

  it('не повторяет предыдущий вопрос подряд', () => {
    const first = createChallenge(() => 0);
    const next = createChallenge(() => 0, first.question);
    expect(next.question).not.toBe(first.question);
  });
});
