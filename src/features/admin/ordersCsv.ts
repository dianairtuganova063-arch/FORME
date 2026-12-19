import { DELIVERY_LABELS, ORDER_STATUS_LABELS, type Order } from '@/entities/order/model';

export const ORDERS_CSV_HEADERS = [
  'Номер',
  'Дата',
  'Статус',
  'Покупатель',
  'Телефон',
  'Email',
  'Доставка',
  'Адрес',
  'Сумма, ₽',
] as const;

function escapeCsvValue(value: string): string {
  return /[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Дата в формате ДД.ММ.ГГГГ ЧЧ:ММ по локальному времени. */
export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/** CSV для Excel: UTF-8 с BOM, разделитель «;», русские заголовки, quoting по RFC 4180. */
export function buildOrdersCsv(orders: readonly Order[]): string {
  const rows: string[] = [ORDERS_CSV_HEADERS.join(';')];
  for (const order of orders) {
    const values = [
      order.orderNumber,
      formatOrderDate(order.createdAt),
      ORDER_STATUS_LABELS[order.status],
      order.customerName,
      order.customerPhone,
      order.customerEmail,
      DELIVERY_LABELS[order.deliveryMethod],
      order.deliveryAddress,
      String(Math.round(order.total)),
    ];
    rows.push(values.map(escapeCsvValue).join(';'));
  }
  return `\uFEFF${rows.join('\r\n')}`;
}
