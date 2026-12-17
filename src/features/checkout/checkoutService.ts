import { z } from 'zod';
import type { DbState } from '@/data/db';
import { buildOrderDraft, createOrderFromDraft, type OrderLineInput } from '@/entities/order/factory';
import { DeliveryMethodSchema, type Order } from '@/entities/order/model';
import { findVariant, isProductAvailable } from '@/entities/product/model';
import { generateOrderNumber, createId } from '@/shared/lib/ids';
import { fail, ok, type Result } from '@/shared/result/result';
import { clearCart } from '@/features/cart/cartService';

export const CheckoutFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Укажите имя (от 2 символов)').max(80),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s()-]{10,20}$/, 'Введите телефон, например +7 900 000-00-00'),
    email: z.string().trim().email('Введите корректный email'),
    deliveryMethod: DeliveryMethodSchema,
    address: z.string().trim().max(200),
    comment: z.string().trim().max(500),
    /** Подтверждает, что учебная CAPTCHA пройдена в текущей сессии формы. */
    captchaPassed: z.literal(true, { message: 'Подтвердите, что вы не робот' }),
  })
  .superRefine((value, ctx) => {
    if (value.deliveryMethod === 'courier' && value.address.length < 5) {
      ctx.addIssue({ code: 'custom', path: ['address'], message: 'Укажите адрес доставки курьером' });
    }
  });

export interface CheckoutSuccess {
  db: DbState;
  order: Order;
}

export type CheckoutErrorCode = 'empty_cart' | 'validation' | 'stock_problem' | 'not_found';
export interface CheckoutError {
  code: CheckoutErrorCode;
  message: string;
  fields?: Record<string, string>;
}


/**
 * Оформление заказа — одна операция:
 * 1) проверка формы и корзины; 2) проверка остатков; 3) расчёт по актуальным ценам;
 * 4) уменьшение остатков, создание заказа и очистка корзины — в одном новом состоянии.
 * Исходное состояние не мутируется; при ошибке ничего не сохраняется.
 */
export function placeOrder(
  db: DbState,
  rawInput: unknown,
  now: Date = new Date(),
  random: () => number = Math.random,
): Result<CheckoutSuccess, CheckoutError> {
  const parsed = CheckoutFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      fields[key] ??= issue.message;
    }
    return fail({ code: 'validation', message: 'Проверьте поля формы', fields });
  }
  const input = parsed.data;

  if (db.cart.length === 0) return fail({ code: 'empty_cart', message: 'Корзина пуста' });

  const lines: OrderLineInput[] = [];
  const stockNeeded = new Map<string, number>();
  for (const item of db.cart) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) return fail({ code: 'not_found', message: 'Товар из корзины больше не существует' });
    if (!isProductAvailable(product) || !findVariant(product, item.variantId)) {
      return fail({ code: 'stock_problem', message: `«${product.name}» недоступен. Обновите корзину.` });
    }
    const needed = (stockNeeded.get(product.id) ?? 0) + item.quantity;
    stockNeeded.set(product.id, needed);
    if (needed > product.stock) {
      return fail({ code: 'stock_problem', message: `«${product.name}»: доступно ${product.stock} шт.` });
    }
    lines.push({ product, variantId: item.variantId, quantity: item.quantity });
  }

  const draft = buildOrderDraft(lines, input.deliveryMethod, db.brands);
  const existingNumbers = new Set(db.orders.map((o) => o.orderNumber));
  const orderNumber = generateOrderNumber(existingNumbers, now, random);
  const at = now.toISOString();
  const order = createOrderFromDraft(draft, {
    id: createId('order', random),
    orderNumber,
    userId: db.session?.userId ?? null,
    customerName: input.name,
    customerPhone: input.phone,
    customerEmail: input.email,
    comment: input.comment,
    deliveryAddress:
      input.deliveryMethod === 'courier' ? input.address : 'Пункт выдачи FORME: г. Москва, ул. Примерная, 1',
    status: 'new',
    createdAt: at,
    statusHistory: [{ status: 'new', at, note: 'Заказ создан' }],
  });

  const products = db.products.map((p) => {
    const taken = stockNeeded.get(p.id);
    return taken ? { ...p, stock: p.stock - taken, updatedAt: at } : p;
  });

  return ok({ db: { ...clearCart(db), products, orders: [order, ...db.orders] }, order });
}



