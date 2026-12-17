import { Link } from 'react-router';
import { useStore } from '@/app/store';
import { ORDER_STATUS_LABELS } from '@/entities/order/model';
import { formatPrice } from '@/shared/lib/money';
import { PageTitle } from '@/shared/ui/primitives';
import { LOW_STOCK_THRESHOLD, dashboardStats } from '@/features/admin/adminStats';

export function AdminDashboardPage() {
  const { db } = useStore();
  const stats = dashboardStats(db);
  const latest = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  const cards = [
    { label: 'Активных товаров', value: stats.activeProducts },
    { label: 'Заказов', value: stats.orders },
    { label: 'Покупателей', value: stats.customers },
    { label: `Низкий остаток (≤ ${LOW_STOCK_THRESHOLD})`, value: stats.lowStock },
  ];

  return (
    <>
      <PageTitle lead="Показатели магазина в реальном времени.">Обзор</PageTitle>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <li key={card.label} className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{card.label}</p>
            <p className="mt-2 font-display text-3xl">{card.value}</p>
          </li>
        ))}
      </ul>
      <section aria-labelledby="latest-title" className="mt-10">
        <h2 id="latest-title" className="mb-4 font-display text-xl">Последние заказы</h2>
        {latest.length === 0 ? (
          <p className="text-muted">Заказов пока нет.</p>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {latest.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
                <Link to={`/admin/orders?q=${order.orderNumber}`} className="font-medium text-olive underline">
                  {order.orderNumber}
                </Link>
                <span>{ORDER_STATUS_LABELS[order.status]}</span>
                <span className="font-semibold">{formatPrice(order.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
