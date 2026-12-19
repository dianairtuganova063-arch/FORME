import { describe, expect, it } from 'vitest';
import type { Order } from '@/entities/order/model';
import { buildOrdersCsv, formatOrderDate } from '@/features/admin/ordersCsv';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    orderNumber: 'FM-20260110-0001',
    userId: 'user-customer',
    customerName: 'Анна Иванова',
    customerPhone: '+7 900 000-00-00',
    customerEmail: 'anna@example.test',
    deliveryMethod: 'courier',
    deliveryAddress: 'Москва, ул. Примерная, 1',
    comment: '',
    items: [
      {
        productId: 'prod-1',
        variantId: 'var-1',
        name: 'Кроссовки',
        brandName: 'FORME',
        variantLabel: '42',
        unitPrice: 5000,
        quantity: 1,
      },
    ],
    subtotal: 5000,
    deliveryCost: 499,
    total: 5499,
    status: 'new',
    createdAt: new Date(2026, 0, 10, 9, 5).toISOString(),
    statusHistory: [{ status: 'new', at: new Date(2026, 0, 10, 9, 5).toISOString() }],
    ...overrides,
  };
}

describe('ordersCsv', () => {
  it('начинается с BOM и содержит русские заголовки через «;»', () => {
    const csv = buildOrdersCsv([]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1)).toBe('Номер;Дата;Статус;Покупатель;Телефон;Email;Доставка;Адрес;Сумма, ₽');
  });

  it('формирует строку заказа: подписи, дата ДД.ММ.ГГГГ ЧЧ:ММ и целая сумма', () => {
    const csv = buildOrdersCsv([makeOrder({ total: 5499.6, status: 'shipped', deliveryMethod: 'pickup' })]);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe(
      'FM-20260110-0001;10.01.2026 09:05;Отправлен;Анна Иванова;+7 900 000-00-00;anna@example.test;Самовывоз;Москва, ул. Примерная, 1;5500',
    );
  });

  it('заключает в кавычки значения с «;», кавычками и переводом строки, удваивая кавычки', () => {
    const csv = buildOrdersCsv([
      makeOrder({
        customerName: 'Иван "Тренер"; Сеть',
        customerEmail: 'a;b@example.test',
        deliveryAddress: 'Москва\nул. Тестовая, 1',
      }),
    ]);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe(
      'FM-20260110-0001;10.01.2026 09:05;Новый;"Иван ""Тренер""; Сеть";+7 900 000-00-00;"a;b@example.test";Курьер;"Москва\nул. Тестовая, 1";5499',
    );
  });

  it('экранирует статус и доставку, а некорректную дату заменяет пустой строкой', () => {
    expect(formatOrderDate('not-a-date')).toBe('');
    const csv = buildOrdersCsv([
      makeOrder({ status: 'cancelled', deliveryMethod: 'courier', createdAt: 'bad-date', total: 0 }),
    ]);
    const row = csv.slice(1).split('\r\n')[1];
    expect(row).toBe('FM-20260110-0001;;Отменён;Анна Иванова;+7 900 000-00-00;anna@example.test;Курьер;Москва, ул. Примерная, 1;0');
  });
});
