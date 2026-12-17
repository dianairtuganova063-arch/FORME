import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Автоматическая проверка доступности (WCAG 2.1 A/AA) ключевых страниц. Серьёзные и критические нарушения — ошибка. */
const PAGES = ['/#/', '/#/catalog', '/#/product/northline-pulse-runner', '/#/cart', '/#/news', '/#/contacts', '/#/faq', '/#/login', '/#/compare'];

for (const route of PAGES) {
  test(`a11y: ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
}
