import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { Mail, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '@/app/store';
import { currentUser } from '@/features/auth/authService';
import { cartCount } from '@/features/cart/selectors';
import { unreadCount } from '@/features/mail/mailService';
import { Logo } from './Logo';
import { formText } from '@/shared/lib/formData';

const NAV = [
  { to: '/catalog', label: 'Каталог' },
  { to: '/catalog?category=cat-running', label: 'Бег' },
  { to: '/catalog?category=cat-fitness', label: 'Фитнес' },
  { to: '/catalog?category=cat-outdoor', label: 'Туризм' },
  { to: '/news', label: 'Новости' },
  { to: '/compare', label: 'Сравнение' },
  { to: '/demo', label: 'Помощь' },
];

export function Header() {
  const { db } = useStore();
  const user = currentUser(db);
  const count = cartCount(db);
  const unread = user ? unreadCount(db, user.id) : 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = formText(new FormData(event.currentTarget), 'q').trim();
    void navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  return (
    <header className={`sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 ${scrolled ? 'bg-paper/95 shadow-[0_1px_0_0_var(--color-line)] backdrop-blur-md' : 'bg-paper'}`}>
      <div className="mx-auto flex h-18 max-w-page items-center gap-2 px-4 sm:gap-6 sm:px-8">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Открыть меню"
          aria-expanded={menuOpen}
          className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sand lg:hidden"
        >
          <Menu aria-hidden="true" size={22} />
        </button>

        <Link to="/" aria-label="FORME — на главную" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Основная навигация" className="hidden flex-1 items-center justify-center gap-7 lg:flex">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="group relative py-2 text-[15px] font-medium text-ink/75 transition-colors hover:text-ink"
            >
              {item.label}
              <span aria-hidden="true" className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-300 group-hover:scale-x-100" />
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Открыть поиск"
            aria-expanded={searchOpen}
            className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sand"
          >
            <Search aria-hidden="true" size={21} />
          </button>
          {user ? (
            <Link to="/mail" aria-label={unread ? `Сообщения, непрочитанных: ${unread}` : 'Сообщения'} className="relative hidden h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sand sm:grid">
              <Mail aria-hidden="true" size={21} />
              {unread > 0 ? <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold leading-none text-white">{unread}</span> : null}
            </Link>
          ) : null}
          <Link
            to={user ? '/profile' : '/login'}
            aria-label={user ? `Кабинет: ${user.name}` : 'Вход в аккаунт'}
            className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sand"
          >
            <User aria-hidden="true" size={21} />
          </Link>
          <Link
            to="/cart"
            aria-label={count > 0 ? `Корзина, товаров: ${count}` : 'Корзина пуста'}
            className="relative grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-sand"
          >
            <ShoppingBag aria-hidden="true" size={21} />
            {count > 0 ? (
              <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold leading-none text-white">
                {count}
              </span>
            ) : null}
          </Link>
        </div>
      </div>

      {searchOpen ? (
        <form onSubmit={onSearch} role="search" className="border-t border-line bg-surface px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-page gap-3">
            <label htmlFor="header-search" className="sr-only">Поиск по каталогу</label>
            <input
              id="header-search"
              name="q"
              type="search"
              autoFocus
              placeholder="Кроссовки, бренд, категория"
              className="min-h-12 flex-1 rounded-full border border-line bg-paper px-5 text-base outline-none transition-colors focus:border-ink"
              enterKeyHint="search"
            />
            <button type="submit" className="btn-primary min-h-12 px-6">Найти</button>
          </div>
        </form>
      ) : null}

      {menuOpen ? <MobileMenu onClose={() => setMenuOpen(false)} /> : null}
    </header>
  );
}

function MobileMenu({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button type="button" aria-label="Закрыть меню" className="absolute inset-0 bg-ink/45" onClick={onClose} />
      <nav
        aria-label="Меню"
        className="absolute inset-y-0 left-0 flex w-[min(88vw,340px)] flex-col gap-1 overflow-y-auto bg-paper p-5 shadow-2xl"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <button type="button" onClick={onClose} aria-label="Закрыть меню" className="grid h-11 w-11 place-items-center rounded-full hover:bg-sand">
            <X aria-hidden="true" size={22} />
          </button>
        </div>
        {NAV.map((item) => (
          <Link key={item.to} to={item.to} onClick={onClose} className="flex min-h-14 items-center border-b border-line font-display text-2xl">
            {item.label}
          </Link>
        ))}
        <Link to="/profile" onClick={onClose} className="mt-4 flex min-h-12 items-center text-base font-medium">Личный кабинет</Link>
        <Link to="/favorites" onClick={onClose} className="flex min-h-12 items-center text-base font-medium">Избранное</Link>
        <Link to="/admin/login" onClick={onClose} className="mt-auto flex min-h-12 items-center text-sm text-muted">Управление магазином</Link>
      </nav>
    </div>
  );
}

