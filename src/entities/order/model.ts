import { z } from 'zod';

export const ORDER_STATUSES = [
  'new',
  'awaiting_payment',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;
export const OrderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

/** Русские подписи. Цвет в интерфейсе — дополнительная подсказка, а не единственный признак. */
export const ORDER_STATUS_LABELS: Readonly<Record<OrderStatus, string>> = {
  new: 'Новый',
  awaiting_payment: 'Ожидает оплаты',
  paid: 'Оплачен',
  processing: 'Собирается',
  shipped: 'Отправлен',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};

/** Допустимые переходы статусов. Меняются только через orderService. */
export const ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  new: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export const DeliveryMethodSchema = z.enum(['courier', 'pickup']);
export type DeliveryMethod = z.infer<typeof DeliveryMethodSchema>;

export const DELIVERY_LABELS: Readonly<Record<DeliveryMethod, string>> = {
  courier: 'Курьер',
  pickup: 'Самовывоз',
};

/** Адрес пункта самовывоза. */
export const PICKUP_ADDRESS = 'Пункт выдачи FORME: г. Москва, ул. Примерная, 1';
export const COURIER_DELIVERY_COST = 499;
export const FREE_DELIVERY_THRESHOLD = 10000;

export const OrderItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  /** Снимок на момент покупки. */
  name: z.string().min(1),
  brandName: z.string(),
  variantLabel: z.string().min(1),
  unitPrice: z.number().int().nonnegative(),
  quantity: z.number().int().positive(),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const StatusHistoryEntrySchema = z.object({
  status: OrderStatusSchema,
  at: z.string(),
  note: z.string().optional(),
});
export type StatusHistoryEntry = z.infer<typeof StatusHistoryEntrySchema>;

export const OrderSchema = z.object({
  id: z.string().min(1),
  orderNumber: z.string().min(1),
  userId: z.string().min(1).nullable(),
  customerName: z.string().min(1),
  customerPhone: z.string(),
  customerEmail: z.string(),
  deliveryMethod: DeliveryMethodSchema,
  /** Адрес курьера или пункта самовывоза. */
  deliveryAddress: z.string(),
  comment: z.string(),
  items: z.array(OrderItemSchema).min(1),
  subtotal: z.number().int().nonnegative(),
  deliveryCost: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  status: OrderStatusSchema,
  createdAt: z.string(),
  statusHistory: z.array(StatusHistoryEntrySchema).min(1),
});
export type Order = z.infer<typeof OrderSchema>;
