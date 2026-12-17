const rubFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

/** Форматирует целую сумму в рублях, например «12 990 ₽». */
export function formatPrice(rub: number): string {
  return rubFormatter.format(rub);
}

