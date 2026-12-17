/**
 * Текстовое значение поля формы. File и отсутствующее поле дают запасное значение,
 * а не строку "[object File]".
 */
export function formText(form: FormData, name: string, fallback = ''): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : fallback;
}
