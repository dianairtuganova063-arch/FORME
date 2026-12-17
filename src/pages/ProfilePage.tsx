import { Link, useNavigate } from 'react-router';
import { updateDb, useStore } from '@/app/store';
import { currentUser, logout } from '@/features/auth/authService';
import { ordersForUser } from '@/features/orders/orderService';
import { unreadCount } from '@/features/mail/mailService';
import { formatPrice } from '@/shared/lib/money';
import { Button, ButtonLink, EmptyState, PageTitle } from '@/shared/ui/primitives';
import { ORDER_STATUS_LABELS } from '@/entities/order/model';

export function ProfilePage() {
  const { db } = useStore();
  const navigate = useNavigate();
  const user = currentUser(db);

  if (!user) {
    return (
      <EmptyState title="Войдите, чтобы открыть кабинет" action={<ButtonLink to="/login">Вход</ButtonLink>}>
        Гостевой заказ можно оформить без входа. Заказы гостя в кабинет не попадают.
      </EmptyState>
    );
  }

  const orders = ordersForUser(db, user.id);
  const isAdmin = user.role === 'admin';

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead={`${user.email} · ${user.phone}`}>Здравствуйте, {user.name}</PageTitle>

      <div className="mb-8 flex flex-wrap gap-3">
        <ButtonLink to="/mail" variant="secondary">Сообщения{unreadCount(db, user.id) ? ` (${unreadCount(db, user.id)})` : ''}</ButtonLink>
        {isAdmin ? <ButtonLink to="/admin">Перейти в управление</ButtonLink> : null}
        <Button
          variant="secondary"
          onClick={() => {
            updateDb(logout);
            void navigate('/');
          }}
        >
          Выйти
        </Button>
      </div>

      <section aria-labelledby="orders-title">
        <h2 id="orders-title" className="mb-4 font-display text-2xl">Мои заказы</h2>
        {orders.length === 0 ? (
          <EmptyState title="Заказов пока нет" action={<ButtonLink to="/catalog">В каталог</ButtonLink>}>
            Оформите заказ — он появится здесь.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/profile/orders/${order.id}`}
                  className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5 hover:border-ink sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">Заказ {order.orderNumber}</p>
                    <p className="text-sm text-muted">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</p>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="rounded-full border border-line px-3 py-1">{ORDER_STATUS_LABELS[order.status]}</span>
                    <span className="font-semibold">{formatPrice(order.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

