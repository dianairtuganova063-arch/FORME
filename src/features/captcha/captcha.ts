/**
 * Учебная текстовая CAPTCHA без изображений.
 * ВНИМАНИЕ: это имитация пользовательского сценария, а не реальная антибот-защита.
 * Вся логика работает в браузере, поэтому её можно обойти.
 */

export interface CaptchaChallenge {
  id: number;
  question: string;
  answer: number;
}

/** Небольшой заранее подготовленный набор: ответы однозначны и решаются за несколько секунд. */
const POOL: readonly Omit<CaptchaChallenge, 'id'>[] = [
  { question: 'Сколько будет 4 + 3?', answer: 7 },
  { question: 'Сколько будет 9 − 5?', answer: 4 },
  { question: 'Сколько будет 6 + 6?', answer: 12 },
  { question: 'Сколько будет 8 − 2?', answer: 6 },
  { question: 'Введите последнее число в последовательности 2, 4, 6, …', answer: 8 },
  { question: 'Введите последнее число в последовательности 1, 3, 5, …', answer: 7 },
  { question: 'Сколько будет 2 × 5?', answer: 10 },
  { question: 'Сколько будет 3 × 3?', answer: 9 },
  { question: 'Сколько будет 10 − 4?', answer: 6 },
  { question: 'Сколько будет 5 + 7?', answer: 12 },
];

let counter = 0;

/**
 * Выбирает задание из набора. Не повторяет предыдущее задание подряд (если передан previousQuestion).
 * Ответ хранится вместе с заданием и проверяется по нему, а не по значению из интерфейса.
 */
export function createChallenge(
  random: () => number = Math.random,
  previousQuestion?: string,
): CaptchaChallenge {
  const candidates = POOL.filter((entry) => entry.question !== previousQuestion);
  const source = candidates.length > 0 ? candidates : POOL;
  const index = Math.min(source.length - 1, Math.floor(random() * source.length));
  const entry = source[index];
  if (!entry) throw new Error('Пустой набор CAPTCHA');
  counter += 1;
  return { id: counter, question: entry.question, answer: entry.answer };
}

export type CaptchaCheck = { ok: true } | { ok: false; reason: 'empty' | 'not_a_number' | 'wrong' };

/** Проверка строгая: только целое число, совпадающее с ответом задания. */
export function verifyCaptcha(challenge: CaptchaChallenge, input: string): CaptchaCheck {
  const trimmed = input.trim();
  if (trimmed.length === 0) return { ok: false, reason: 'empty' };
  if (!/^-?\d+$/.test(trimmed)) return { ok: false, reason: 'not_a_number' };
  return Number(trimmed) === challenge.answer ? { ok: true } : { ok: false, reason: 'wrong' };
}

