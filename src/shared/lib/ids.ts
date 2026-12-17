/** Уникальный идентификатор. Тесты передают детерминированный generator. */
export function createId(prefix: string, random: () => number = Math.random): string {
  const time = Date.now().toString(36);
  const salt = Math.floor(random() * 0xffffff).toString(36).padStart(4, '0');
  return `${prefix}-${time}${salt}`;
}

const pad = (n: number, len: number): string => String(n).padStart(len, '0');

/**
 * Номер заказа вида FM-YYYYMMDD-NNNN. Повторы с уже существующими номерами исключаются.
 */
export function generateOrderNumber(
  existing: ReadonlySet<string>,
  now: Date,
  random: () => number = Math.random,
): string {
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1, 2)}${pad(now.getDate(), 2)}`;
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const candidate = `FM-${datePart}-${pad(Math.floor(random() * 10000), 4)}`;
    if (!existing.has(candidate)) return candidate;
  }
  throw new Error('Не удалось сгенерировать уникальный номер заказа');
}
