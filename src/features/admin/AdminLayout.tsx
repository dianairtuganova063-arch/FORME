import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router';
import { updateDb, useStore } from '@/app/store';
import { currentUser, logout, requireAdmin } from '@/features/auth/authService';
import { Button } from '@/shared/ui/primitives';

const LINKS = [
  { to: '/admin', label: 'Обзор', end: true },
  { to: '/admin/products', label: 'Товары', end: false },
  { to: '/admin/categories', label: 'Категории', end: false },
  { to: '/admin/orders', label: 'Заказы', end: false },
];

/**
 * Защита раздела на уровне интерфейса: без роли admin показывается переход к входу.
 * Это не серверная защита: любой пользователь браузера может изменить локальные данные.
 */
export function AdminLayout() {
  const { db } = useStore();
  const navigate = useNavigate();
  const access = requireAdmin(db);
  if (!access.ok) return <Navigate to="/admin/login" replace />;
  const user = currentUser(db);

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="font-display text-lg tracking-[0.15em]">FORME</Link>
          <span className="rounded-full bg-sand px-3 py-1 text-xs">Управление</span>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{user?.name}</span>
            <Button
              variant="secondary"
              className="min-h-11"
              onClick={() => {
                updateDb(logout);
                void navigate('/admin/login');
              }}
            >
              Выйти
            </Button>
          </div>
        </div>
        <nav aria-label="Разделы управления" className="mx-auto flex max-w-page gap-1 overflow-x-auto px-4 sm:px-6">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `min-h-11 shrink-0 border-b-2 px-3 py-2.5 text-sm ${isActive ? 'border-olive font-medium text-ink' : 'border-transparent text-muted hover:text-ink'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
        <Outlet />
      </div>
    </div>
  );
}


