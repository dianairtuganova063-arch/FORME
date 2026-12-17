/** Проверка на отсутствие значения без оператора "!": тест падает с понятным сообщением. */
export function must<T>(value: T | null | undefined, message = 'ожидалось значение, получено пусто'): T {
  if (value === null || value === undefined) throw new Error(message);
  return value;
}

/** Разбор JSON из localStorage в типизированный объект без any. Тест падает, если JSON повреждён. */
export function parseStored(raw: string | null): Record<string, unknown> {
  const value: unknown = JSON.parse(must(raw, 'в localStorage нет записи'));
  if (typeof value !== 'object' || value === null) throw new Error('сохранение не объект');
  return value as Record<string, unknown>;
}
