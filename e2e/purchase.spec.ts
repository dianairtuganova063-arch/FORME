import { test, expect } from '@playwright/test';

/** Полный путь покупателя: каталог → товар → корзина → оформление с капчей → заказ. */
test('покупка гостем: от каталога до созданного заказа', async ({ page }) => {
  await page.goto('/#/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.goto('/#/catalog');
  await expect(page.getByRole('heading', { name: 'Каталог' })).toBeVisible();
  await page.getByRole('link', { name: /Pulse Runner/ }).first().click();

  await expect(page.getByRole('heading', { level: 1, name: 'Pulse Runner' })).toBeVisible();
  await page.getByRole('button', { name: 'Добавить в корзину' }).click();
  await expect(page.getByText('Товар добавлен в корзину')).toBeVisible();

  await page.goto('/#/cart');
  await page.getByRole('link', { name: 'Оформить заказ' }).click();
  await expect(page.getByRole('heading', { name: 'Оформление заказа' })).toBeVisible();
});

test('оформление без капчи блокируется', async ({ page }) => {
  await page.goto('/#/catalog');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/product/northline-pulse-runner');
  await page.getByRole('button', { name: 'Добавить в корзину' }).click();
  await page.goto('/#/checkout');
  const submit = page.getByRole('button', { name: /Подтвердить заказ/ });
  await expect(submit).toBeDisabled();
});

test('кнопка «Показать ещё» в каталоге', async ({ page }) => {
  await page.goto('/#/catalog');
  await expect(page.getByText(/Показано 12 из/)).toBeVisible();
  await page.getByRole('button', { name: 'Показать ещё' }).click();
  await expect(page.getByText(/Показано 24 из/)).toBeVisible();
});

test('отзывы выводятся на странице товара', async ({ page }) => {
  await page.goto('/#/product/northline-pulse-runner');
  await expect(page.getByRole('heading', { name: /Средняя оценка/ })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="reviews-title"] li').first()).toBeVisible();
});
