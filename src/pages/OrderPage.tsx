import { Link, useParams, useSearchParams } from 'react-router';
import { hasDeliveredProduct } from '@/features/reviews/reviewService';
import { commitDb, useStore } from '@/app/store';
import { currentUser } from '@/features/auth/authService';
import { confirmDemoPayment } from '@/features/orders/orderService';
import { ORDER_STATUS_LABELS, DELIVERY_LABELS } from '@/entities/order/model';
import { formatPrice } from '@/shared/lib/money';
import { Button, EmptyState, Notice, PageTitle } from '@/shared/ui/primitives';

function slugOf(db: { products: { id: string; slug: string }[] }, productId: string): string {
  return db.products.find((p) => p.id === productId)?.slug ?? '';
}

export function OrderPage() {
  const { orderId } = useParams();
  const [params] = useSearchParams();
  const { db } = useStore();
  const user = currentUser(db);
  const order = db.orders.find((o) => o.id === orderId);

  // Заказ видит только его владелец. Гостевой заказ открывается без входа только сразу после оформления.
  const canView = order && (order.userId === null ? params.get('new') === '1' : user?.id === order.userId || user?.role === 'admin');
  if (!order || !canView) {
    return <EmptyState title="Заказ не найден" action={<Link to="/profile" className="text-olive underline">В кабинет</Link>}>Проверьте ссылку или войдите в аккаунт.</EmptyState>;
  }

  const payable = order.status === 'new' || order.status === 'awaiting_payment';

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead={`Статус: ${ORDER_STATUS_LABELS[order.status]}`}>Заказ {order.orderNumber}</PageTitle>

      {params.get('new') === '1' ? (
        <div className="mb-6">
          <Notice tone="success">Заказ создан. Товары зарезервированы, корзина очищена.</Notice>
        </div>
      ) : null}

      {payable ? (
        <section aria-labelledby="pay-title" className="mb-8 rounded-2xl border border-line bg-surface p-5">
          <h2 id="pay-title" className="mb-2 font-display text-xl">Оплата заказа</h2>
          <p className="mb-4 text-sm text-muted">
            Сумма к оплате: <strong className="text-ink">{formatPrice(order.total)}</strong>. Оплата подтверждается сразу.
          </p>
          <Button
            onClick={() => commitDb((d) => confirmDemoPayment(d, order.id))}
          >
            Подтвердить оплату
          </Button>
        </section>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="items-title">
          <h2 id="items-title" className="mb-4 font-display text-xl">Состав</h2>
          <ul className="divide-y divide-line border-y border-line">
            {order.items.map((item) => (
              <li key={`${item.productId}-${item.variantId}`} className="flex justify-between gap-4 py-4 text-sm">
                <span>
                  {item.name} · {item.variantLabel} × {item.quantity}
                  <span className="block text-xs text-muted">{item.brandName}</span>
                </span>
                <span className="flex flex-col items-end gap-2">
                  {formatPrice(item.unitPrice * item.quantity)}
                  {order.status === 'delivered' && user && hasDeliveredProduct(db, user.id, item.productId) ? (
                    <Link to={`/product/${slugOf(db, item.productId)}#reviews-title`} className="text-xs font-medium text-olive underline">Оставить отзыв</Link>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Товары</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Доставка</dt><dd>{order.deliveryCost === 0 ? 'Бесплатно' : formatPrice(order.deliveryCost)}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>Итого</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </section>

        <aside className="flex flex-col gap-6">
          <section aria-labelledby="contacts-title" className="rounded-2xl border border-line bg-surface p-5 text-sm">
            <h2 id="contacts-title" className="mb-3 font-display text-lg">Получатель</h2>
            <p>{order.customerName}</p>
            <p className="text-muted">{order.customerPhone}</p>
            <p className="text-muted">{order.customerEmail}</p>
            <p className="mt-3">{DELIVERY_LABELS[order.deliveryMethod]}</p>
            <p className="text-muted">{order.deliveryAddress}</p>
          </section>

          <section aria-labelledby="history-title" className="rounded-2xl border border-line bg-surface p-5 text-sm">
            <h2 id="history-title" className="mb-3 font-display text-lg">История статусов</h2>
            <ol className="flex flex-col gap-3">
              {order.statusHistory.map((entry, i) => (
                <li key={`${entry.status}-${i}`} className="flex flex-col">
                  <span className="font-medium">{ORDER_STATUS_LABELS[entry.status]}</span>
                  <span className="text-xs text-muted">{new Date(entry.at).toLocaleString('ru-RU')}{entry.note ? ` · ${entry.note}` : ''}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      <div className="mt-8">
        <Link to="/profile" className="text-sm text-olive underline">Назад в кабинет</Link>
      </div>
    </div>
  );
}
