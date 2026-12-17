import type { DbState } from '@/data/db';
import type { Mail } from '@/entities/mail/model';
import type { OrderStatus } from '@/entities/order/model';
import { createId } from '@/shared/lib/ids';

type MailText = { subject: string; body: string };

/** Тексты писем по статусам. Письма не отправляются: они появляются в разделе «Сообщения» кабинета. */
export const ORDER_MAIL_TEXT: Record<'paid' | Exclude<OrderStatus, 'new' | 'awaiting_payment' | 'paid'>, (orderNumber: string) => MailText> = {
  paid: (n) => ({ subject: `Оплата заказа ${n} получена`, body: 'Спасибо! Оплата прошла, заказ передан на сборку.' }),
  processing: (n) => ({ subject: `Заказ ${n} собирается`, body: 'Мы собираем ваш заказ. Сообщим, когда он будет отправлен.' }),
  shipped: (n) => ({ subject: `Заказ ${n} отправлен`, body: 'Заказ передан в доставку. Курьер свяжется с вами перед приездом.' }),
  delivered: (n) => ({ subject: `Заказ ${n} доставлен`, body: 'Заказ получен. Будем рады, если вы оставите отзыв о товарах в карточке заказа.' }),
  cancelled: (n) => ({ subject: `Заказ ${n} отменён`, body: 'Заказ отменён, товары возвращены в наличие.' }),
};

export function makeMail(userId: string, orderId: string, text: MailText, at: string): Mail {
  return { id: createId('mail'), userId, orderId, subject: text.subject, body: text.body, createdAt: at, read: false };
}

export function mailForUser(db: DbState, userId: string): Mail[] {
  return db.mailbox.filter((m) => m.userId === userId);
}

export function unreadCount(db: DbState, userId: string): number {
  return db.mailbox.filter((m) => m.userId === userId && !m.read).length;
}

export function markAllMailRead(db: DbState, userId: string): DbState {
  return { ...db, mailbox: db.mailbox.map((m) => (m.userId === userId ? { ...m, read: true } : m)) };
}
