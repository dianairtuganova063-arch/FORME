import type { Brand } from '@/entities/brand/model';
import type { Product } from '@/entities/product/model';
import { findVariant } from '@/entities/product/model';
import {
  COURIER_DELIVERY_COST,
  FREE_DELIVERY_THRESHOLD,
  type DeliveryMethod,
  type Order,
  type OrderItem,
  type OrderStatus,
  type StatusHistoryEntry,
} from '@/entities/order/model';

export interface OrderLineInput {
  product: Product;
  variantId: string;
  quantity: number;
}

export interface OrderDraft {
  items: OrderItem[];
  deliveryMethod: DeliveryMethod;
  subtotal: number;
  deliveryCost: number;
  total: number;
}

/** Снимки позиций и суммы. Все значения — целые рубли. */
export function buildOrderDraft(
  lines: readonly OrderLineInput[],
  deliveryMethod: DeliveryMethod,
  brands: readonly Brand[],
): OrderDraft {
  const items: OrderItem[] = lines.map((line) => {
    const variant = findVariant(line.product, line.variantId);
    if (!variant) throw new Error(`Нет варианта ${line.variantId} у товара ${line.product.id}`);
    const brand = brands.find((b) => b.id === line.product.brandId);
    return {
      productId: line.product.id,
      variantId: variant.id,
      name: line.product.name,
      brandName: brand?.name ?? '',
      variantLabel: variant.label,
      unitPrice: line.product.price,
      quantity: line.quantity,
    };
  });
  const subtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const deliveryCost = calculateDeliveryCost(deliveryMethod, subtotal);
  return { items, deliveryMethod, subtotal, deliveryCost, total: subtotal + deliveryCost };
}

/** Правило демонстрации: курьер бесплатен от порога, самовывоз бесплатен всегда. */
export function calculateDeliveryCost(method: DeliveryMethod, subtotal: number): number {
  if (method === 'pickup') return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : COURIER_DELIVERY_COST;
}

export interface OrderMeta {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  comment: string;
  deliveryAddress: string;
  status: OrderStatus;
  createdAt: string;
  statusHistory: StatusHistoryEntry[];
}

export function createOrderFromDraft(draft: OrderDraft, meta: OrderMeta): Order {
  return { ...meta, deliveryMethod: draft.deliveryMethod, items: draft.items, subtotal: draft.subtotal, deliveryCost: draft.deliveryCost, total: draft.total };
}
