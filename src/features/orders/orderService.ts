import type { DbState } from '@/data/db';
import { canTransition, ORDER_STATUS_LABELS, type OrderStatus } from '@/entities/order/model';
import { fail, ok, type Result } from '@/shared/result/result';
import { requireAdmin, type AuthError } from '@/features/auth/authService';
import { makeMail, ORDER_MAIL_TEXT } from '@/features/mail/mailService';

export type OrderStatusError = AuthError | { code: 'not_found' | 'invalid_transition'; message: string };

/**
 * Единственный путь смены статуса. Записывает историю и проверяет допустимость перехода.
 * Покупатель видит изменение, потому что статус хранится в общем состоянии.
 */
export function changeOrderStatus(
  db: DbState,
  orderId: string,
  to: OrderStatus,
  now: Date = new Date(),
): Result<DbState, OrderStatusError> {
  const admin = requireAdmin(db);
  if (!admin.ok) return admin;

  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return fail({ code: 'not_found', message: 'Заказ не найден' });
  if (order.status === to) return ok(db);
  if (!canTransition(order.status, to)) {
    return fail({
      code: 'invalid_transition',
      message: `Нельзя перевести заказ из «${ORDER_STATUS_LABELS[order.status]}» в «${ORDER_STATUS_LABELS[to]}»`,
    });
  }

  const at = now.toISOString();
  const orders = db.orders.map((o) =>
    o.id === orderId
      ? { ...o, status: to, statusHistory: [...o.statusHistory, { status: to, at }] }
      : o,
  );
  const mailText = to in ORDER_MAIL_TEXT ? ORDER_MAIL_TEXT[to as keyof typeof ORDER_MAIL_TEXT] : undefined;
  const mailbox = order.userId && mailText ? [makeMail(order.userId, order.id, mailText(order.orderNumber), at), ...db.mailbox] : db.mailbox;
  // Отмена возвращает товары на склад: остаток всегда согласован с заказами.
  const products =
    to === 'cancelled'
      ? db.products.map((p) => {
          const returned = order.items
            .filter((item) => item.productId === p.id)
            .reduce((acc, item) => acc + item.quantity, 0);
          return returned > 0 ? { ...p, stock: p.stock + returned, updatedAt: at } : p;
        })
      : db.products;
  return ok({ ...db, orders, products, mailbox });
}

/** Отмечает заказ оплаченным: переводит «Ожидает оплаты» (или «Новый») в «Оплачен» и кладёт письмо в кабинет. */
export function confirmDemoPayment(db: DbState, orderId: string, now: Date = new Date()): Result<DbState, OrderStatusError> {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return fail({ code: 'not_found', message: 'Заказ не найден' });
  if (order.status !== 'awaiting_payment' && order.status !== 'new') {
    return fail({ code: 'invalid_transition', message: 'Заказ уже оплачен или не ожидает оплаты' });
  }
  const at = now.toISOString();
  const orders = db.orders.map((o) => {
    if (o.id !== orderId) return o;
    const history = o.status === 'new' ? [...o.statusHistory, { status: 'awaiting_payment' as const, at }] : o.statusHistory;
    return { ...o, status: 'paid' as const, statusHistory: [...history, { status: 'paid' as const, at, note: 'Оплата получена' }] };
  });
  const paid = orders.find((o) => o.id === orderId);
  const mailbox = paid?.userId ? [makeMail(paid.userId, orderId, ORDER_MAIL_TEXT.paid(paid.orderNumber), at), ...db.mailbox] : db.mailbox;
  return ok({ ...db, orders, mailbox });
}

export function ordersForUser(db: DbState, userId: string): DbState['orders'] {
  return db.orders.filter((o) => o.userId === userId);
}
